---
layout: project
title: "okaeri"
description: "A local-first AI companion for Mac who remembers yesterday: open the app and she welcomes you back, then asks how the interview went."
tagline: "Local-First AI Companion with Memory for Mac"
tech_stack: ["Electron", "TypeScript", "Charivo", "Iki", "SQLite", "Supertonic TTS", "React", "MediaPipe", "Vite", "Playwright"]
github_url: "https://github.com/zeikar/okaeri"
demo_url: "https://github.com/zeikar/okaeri/releases/latest"
demo_label: "Download for macOS"
image: "/assets/images/projects/okaeri.png"
gadget_no: 38
date: 2026-12-17
---

**okaeri** is an open-source AI companion for Macs with Apple Silicon. The name is what you say in Japanese to someone who has just come home (おかえり, "welcome back"), and it is what she does: open the app and she greets you before you type a word. Tell her about Friday's interview, close the app, come back three days later, and she asks how it went.

You type, and she answers out loud. Stella speaks English, and a second character, Kaeri, speaks Korean.

## What she remembers

When a conversation ends, the model she talks with turns it into memories, a summary, the things left open ("the interview on Friday") and the things you asked of her ("call me boss"). From then on every line she says is given the most recent and important of them, and she brings one up only when it fits.

All of it is on show in Settings. You can delete any memory, add one, or delete a conversation's lines.

## When she speaks first

Rules decide whether she speaks, and the model only decides what she says. Coming back after a week isn't greeted like coming back after lunch, and reopening the app within ten minutes isn't greeted at all. She raises one open thing at a time, and if it has a date, only once that day has passed. In a long silence she may say something, but once two of her lines in a row go unanswered, she waits for you.

If you turn the camera on, her eyes follow you, and she notices when you step away and come back. The face detection runs inside the app and the video never leaves it. The camera is off by default.

## A room with a window

Stella lives in a room, and the sky in her window follows your clock, from the afternoon to the lamp coming on at night. Give the app your location and it follows your sunset and your weather too.

[![Stella's room in okaeri by day, at dusk, in the rain at night and in the snow](/assets/images/projects/okaeri-weather.webp)](/assets/images/projects/okaeri-weather.webp)

## What stays on your Mac

Her memory is a SQLite file on your Mac, and her voice is made there too, by Supertonic 3, after a 400 MB download the first time. The language model is your choice:

- **A local model**, through Ollama, LM Studio, mlx-lm or llama.cpp. No conversation leaves your machine.
- **OpenAI**, with your own key. Your conversations then go to OpenAI, along with the memories that go into each line, and the key is saved as plain text in a file only your account can read.

Your location, if you set one, is rounded to about a kilometre and sent to [Open-Meteo](https://open-meteo.com) for the weather.

## Installing it

```
curl -fsSL https://raw.githubusercontent.com/zeikar/okaeri/main/install.sh | bash
```

That puts okaeri in Applications, and after that it offers its own updates. The app is self-signed, not notarized, so macOS blocks a copy downloaded in a browser until you clear its quarantine flag; the [README](https://github.com/zeikar/okaeri#run) has the command. It is early: there is no voice input yet, and Kaeri's look is a placeholder.

okaeri is built on [Charivo](/projects/charivo/), which handles the conversation and the voice, and [Iki](/projects/iki/), which draws her. It started from the app shell of [ikiru](/projects/ikiru/), my AI VTuber. The code is MIT.
