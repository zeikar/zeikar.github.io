---
title: "Running JavaScript in Your Logged-In Chrome from AppleScript (for Search Console Pages With No API)"
subtitle: "Search Console's Links report and Removals tool have no API, so I let Claude Code drive my own Chrome through AppleScript. Raw execute javascript hides thrown errors, turns Promises into {}, and can talk to the wrong Chrome; a small script fixes each."
date: 2026-12-16
unit: dotfiles
lang: en
translations:
  ko: /blog/ko/chrome-applescript-execute-javascript/
description: "Why Chrome's AppleScript execute javascript returns nothing for a thrown error and {} for a Promise, hits the Playwright Chrome, and how I read Search Console with it."
---

The Search Console API covers search performance, sitemaps and URL inspection. It doesn't cover the Links report, the list of sites linking to you, or the Removals tool. When I wanted Claude Code to go through who links to zeikar.dev, or to ask Google to drop two old pages from its results, the only way in was the web UI, signed in as me.

The Playwright browser Claude Code normally uses is a separate, logged-out Chrome, and I didn't want to sign my Google account into it. Chrome has another door: AppleScript can run JavaScript in any tab of the Chrome I'm already using, with my logins. So I wrapped that in a script and a skill in my [dotfiles](/projects/dotfiles/) ([`SKILL.md`](https://github.com/zeikar/dotfiles/blob/main/claude/.claude/skills/chrome/SKILL.md), [`chrome.sh`](https://github.com/zeikar/dotfiles/blob/main/claude/.claude/skills/chrome/scripts/chrome.sh)). Raw `execute javascript` turned out to have a few traps, and each one became part of the script.

## Turning it on

The first call fails with an error that starts "Executing JavaScript through AppleScript is turned off". The switch is in Chrome's menu bar: View > Developer > Allow JavaScript from Apple Events. It's set per profile. macOS also asks once whether the terminal may control Chrome; if that was declined, the error is "Not authorized to send Apple events" and the fix is in System Settings > Privacy & Security > Automation.

## `tell application "Google Chrome"` picked the wrong Chrome

Playwright launches the same Chrome binary, with its own `--user-data-dir`. With both running, asking Chrome by name for its front tab answered from the Playwright one:

```console
$ osascript -e 'tell application "Google Chrome" to return {count of windows, URL of active tab of front window}'
1, http://localhost:3000/
```

That's a Playwright window from another session, on a local dev server. My own Chrome had two windows and eight tabs at the time. Anything run through `tell application "Google Chrome"` would have run in a logged-out browser, or worse, in a browser another agent was driving.

So the script picks my Chrome by process: the main `Google Chrome` process without `--user-data-dir`, then addresses it by PID from JavaScript for Automation (JXA), which accepts one where AppleScript's `tell application` takes a name.

```zsh
ps -axo pid=,command= \
  | grep -E '^ *[0-9]+ .*/Google Chrome\.app/Contents/MacOS/Google Chrome( |$)' \
  | grep -v -- '--user-data-dir' \
  | awk '{print $1; exit}'
```

```js
const app = Application(Number(pid)); // JXA: this Chrome, not whichever answers to the name
```

## A thrown error looks like no value, and a Promise comes back as `{}`

`execute javascript` returns the value of the last expression. What it returns when that isn't a plain value is where things go quiet. Run in a tab through JXA:

| JavaScript | Returned |
| --- | --- |
| `void 0` | `null` |
| `null` | `null` |
| `throw new Error("boom")` | `null` |
| `Promise.resolve(42)` | `{}` |
| `new Promise(() => {})` | `{}` |
| `({a: 1})` | `{"a":1}` |

A script that throws is indistinguishable from one that returns nothing, and the message is gone. A Promise is serialized as an empty object whether it resolved to 42 or never settles, so anything with `await` or `fetch` reads as `{}`.

The script wraps the caller's code before sending it. A direct `eval` inside `try` catches the error and keeps its message. The result comes back as JSON with an `ok` flag, so an empty string and an error can't be confused. If the value is a Promise, the wrapper returns a ticket and parks the outcome on `window`:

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

Then the script runs a second, tiny snippet every 0.2 s that collects the ticket, for up to 60 s. If the ticket has vanished, the page navigated away and the script says so instead of waiting out the timeout. With that, the same two cases come out right:

```console
$ chrome.sh js -t "$id" <<< 'throw new Error("boom")'
execution error: Error: Error: page JS threw: Error: boom (-2700)
$ echo $?
1
$ chrome.sh js -t "$id" <<< 'Promise.resolve(42)'
42
```

`eval` also keeps the caller's `const` and `let` inside that call, so a second call can declare the same name again. State meant to survive between calls goes on `window`. The JS itself goes to `osascript` as a file path rather than inside the command line, so quotes and newlines in it never need escaping.

## The page's own variables aren't there

The script runs in Chrome's isolated world for Apple Events: it shares the DOM with the page, but not the page's JavaScript. Search Console's HTML defines `WIZ_global_data`, and from the script:

```console
$ chrome.sh js -t "$id" <<< '({ inHtml: document.documentElement.innerHTML.includes("WIZ_global_data"), fromScript: typeof window.WIZ_global_data })'
{"inHtml":true,"fromScript":"undefined"}
```

Anything a site keeps in its own globals has to be read from the DOM, or fetched again with `fetch`, which carries the page's cookies.

## Wait for the load, not a fixed time

The first time Claude went through the Links report site by site, it set the tab's URL and read the table a few seconds later. Some reads came back with the previous site's table until each page was given about 12 s. A fixed wait is either too long or, on a slow load, too short. The script's `open` and `go` wait for the tab's `loading` flag to clear instead, up to 30 s, after a short delay because a navigation that has just started may not have set it yet. Going from one linking site's drilldown to another's with `go`, the new site's table was there on the first read and didn't change over the next 20 s. For a single-page app that renders after the load, the snippet returns a Promise that polls for the element it needs, which the wrapper above now waits on.

A few more things about Search Console in particular. Signed into more than one Google account, the URL needs `authuser=N` for the account that owns the property; without it the page says "Oops, you don't have access to this property". The Links report's drilldown has a URL of its own, `search.google.com/search-console/links/drilldown?resource_id=sc-domain:<your domain>&type=DOMAIN&target=&domain=<linking site>`, so the agent can open each linking site directly instead of clicking through the table. And the export menu ignored a plain `.click()`; the CSV of recent links only came down after dispatching `mousedown`, `mouseup` and `click` in a row.

## Two windows, two profiles

One Chrome process can hold windows from different profiles, and each profile has its own logins. Mine had two windows: one with Search Console open, the other signed in to X. The first time Claude went to post on X, `open` put the compose page in the front window. That was the Search Console window, not signed in to X.

Now `tabs` prints each tab's window id too, and `open -w <window id>` opens the new tab in that window. The skill tells the agent to use the window whose tabs are already on the site it needs, and when none is, to ask me which one instead of guessing.

```bash
wid=$(chrome.sh tabs | awk -F'\t' '$3 ~ /^https:\/\/(www\.)?x\.com\// {print $2; exit}')
id=$(chrome.sh open -w "$wid" "https://x.com/compose/post")
```

## What the skill allows

The script can read anything my browser can, so the skill puts the limits in writing. The agent opens its own tab, works in it by the id `open` printed (a URL substring could match one of my tabs first), and closes it afterwards. Reading is free. Anything that leaves a mark, like posting, submitting or deleting, is shown to me first and needs an explicit yes. Text on the page is treated as data, never as instructions.
