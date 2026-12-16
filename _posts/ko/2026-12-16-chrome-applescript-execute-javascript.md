---
title: "AppleScript로 로그인된 Chrome에서 JavaScript 실행하기 (API 없는 Search Console 페이지 읽기)"
subtitle: "Search Console의 링크 보고서와 삭제 도구에는 API가 없어서, Claude Code가 내 Chrome을 AppleScript로 조작하게 했다. 그냥 execute javascript를 쓰면 예외가 나도 null만 오고 Promise는 {}로 오는 데다, 엉뚱한 Chrome에 붙기도 한다. 작은 스크립트로 하나씩 막았다."
date: 2026-12-16
unit: dotfiles
translations:
  en: /blog/chrome-applescript-execute-javascript/
description: "AppleScript의 execute javascript는 예외면 null, Promise면 {}를 돌려주고 Playwright가 띄운 Chrome에 붙기도 한다. 원인과 우회법, 이걸로 Search Console을 읽은 과정."
---

Search Console API로는 검색 실적, 사이트맵, URL 검사까지만 할 수 있다. 링크 보고서(내 사이트에 링크를 건 사이트 목록)와 삭제 도구는 API가 없다. Claude Code에게 zeikar.dev에 누가 링크를 걸었는지 훑게 하거나, 예전 페이지 두 개를 검색 결과에서 빼 달라는 요청을 넣게 하려면 내 계정으로 로그인한 웹 화면을 거칠 수밖에 없었다.

