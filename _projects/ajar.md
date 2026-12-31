---
layout: project
title: "Ajar"
description: "A plaza in the browser with three doors standing a little open. Behind them are islands with a sixth of the gravity, a neon road that never ends and a home of your own, and you walk through with no cut and no loading."
tagline: "Walkable Portals Between Worlds in the Browser"
tech_stack: ["Three.js", "TypeScript", "WebGL", "GLSL", "Web Audio", "Vite", "Vitest"]
github_url: "https://github.com/zeikar/ajar"
demo_url: "https://zeikar.dev/ajar/"
image: "/assets/images/projects/ajar.png"
gadget_no: 40
date: 2026-12-27
---

Ajar is a free first-person world that runs in the browser, in English and Korean. You stand on a bright plaza in a city of the future, in front of three doors that are a little open. Behind each is a place with its own rules, and you walk in. There is nothing to win and nothing to install, but it needs a computer with a keyboard and a mouse, runs best on a real graphics card, and is worth playing with the sound on.

It is an early prototype for one person at a time, out to answer one question: does walking through a door feel like going somewhere?

## A door never lies

What you see through the gap is the real place, drawn live, and it shifts as you move your head. You step over the sill with no cut, no fade and no loading, and what your body can do changes as you cross. Turn round, and the plaza is still there through the door you came in by.

## Three doors

- **Weigh less.** Islands of rock under a blue moon, with a sixth of the gravity. A held-up sail slows your fall and catches the wind, enough to cross a valley that is too wide to jump.
- **Run faster.** A neon city at night with one straight road through it. The longer you run, the faster you get, and the road never ends. Hold R, and time winds back until you are out on the plaza again.
- **Come home.** A flat high up in the city you see from the plaza, with a catalogue of furniture, lamps and plants, and walls and floors to change. Whatever you put down stays there for your next visit in the same browser.

[![Ajar's neon road at night, black glass between dark towers with pink windows, and a figure in a long coat about to run](/assets/images/projects/ajar-neon.webp)](/assets/images/projects/ajar-neon.webp)

A small open car stands on the terrace at home, and it drives through every door like you do.

[![The home in Ajar: a bright living room with a low table and shelves, and a small open car on the terrace](/assets/images/projects/ajar-home.webp)](/assets/images/projects/ajar-home.webp)

## Somebody lives on the plaza

They wear an orange coat, stroll about, wave when you come near, and have a word for you when they saw you go in at a door. Press Enter near them and you can talk. They are not an AI and don't pass for a person: they follow a script, and every answer was written beforehand and is picked by what your words seem to be about. What you type is sent nowhere.

## The simulation doesn't know who is playing

At the centre is a simulation of bodies, doors and each world's rules, with no screen and no keyboard. You and the resident send it the same few intents, such as walk, jump or wave, and the picture only shows what it says is true. That is why a scripted walker can go through every door in the tests, and why whoever moves a body, or whatever draws the picture, can be swapped later. Every shape and pattern you see is made in code, so there are no models or textures to load.

## What comes next

The dream is one place that holds every other place, where you can go anywhere and other people are too. The next steps are an AI that thinks for the resident and a race against your own best run. Friends on the same plaza come after that, then worlds that other people make. A headset is part of the dream, with no date yet.

It grows the same dream as [Bay One](/projects/bay-one/) from the other end: that one is about making things, this one about being somewhere. The plan is for them to meet at a door, with a machine built in Bay One taking the car's place here. The source is on [GitHub](https://github.com/zeikar/ajar) under the MIT license.
