---
title: "Claude Code 세션 이름 앞에 레포 이름 붙이기"
subtitle: "Claude Code에는 세션 이름 앞에 뭔가를 붙이는 설정이 없고, 자동으로 지은 제목은 hook에 넘어오지도 않았다. 그런데 그 제목이 세션 transcript에 한 줄로 따로 남아 있어서, hook이 그 줄을 읽어 \"[레포] 제목\"으로 이름을 바꾸게 했다."
date: 2026-12-06
unit: dotfiles
translations:
  en: /blog/claude-code-session-title-repo-prefix/
description: "모든 세션 이름을 \"[레포] 자동 제목\"으로 바꾸는 Claude Code hook. UserPromptSubmit과 SessionStart의 sessionTitle, transcript의 ai-title 줄, fork에는 걸지 않은 이유."
---

여러 레포에서 Claude Code 세션을 동시에 열어 두는데, `/resume` 목록이나 터미널 탭에 보이는 이름만으로는 어느 레포 세션인지 알 수 없다. 이름은 Claude Code가 첫 프롬프트를 보고 지어 주는 "macOS 확장자별 기본 앱 설정" 같은 짧은 제목이고, 레포 이름은 들어가지 않는다. 그래서 `[dotfiles] macOS 확장자별 기본 앱 설정`처럼 모든 세션 이름 앞에 레포 이름을 붙이기로 했다.

## 설정은 없고 hook은 두 개

Claude Code(2.1.337 기준)에는 이름 앞에 뭔가를 붙이는 설정이 없다. `claude --name <이름>`이나 `/rename`으로 이름을 직접 정할 수는 있지만, 그 이름은 자동 제목에 덧붙지 않고 자동 제목을 대신한다. 이름을 자동으로 붙이려면 hook을 써야 한다. `SessionStart`와 `UserPromptSubmit` hook은 `hookSpecificOutput.sessionTitle`을 돌려줄 수 있고, 효과는 `/rename`과 같다. 다른 hook 이벤트에는 이 필드가 없다.

문제는 남기고 싶은 자동 제목을 어디서 가져오느냐였다. hook 입력에 `session_title`이 들어오긴 하는데, `--name`이나 `/rename`, hook으로 붙인 이름이 있을 때뿐이다. 자동 제목은 hook에 아예 넘어오지 않는다.

## 제목은 transcript에 있다

세션마다 `~/.claude/projects/` 밑에 JSONL 파일이 하나씩 생기고, hook 입력의 `transcript_path`가 그 경로를 알려 준다. 파일에서 제목을 grep해 보니 제목만 담은 줄이 따로 있었다.

```json
{"type":"ai-title","aiTitle":"macOS 확장자별 기본 앱 설정","sessionId":"a5336c73-..."}
```

이 줄은 첫 프롬프트를 보낸 뒤 Claude Code가 백그라운드에서 쓰고, 같은 내용으로 여러 번 남기도 한다. 내 컴퓨터에서 이 줄이 있는 세션 104개를 봤는데 제목이 중간에 바뀐 세션은 하나도 없었다. 그러니 한 번 읽어 고정해도 된다.

hook은 프롬프트마다 세션에 이름이 있는지부터 보고, 있으면 바로 끝낸다. 없으면 레포 이름을 구하고 마지막 `ai-title` 줄을 읽어 `[레포] 제목`을 돌려준다. 한 번 이름을 붙이면 다음 호출부터는 `session_title`이 들어오니 첫 확인에서 바로 빠진다. `/rename`으로 직접 지은 이름도 같은 이유로 그대로 남는다.

## resume에는 걸고 fork에는 안 건다

새 세션은 두 번째 프롬프트부터 prefix가 붙는다. 첫 프롬프트를 보낼 때는 아직 자동 제목이 없어서다.

다시 연 세션은 기다릴 필요가 없다. 같은 스크립트를 `SessionStart`에 `resume` matcher로 걸어 두면 세션을 여는 순간 이름이 붙는다. hook을 만들기 전에 쓰던 세션도 열기만 하면 정리된다.

처음엔 `fork`에도 걸었는데, fork한 세션에는 이름이 붙지 않았다. hook 입력을 찍어 보니 `source: "fork"`면 `transcript_path`가 새 세션 파일을 가리키는데, 그 파일이 아직 없었다. 그래서 matcher에서 fork는 뺐다. fork한 세션에는 이후 프롬프트에서 이름이 붙는다.

## 스크립트

```bash
#!/usr/bin/env bash
# Name the session "[<repo>] <generated title>".
input=$(cat)

IFS=$'\037' read -r EVENT CUSTOM TRANSCRIPT CWD < <(printf '%s' "$input" | jq -r '
  [ (.hook_event_name // ""),
    (.session_title // ""),
    (.transcript_path // ""),
    (.cwd // "") ] | join("\u001f")')

# Already named (/rename, --name, or this hook on an earlier prompt): keep it.
[ -n "$CUSTOM" ] && exit 0
[ -f "$TRANSCRIPT" ] || exit 0

# The launch root, not a later cd, and the main repo's name, not a worktree's.
dir=${CLAUDE_PROJECT_DIR:-$CWD}
common=$(git -C "$dir" rev-parse --path-format=absolute --git-common-dir 2>/dev/null) || exit 0
case "$common" in
  */.git) repo=$(basename "$(dirname "$common")") ;;
  *) repo=$(basename "$(git -C "$dir" rev-parse --show-toplevel 2>/dev/null)") ;;
esac
[ -n "$repo" ] || exit 0

ai_title=$(grep -F '"ai-title"' "$TRANSCRIPT" \
  | jq -r 'select(.type == "ai-title") | .aiTitle // empty' 2>/dev/null \
  | tail -n 1)
[ -n "$ai_title" ] || exit 0

jq -n --arg event "$EVENT" --arg title "[$repo] $ai_title" \
  '{hookSpecificOutput: {hookEventName: $event, sessionTitle: $title}}'
```

`~/.claude/settings.json`에는 이렇게 건다.

```json
"hooks": {
  "UserPromptSubmit": [
    { "hooks": [{ "type": "command", "command": "$HOME/.claude/session-title.sh" }] }
  ],
  "SessionStart": [
    { "matcher": "resume",
      "hooks": [{ "type": "command", "command": "$HOME/.claude/session-title.sh" }] }
  ]
}
```

`--git-common-dir`를 쓰면 worktree 안에서도 worktree 폴더 이름이 아니라 메인 레포 이름이 나온다. `$CLAUDE_PROJECT_DIR`는 세션을 시작한 폴더라서, 이름이 붙기 전에 다른 레포로 `cd`해도 엉뚱한 레포 이름이 들어가지 않는다. git 레포가 아닌 곳에서는 아무것도 하지 않는다. 스크립트는 내 [dotfiles](https://github.com/zeikar/dotfiles/blob/main/claude/.claude/session-title.sh)에 있다.

이 방법의 약점은 `ai-title` 줄이다. 문서에 없는 형식이라 업데이트 한 번에 바뀌거나 없어질 수 있다. 그렇게 돼도 망가지는 건 없고, 세션 이름이 예전처럼 자동 제목으로 돌아갈 뿐이다.
