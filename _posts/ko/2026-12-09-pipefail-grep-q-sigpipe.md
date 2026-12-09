---
title: "set -o pipefail에서 cmd | grep -q가 매치를 놓치는 이유 (exit 141, SIGPIPE)"
subtitle: "멀쩡한 CI 파일이 0.3초 만에 검사에서 떨어지고, 긴 deny 목록을 받은 권한 검사는 \"web: allowed\"를 찍었다. 첫 매치에서 읽기를 멈추는 명령 때문에 앞 명령이 SIGPIPE로 죽고, pipefail에서는 if가 매치가 없다고 판단한다."
date: 2026-12-09
unit: octoperator
translations:
  en: /blog/pipefail-grep-q-sigpipe/
description: "set -o pipefail에서 printf | grep -q가 매치를 놓치는 이유: grep이 먼저 끝나고 printf가 SIGPIPE(141)로 죽는다. macOS 측정 결과와 고치는 법 두 가지."
---

[Octoperator](/projects/octoperator/)는 GitHub 이슈를 머지된 PR까지 가져가는 Claude Code 플러그인이다. 머지 전에 거치는 검사는 Bash 스크립트 26개로 되어 있고, 전부 `-o pipefail`을 켠다. Bash를 안전하게 쓰려면 넣으라고 흔히 권하는 설정이다. `-e`까지 켜는 건 그중 10개다. 그런데 스크립트마다 쓰던 한 줄이 이 설정 때문에 틀린 답을 냈다.

```bash
if printf '%s\n' "$text" | grep -q 'needle'; then
```

대부분은 잘 돈다. 그런데 가끔은 `$text`에 `needle`이 있는데도 `if`가 "없음" 쪽으로 간다. 매치 뒤에 입력이 충분히 길면 매번 그렇게 된다.

## 멀쩡한 파일이 0.3초 만에 검사에서 떨어졌다

처음 본 건 macOS CI에서 가끔 실패하는 테스트였다. 새 레포의 뼈대를 검사하는 스크립트가 있는데, 통과해야 할 케이스가 `ci.yml: on: needs the push trigger`로 떨어졌다. push 트리거가 분명히 있는 CI 파일이었다. 0.3초 만에 실패했으니 테스트의 10초 타임아웃에 걸린 것도 아니었고, 다시 돌리면 통과했다.

원인을 알고 나서 다른 스크립트에서도 같은 패턴을 찾아 입력이 긴 테스트를 만들어 봤다. 두 군데는 매번 틀린 답을 냈다.

- autopilot이 WebSearch, WebFetch를 확인 없이 써도 되는지 정하는 스크립트는 Claude Code 권한 설정을 읽는다. WebSearch가 맨 앞에 있는 400KB짜리 deny 목록을 주자, deny 규칙을 놓치고 `web: allowed`를 찍었다.
- `evals/`를 건드리는 PR을 붙잡아 두는 검사는, 맨 앞에 eval 파일이 있고 뒤에 다른 경로가 400KB 이어지는 변경 파일 목록을 받자 eval이 안 바뀌었다고 판단하고 그냥 넘어갔다.

둘 다 "안 된다"고 말해야 하는 검사인데 조용히 "된다"고 했다.

## grep -q가 먼저 끝나고 printf는 SIGPIPE로 죽는다

`grep -q`는 첫 매치를 찾으면 읽기를 멈추고 0으로 끝난다. 자기 할 일은 끝났지만, 파이프 반대편의 `printf`는 아직 쓰는 중일 수 있다. 읽는 쪽이 사라진 파이프에 쓰면 SIGPIPE를 받고, SIGPIPE의 기본 동작은 프로세스 종료다. 시그널로 죽은 프로세스의 종료 코드는 128에 시그널 번호를 더한 값이고 SIGPIPE는 13번이라서, `printf`는 141로 끝난다.

pipefail이 없으면 파이프라인의 종료 코드가 마지막 명령의 종료 코드가 되니 아무도 모르고 지나간다. pipefail을 켜면 파이프라인 안에서 마지막으로 0이 아니었던 종료 코드가 파이프라인의 종료 코드가 된다. `grep`은 0, `printf`는 141이니 파이프라인은 141이고, `if`는 거짓으로 본다.

```bash
set -o pipefail
var="needle
$(head -c 100000 /dev/zero | tr '\0' 'x' | fold -w 99)"   # 100KB쯤, 64KiB 파이프 버퍼보다 크다
printf '%s\n' "$var" | grep -q needle; echo "${PIPESTATUS[*]}"
# 141 0
```

SIGPIPE를 무시하도록 해 둔 환경이면 쓰는 쪽은 대신 EPIPE 오류를 받고 보통 1로 끝난다. 결과는 같다.

입력 끝까지 읽기 전에 멈출 수 있는 명령이면 다 마찬가지다. `grep -m 1`, `head`, `sed`의 `q`, `awk`의 `exit`도 그렇다.

## 64KiB 아래에서는 타이밍, 넘으면 매번

쓰는 쪽이 죽느냐는 읽는 쪽이 끝나는 순간까지 쓰기를 마쳤느냐에 달렸다. 내 Mac(Apple Silicon, macOS에 들어 있는 `/bin/bash` 3.2.57)에서 첫 줄에 `needle`을 두고 뒤에 채움 문자를 붙여, 크기마다 1,000번씩 돌려 봤다.

