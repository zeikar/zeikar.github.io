---
layout: project
title: "ikiru"
description: "An AI VTuber that runs her own show: she decides when to speak, answers chat, plays Minesweeper and High-Low, and says goodbye, with nobody at the controls."
tagline: "Open-Source Autonomous AI VTuber"
tech_stack: ["TypeScript", "Charivo", "Iki", "Next.js", "OpenAI", "Gemini", "Qwen3-TTS", "React", "Vitest"]
github_url: "https://github.com/zeikar/ikiru"
image: "/assets/images/projects/ikiru.png"
gadget_no: 37
date: 2026-12-12
---

**ikiru** is an open-source AI VTuber (AITuber) that runs a show of her own. Akashi Ikumi opens the stream, talks through her topics or plays a game, answers chat, fills the quiet moments and says goodbye after ten minutes or so, with nobody at the controls. She speaks English.

[Charivo](/projects/charivo/) gives her a voice, a face and a conversation, and [Iki](/projects/iki/) draws her. ikiru adds the part both leave out: deciding when to speak.

It is growing into a live YouTube channel, but it isn't one yet. For now it runs on your own machine, and the viewers are a mock: a text box, plus a few scripted ones or an LLM writing the chat.

## Rules decide when, the LLM decides what

Chat, game events, the show's schedule and a timer for silence all go to a Director. It is plain code with no LLM in it: it ranks what came in and picks the next line. The next part of the show goes first, then super chats and big moments in the game, then ordinary chat. Only the goodbye waits until everything else has been said. If eight seconds pass with nothing to say, she fills the silence herself, and a super chat can cut that filler short.

Only then is the language model asked for a line. A second, small call reads the finished line and picks a face and a motion, and the face can change the tone of voice. For a line about the game that call is skipped, because the game itself says how the moment feels. Where she looks is a rule too: at the chat while she works out an answer, and at the board while she plays.

[![ikiru's operator view: Ikumi beside her Minesweeper board, the stream chat with a super chat, and the Director's log of what it queued and started](/assets/images/projects/ikiru-operator.webp)](/assets/images/projects/ikiru-operator.webp)

*Her lines in these screenshots are scripted stand-ins. A real show writes its own.*

## She plays her own games

Minesweeper and High-Low run in a process of their own, with a separate player behind them. In Minesweeper a solver opens every cell it can prove safe, and in High-Low a rule takes the likelier call on exact odds. With an OpenAI key, a language model is asked about the hard choices only, such as a forced guess between near-equal cells. Without one, rules make those too.

The Ikumi you hear never picks a move. She is told what "she" just did and talks about it as her own, and at the big moments the game waits for her to finish before it goes on.

## Swap in your own character

Her name, personality, topics, voice, model, room and style of play are all in one file, and nothing else in the code names her. Edit it, add your own Iki model and a picture of the room, and the tests check that the model has the faces and motions you named.

## Running it

`pnpm onair` starts the app, the voice and the game together. It needs a Mac with Apple Silicon, Node, pnpm, uv and an OpenAI or Gemini key, and the local voice (Qwen3-TTS) is a 3.1 GB download the first time. On another machine, start the app with `pnpm dev` and the game with `pnpm game`, and the browser's own voice speaks for her. Pressing B shows the picture viewers would see, ready to capture in OBS.

A show keeps making LLM requests on your key until it ends or you stop it, and the servers have no authentication, so it is meant to stay on your machine. Setup is in the [README](https://github.com/zeikar/ikiru#readme), and the code is MIT.
