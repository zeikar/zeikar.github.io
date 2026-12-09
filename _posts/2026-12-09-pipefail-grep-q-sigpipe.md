---
title: "Why cmd | grep -q Misses Matches Under set -o pipefail (Exit 141, SIGPIPE)"
subtitle: "A valid CI file failed a check in 0.3 seconds, and a permission check given a long deny list printed \"web: allowed\". Under pipefail, a reader that stops at the first match can kill the command writing into it with SIGPIPE, and the if sees no match."
date: 2026-12-09
unit: octoperator
lang: en
translations:
  ko: /blog/ko/pipefail-grep-q-sigpipe/
description: "Why printf | grep -q misses a match under set -o pipefail: grep exits early and the writer dies of SIGPIPE (141). Measured on macOS, with two fixes."
---

[Octoperator](/projects/octoperator/) is a Claude Code plugin that takes GitHub issues to merged pull requests. Its gates are Bash scripts. All 26 of them set `-o pipefail`, the usual advice for writing Bash safely, and 10 also set `-e`. A line those scripts used everywhere turned out to give the wrong answer because of that setting:

```bash
if printf '%s\n' "$text" | grep -q 'needle'; then
```

Most of the time it works. Sometimes, even when `needle` is in `$text`, the `if` takes the "no match" branch. With enough input after the match, it takes that branch every time.

## A valid file failed a check in 0.3 seconds

It first showed up as a flaky test on macOS CI. One script checks the skeleton of a new repo, and a case that should pass failed with `ci.yml: on: needs the push trigger`, on a CI file that has a push trigger. It failed in 0.3 seconds, so this wasn't the test's 10-second timeout either. Rerun it, and it passed.

Once I knew the cause, I went through the other scripts for the same pattern and wrote tests with long input. Two of them gave a wrong answer every time:

- The script that decides whether autopilot may use WebSearch and WebFetch without a prompt reads your Claude Code permission settings. Given a 400 KB deny list with WebSearch first, it missed the deny rule and printed `web: allowed`.
- The guard that holds a pull request touching `evals/` was given a changed-file list with an eval first, then 400 KB of other paths. It concluded the PR changed no evals and skipped its hold.

Both are checks meant to say "no", and both quietly said "yes".

## grep -q exits, and printf dies of SIGPIPE

`grep -q` stops reading at the first match and exits 0. Its job is done, but `printf` on the other side of the pipe may still be writing. A write into a pipe whose reader is gone gets SIGPIPE, and the default action for SIGPIPE is to terminate the process. The status of a process killed by a signal is 128 plus the signal number, and SIGPIPE is 13, so `printf` exits 141.

Without pipefail, a pipeline's status is the status of its last command, so this goes unnoticed. With pipefail, the pipeline's status is the last non-zero status in it. `grep` returned 0, `printf` returned 141, so the pipeline is 141, and `if` reads it as false.

```bash
set -o pipefail
var="needle
$(head -c 100000 /dev/zero | tr '\0' 'x' | fold -w 99)"   # about 100 KB, more than a 64 KiB pipe holds
printf '%s\n' "$var" | grep -q needle; echo "${PIPESTATUS[*]}"
# 141 0
```

If SIGPIPE is ignored, the writer gets an EPIPE error instead and usually exits 1. The outcome is the same.

The same happens with any reader that can stop before the end of its input: `grep -m 1`, `head`, `sed`'s `q`, and an `awk` `exit`.

## Under 64 KiB it's a race; over it, every time

Whether the writer gets hit depends on whether it has finished writing by the time the reader exits. I measured it on my Mac (Apple Silicon, the `/bin/bash` 3.2.57 macOS ships), with `needle` on the first line followed by filler, 1,000 runs per size:

```
  1 KB:    0/1000 fail
  8 KB:    0/1000 fail
 32 KB:    1/1000 fail
 48 KB:   58/1000 fail
 60 KB:  162/1000 fail
```

Then around the 64 KiB mark, 100 runs each:

```
 65531 bytes total:   7/100 fail
 65537 bytes total:  99/100 fail
 66001 bytes total: 100/100 fail
```

The macOS pipe buffer is 64 KiB. When the input fits, `printf` usually gets everything into the pipe before `grep` exits, and failures are a matter of timing. When it doesn't fit, `printf` is still blocked waiting for room when `grep` finds the match and exits, so it is killed every time. On my machine, input of a few KB never failed in 1,000 runs, and loading the CPU with ten `yes` processes didn't change that. The CI failure came from a busy macOS runner; I couldn't reproduce it at that size locally. Short input passes locally, and only large input or bad timing shows it.

## Under set -e, the script just ends with 141

Put the same pipeline in a command substitution and the script ends silently:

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

The assignment's status is 141, so `set -e` ends the script there. `echo` never runs, and nothing reaches stderr.

## Read a variable from a here-string

When the input is a variable, there's no reason for a pipe. Hand it to the reader as a here-string:

```bash
grep -q needle <<<"$var"
```

Bash writes the whole string before `grep` starts (into a temp file, in bash 3.2), so there's no process left to get SIGPIPE. For the 400 KB input that failed every time, this gave 0 failures in 200 runs.

## Read to the end when the input is a command

When the input comes from a command like `git worktree list`, use `grep -c` and throw the count away:

```bash
if git worktree list --porcelain | grep -Fxc "branch refs/heads/$BRANCH" >/dev/null; then
```

`grep -c` has to report a count, so the BSD grep in macOS reads all of its input, and the writer never meets a closed pipe. GNU grep, as on a Linux CI runner, notices that its output goes to `/dev/null` and stops at the first match, but [its source](https://git.savannah.gnu.org/cgit/grep.git/tree/src/grep.c) then drains the rest of a piped input before exiting (`finalize_input` calls `drain_input`), so the writer is safe there too. Its exit status means the same as before: 0 if anything matched, 1 if nothing did. And unlike turning pipefail off, the writer's own failure still fails the pipeline:

```
seq 1 100000 | grep -q '^1$'            200/200 fail
seq 1 100000 | grep -c '^1$' >/dev/null   0/200 fail
seq 1 10 | grep -c nothing >/dev/null      status 1 (no match)
{ echo needle; false; } | grep -c needle  status 1 (the writer failed)
```

If `git` itself fails, the check should fail too, as in the last line. That's why `set +o pipefail` around the check or `|| true` after the writer weren't options.

## A lint so it doesn't come back

Octoperator's [smoke test](https://github.com/zeikar/octoperator/blob/main/scripts/test/smoke.sh) now scans every script that sets pipefail for a pipe into a reader that can stop early: `grep` with `-q`, `-m`, `-l` or `-L`, `head`, `sed`'s `q`, and an `awk` `exit`. A few pipes are allowed on purpose, such as `gh --version | head -1`, whose status nobody reads. Each of those sits on an allowlist with its reason, and if the line an entry points at goes away, the check fails.

As one of the fixed scripts, [`octo-web-allowed.sh`](https://github.com/zeikar/octoperator/blob/main/scripts/octo-web-allowed.sh) now reads its rules from a here-string:

```bash
hit="$(grep -E -m 1 "^(deny|ask) $t " <<<"$rules")" \
  && no "${hit#* * }'s permissions.${hit%% *} names $t"
```