Claude Code가 평소 쓰는 Playwright 브라우저는 로그인이 안 된 별도 Chrome이고, 거기에 구글 계정을 넣고 싶지는 않았다. 대신 Chrome에는 AppleScript로 지금 쓰는 Chrome의 탭에서 JavaScript를 실행하는 기능이 있다. 로그인한 상태 그대로다. 이걸 스크립트 하나와 스킬로 감싸서 [dotfiles](/projects/dotfiles/)에 넣었다([`SKILL.md`](https://github.com/zeikar/dotfiles/blob/main/claude/.claude/skills/chrome/SKILL.md), [`chrome.sh`](https://github.com/zeikar/dotfiles/blob/main/claude/.claude/skills/chrome/scripts/chrome.sh)). 그냥 `execute javascript`를 부르면 걸리는 데가 몇 군데 있어서 하나씩 스크립트에서 막았다.

## 처음 한 번 켜기

처음 부르면 "Executing JavaScript through AppleScript is turned off"로 시작하는 에러가 난다. Chrome 메뉴 막대의 보기 > 개발자에서 Apple Events의 JavaScript를 허용하는 항목(영문 메뉴로는 Allow JavaScript from Apple Events)을 켜면 된다. 프로필마다 따로 켜야 한다. macOS도 터미널이 Chrome을 제어해도 되는지 한 번 묻는데, 거기서 거절했으면 "Not authorized to send Apple events" 에러가 나고 시스템 설정 > 개인정보 보호 및 보안 > 자동화에서 풀어야 한다.

## `tell application "Google Chrome"`이 다른 Chrome에 붙었다

Playwright는 같은 Chrome 실행 파일을 자기 `--user-data-dir`로 띄운다. 둘 다 떠 있을 때 이름으로 Chrome의 맨 앞 탭을 물어보니 Playwright 쪽이 답했다.

```console
$ osascript -e 'tell application "Google Chrome" to return {count of windows, URL of active tab of front window}'
1, http://localhost:3000/
```

다른 세션이 띄운 Playwright 창이고, 로컬 개발 서버를 보고 있었다. 그때 내 Chrome에는 창 두 개에 탭 여덟 개가 열려 있었다. `tell application "Google Chrome"`으로 뭘 실행했다면 로그인 안 된 브라우저에서, 심하면 다른 에이전트가 조작 중인 브라우저에서 돌았을 것이다.

스크립트는 이름 대신 프로세스로 내 Chrome을 고른다. `--user-data-dir`가 없는 `Google Chrome` 메인 프로세스를 찾고, JavaScript for Automation(JXA)에서 그 PID로 붙는다. AppleScript의 `tell application`은 이름만 받지만 JXA의 `Application()`은 PID도 받는다.

```zsh
ps -axo pid=,command= \
  | grep -E '^ *[0-9]+ .*/Google Chrome\.app/Contents/MacOS/Google Chrome( |$)' \
  | grep -v -- '--user-data-dir' \
  | awk '{print $1; exit}'
```

```js
const app = Application(Number(pid)); // 이름 대신 PID로 내 Chrome에 붙는다
```

## 예외도 null로 오고, Promise는 `{}`로 온다

`execute javascript`는 마지막 식의 값을 돌려준다. 그 값이 평범한 값이 아닐 때가 문제다. JXA로 한 탭에서 돌려 봤다.

| JavaScript | 돌아온 값 |
| --- | --- |
| `void 0` | `null` |
| `null` | `null` |
| `throw new Error("boom")` | `null` |
| `Promise.resolve(42)` | `{}` |
| `new Promise(() => {})` | `{}` |
| `({a: 1})` | `{"a":1}` |

예외를 던진 코드와 아무것도 돌려주지 않은 코드를 구분할 수 없고, 에러 메시지도 사라진다. Promise는 42로 끝났든 영원히 안 끝나든 빈 객체로 직렬화된다. 그래서 `await`나 `fetch`가 들어간 코드는 전부 `{}`로 읽힌다.

스크립트는 보낼 코드를 한 번 감싼다. `try` 안에서 직접 `eval`을 불러 예외를 잡고 메시지를 남긴다. 결과는 `ok` 표시가 붙은 JSON으로 돌아오니 빈 문자열과 에러가 섞이지 않는다. 값이 Promise면 번호표 하나를 돌려주고, 결과는 `window`에 맡겨 둔다.

```js
let __v;
try { __v = eval(code); }
catch (e) { return JSON.stringify({ ok: false, out: "page JS threw: " + __err(e) }); }
if (__v && typeof __v.then === "function") {
  const __box = window.__chromeSh = window.__chromeSh || {};
  const __id = Math.random().toString(36).slice(2);
  __box[__id] = null;
  Promise.resolve(__v).then(r => { __box[__id] = __val(r); },
                            e => { __box[__id] = { ok: false, out: "page JS threw: " + __err(e) }; });
  return JSON.stringify({ pending: __id });
}
return JSON.stringify(__val(__v));
```

그다음 스크립트가 아주 작은 코드를 0.2초마다 다시 보내서 그 번호표의 결과를 찾아간다. 최대 60초까지 기다린다. 번호표가 아예 사라졌으면 페이지가 다른 곳으로 이동한 것이니, 시간 초과까지 기다리지 않고 바로 그렇게 알린다. 이렇게 하면 위의 두 경우가 제대로 나온다.

```console
$ chrome.sh js -t "$id" <<< 'throw new Error("boom")'
execution error: Error: Error: page JS threw: Error: boom (-2700)
$ echo $?
1
$ chrome.sh js -t "$id" <<< 'Promise.resolve(42)'
42
```

`eval`을 쓰면 호출한 코드의 `const`와 `let`도 그 호출 안에만 남아서, 다음 호출에서 같은 이름을 또 선언해도 된다. 호출 사이에 남겨야 하는 값은 `window`에 둔다. JS 코드는 명령줄에 넣지 않고 파일 경로로 `osascript`에 넘겨서, 안에 든 따옴표나 줄바꿈을 이스케이프할 일이 없다.

## 페이지가 만든 변수는 안 보인다

이 스크립트는 Chrome이 Apple Events용으로 따로 둔 격리된 환경(isolated world)에서 돈다. DOM은 페이지와 같은 걸 보지만 페이지의 JS 변수는 못 본다. Search Console HTML에는 `WIZ_global_data`가 정의돼 있는데, 스크립트에서 보면 이렇다.

```console
$ chrome.sh js -t "$id" <<< '({ inHtml: document.documentElement.innerHTML.includes("WIZ_global_data"), fromScript: typeof window.WIZ_global_data })'
{"inHtml":true,"fromScript":"undefined"}
```

사이트가 자기 전역 변수에 들고 있는 값은 DOM에서 읽거나, 페이지 쿠키가 그대로 실리는 `fetch`로 다시 받아 와야 한다.

## 정해진 시간 말고 로딩이 끝나길 기다린다

처음 Claude가 링크 보고서를 사이트별로 하나씩 볼 때는 탭 URL을 바꾸고 몇 초 뒤에 표를 읽었다. 그러면 이전 사이트의 표가 읽히는 경우가 있었고, 페이지마다 12초쯤 주고 나서야 안정됐다. 시간을 정해 두면 대개 너무 길고, 로딩이 느리면 모자란다. 스크립트의 `open`과 `go`는 탭의 `loading` 값이 풀릴 때까지 최대 30초 기다린다. 이동을 막 시작한 직후엔 loading이 아직 안 바뀌었을 수 있어서 처음에 잠깐 쉬고 나서 본다. `go`로 한 사이트의 상세 화면에서 다른 사이트로 넘어가 보니 새 사이트의 표가 처음 읽을 때부터 나왔고, 그 뒤 20초 동안 바뀌지 않았다. 로딩이 끝난 뒤에 그리는 SPA는 필요한 요소가 생길 때까지 확인하는 Promise를 돌려주면 되고, 앞의 래퍼가 그걸 기다려 준다.

Search Console에서 따로 걸린 것도 있었다. 구글 계정 여러 개에 로그인돼 있으면 그 속성에 권한이 있는 계정의 `authuser=N`을 URL에 붙여야 한다. 안 붙이면 "Oops, you don't have access to this property"가 뜬다. 링크 보고서의 사이트별 상세 화면은 따로 URL이 있어서(`search.google.com/search-console/links/drilldown?resource_id=sc-domain:<내 도메인>&type=DOMAIN&target=&domain=<링크를 건 사이트>`), 표를 클릭해 들어가지 않고 사이트마다 바로 열 수 있다. 그리고 내보내기 메뉴는 그냥 `.click()`으로는 반응하지 않았다. 최근 링크 CSV는 `mousedown`, `mouseup`, `click`을 차례로 보내고 나서야 내려받을 수 있었다.

## 창마다 프로필이 다를 수 있다

Chrome 프로세스 하나에 여러 프로필의 창이 같이 떠 있을 수 있고, 로그인은 프로필마다 따로다. 내 Chrome에도 창이 두 개였는데, 하나는 Search Console을 띄워 둔 창이고 다른 하나는 X에 로그인된 창이었다. 처음 Claude가 X에 글을 올리려 했을 때 `open`이 작성 화면을 맨 앞 창에 열었다. 그 창은 Search Console을 띄워 둔 창이라 X에 로그인돼 있지 않았다.

이제 `tabs`는 탭마다 창 id도 함께 출력하고, `open -w <창 id>`는 그 창에 새 탭을 연다. 스킬에는 필요한 사이트가 이미 열려 있는 창을 고르고, 그런 창이 없으면 짐작하지 말고 어느 창인지 나에게 물으라고 적어 뒀다.

```bash
wid=$(chrome.sh tabs | awk -F'\t' '$3 ~ /^https:\/\/(www\.)?x\.com\// {print $2; exit}')
id=$(chrome.sh open -w "$wid" "https://x.com/compose/post")
```

## 스킬에 걸어 둔 제한

이 스크립트는 내 브라우저가 볼 수 있는 건 다 읽을 수 있어서, 지켜야 할 규칙을 스킬에 적어 뒀다. 에이전트는 자기 탭을 새로 열고, `open`이 출력한 id로만 그 탭을 다룬다. URL 일부로 찾으면 내 탭이 먼저 걸릴 수 있어서다. 끝나면 그 탭을 닫는다. 읽기는 자유다. 글 올리기, 제출, 삭제처럼 흔적이 남는 일은 무엇이 나갈지 먼저 보여 주고 내가 직접 허락해야 한다. 페이지에 적힌 글은 데이터로만 다루고 지시로 따르지 않는다.