```
  1 KB:    0/1000 fail
  8 KB:    0/1000 fail
 32 KB:    1/1000 fail
 48 KB:   58/1000 fail
 60 KB:  162/1000 fail
```

64KiB 근처에서는 100번씩 돌렸다.

```
 65531 bytes total:   7/100 fail
 65537 bytes total:  99/100 fail
 66001 bytes total: 100/100 fail
```

macOS 파이프 버퍼는 64KiB다. 입력이 그 안에 들어가면 `printf`는 보통 `grep`이 끝나기 전에 전부 파이프에 넣고 끝나니, 실패는 타이밍 문제가 된다. 넘치면 `grep`이 매치를 찾고 끝날 때 `printf`는 아직 빈자리를 기다리며 막혀 있으니 매번 죽는다. 내 컴퓨터에서는 몇 KB짜리 입력이 1,000번 중 한 번도 실패하지 않았고, `yes` 프로세스 열 개로 CPU를 바쁘게 해도 그대로였다. CI에서 난 실패는 바쁜 macOS 러너에서 나온 거라, 그 크기로는 로컬에서 재현하지 못했다. 짧은 입력으로는 로컬에서 다 통과하고, 입력이 크거나 타이밍이 나쁠 때만 드러난다.

## set -e에서는 아무 말 없이 141로 끝난다

같은 파이프라인을 명령 치환 안에 넣으면 스크립트가 조용히 끝나 버린다.

```bash
#!/bin/bash
set -euo pipefail
text="name: demo
$(head -c 100000 /dev/zero | tr '\0' 'x' | fold -w 99)"
first="$(printf '%s\n' "$text" | awk '{ print; exit }')"
echo "first line: $first"
```

```
$ bash silent.sh; echo "exit $?"
exit 141
```

대입문의 종료 코드가 141이라서 `set -e`가 거기서 스크립트를 끝낸다. `echo`는 실행되지 않고 stderr에도 아무것도 안 남는다.

## 변수는 here-string으로 읽는다

입력이 변수라면 애초에 파이프가 필요 없다. here-string으로 넘기면 된다.

```bash
grep -q needle <<<"$var"
```

Bash가 `grep`을 띄우기 전에 문자열을 다 써 두기 때문에(bash 3.2에서는 임시 파일에) SIGPIPE를 받을 프로세스가 없다. 매번 실패하던 400KB 입력이 200번 중 한 번도 실패하지 않았다.

## 명령에서 받을 때는 끝까지 읽는다

`git worktree list`처럼 명령의 출력을 받을 때는 `grep -c`를 쓰고 개수는 버린다.

```bash
if git worktree list --porcelain | grep -Fxc "branch refs/heads/$BRANCH" >/dev/null; then
```

`grep -c`는 개수를 알려 줘야 하니 macOS의 BSD grep은 입력을 끝까지 읽고, 쓰는 쪽이 닫힌 파이프를 만날 일이 없다. Linux CI 러너의 GNU grep은 출력이 `/dev/null`인 걸 알아채고 첫 매치에서 멈추지만, [소스](https://git.savannah.gnu.org/cgit/grep.git/tree/src/grep.c)를 보면 끝나기 전에 파이프로 들어온 나머지 입력을 비운다(`finalize_input`이 `drain_input`을 부른다). 그래서 거기서도 쓰는 쪽은 안전하다. 종료 코드의 뜻도 같아서, 매치가 있으면 0이고 없으면 1이다. pipefail을 끄는 것과 달리, 쓰는 쪽이 스스로 실패하면 파이프라인도 실패한다.

```
seq 1 100000 | grep -q '^1$'            200/200 fail
seq 1 100000 | grep -c '^1$' >/dev/null   0/200 fail
seq 1 10 | grep -c nothing >/dev/null      status 1 (매치 없음)
{ echo needle; false; } | grep -c needle  status 1 (쓰는 쪽 실패)
```

마지막 줄처럼 `git` 자체가 실패하면 검사도 실패해야 하니, 검사 앞뒤로 `set +o pipefail`을 하거나 쓰는 쪽 뒤에 `|| true`를 붙이는 건 답이 아니었다.

## 다시 생기지 않게 검사를 넣었다

이제 Octoperator의 [smoke 테스트](https://github.com/zeikar/octoperator/blob/main/scripts/test/smoke.sh)는 pipefail을 켜는 스크립트를 전부 훑어서, 일찍 멈출 수 있는 명령으로 들어가는 파이프를 찾는다. `-q`, `-m`, `-l`, `-L`을 붙인 `grep`, `head`, `sed`의 `q`, `awk`의 `exit`가 대상이다. `gh --version | head -1`처럼 종료 코드를 아무도 안 보는 파이프는 일부러 허용하는데, 이런 건 이유와 함께 허용 목록에 적고, 항목이 가리키는 줄이 사라지면 검사가 실패한다.

고친 예로 [`octo-web-allowed.sh`](https://github.com/zeikar/octoperator/blob/main/scripts/octo-web-allowed.sh)는 이제 규칙을 here-string으로 읽는다.

```bash
hit="$(grep -E -m 1 "^(deny|ask) $t " <<<"$rules")" \
  && no "${hit#* * }'s permissions.${hit%% *} names $t"
```
