---
layout: project
title: "Commentarium"
description: "Chrome extension for commenting on any web page: small creatures stand by the sentences people quoted, and a side panel holds the replies, votes, and ratings."
tagline: "Chrome Extension for Comments on Any Website"
tech_stack: ["Chrome Extension", "Next.js", "React", "TypeScript", "Firebase"]
github_url: "https://github.com/zeikar/commentarium-extension"
demo_url: "https://commentarium.app"
image: "/assets/images/projects/commentarium.png"
gadget_no: 5
date: 2023-05-09
---

Commentarium is a Chrome extension for commenting on any web page, on the page itself. Where people have commented, small creatures stand by the sentences they quoted and say what was written. A side panel holds the full threads, votes, and ratings, backed by a Next.js + Firebase app. Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/hogjejflnephnomijedgfocipidnkemf).

## Comments with legs

Select a sentence to comment on it, and a creature of your own stands there for everyone who has the extension. A couple of them speak up when you arrive, and the rest sleep until you click them. The pink one in the bottom left corner sends everyone to sleep, or hides them on one site or everywhere.

Showing comments without opening the panel raises a question: does the extension report every page you visit? It doesn't. It downloads a list of hashed IDs of pages that have comments and checks each page against it on your device. Only a page on that list has its address sent, trimmed and without cookies, to fetch its comments. Any other page's address is sent only while the panel is open, or when you click "Comment" on text you selected.

## What the panel does

- **Comments and ratings on any URL** — Markdown editor, threaded replies, soft delete
- **Votes that stay consistent** — up/down votes run transactionally, and casting the opposite vote auto-cancels the previous one
- **Sorting beyond newest first** — from Best and Trending to Controversial and Random. The Best, Trending, and Recent Activity scores are denormalized into a `sortMeta` field and refreshed after each write, not recomputed on every read
- **Anonymous or Google sign-in** — anonymous accounts upgrade to Google *without losing their UID*, so a user's history survives the upgrade
- **A privacy guard** — before a URL is shown, an entropy check flags token-like path segments (session tokens, signed links) so private URLs don't leak into a public feed

## The hard part: auth inside a third-party iframe

The comment panel the content script adds to each page is `commentarium.app` content in an iframe on arbitrary sites — a textbook third-party context, where browsers block the session cookie. Making sign-in work there without `chrome.cookies` or host permissions turned into its own redesign around CHIPS partitioned cookies. I wrote it up: [From chrome.cookies to CHIPS](/blog/from-chrome-cookies-to-chips/).

Google sign-in in the service worker had a trap of its own: `chrome.identity.getAuthToken` can silently drop its cancel callback, so closing the account chooser sometimes produced no answer at all. A keepalive and a timeout held the line, and the timeout had to stay under Chrome's five-minute cap on a single request. Switching to `launchWebAuthFlow`, which reports a cancel reliably, made both unnecessary: [When getAuthToken Misses a Cancelled Sign-in in a Chrome Extension](/blog/from-getauthtoken-to-launchwebauthflow/).
