---
layout: project
title: "Window Seat"
description: "An endless ride on a Japanese local train, seen from the window seat and drawn like an anime background. Rice paddies, small stations, sea coast and tunnels slide past while afternoon turns to night and summer to autumn. No destination, just the next station."
tagline: "Ambient Japanese Train Ride in the Browser"
tech_stack: ["Three.js", "TypeScript", "WebGL", "GLSL", "Web Audio", "Vite", "Vitest", "Playwright"]
github_url: "https://github.com/zeikar/window-seat"
demo_url: "https://zeikar.dev/window-seat/"
image: "/assets/images/projects/window-seat.png"
gadget_no: 36
date: 2026-12-09
---

Window Seat puts you on the bench of a two-car local train somewhere in rural Japan and lets you look out. The train stands at a small station, pulls away on its own, and from then on the countryside goes by: rice paddies, utility poles, level crossings, villages, river bridges, the sea, a tunnel now and then. Every few minutes it slows into the next station, waits and leaves again. There is nothing to steer and nothing to win. It is a page to leave open for an evening.

It is the ground-level sibling of [Elsewhere](/projects/elsewhere/). That one is mostly empty space with an event every 40 seconds; this one is the opposite, a view that is full every second.

## A line that doesn't exist

The whole line is generated from a seed, so it never ends and no real railway is copied. Station names are put together from kanji place-name parts, with the reading in hiragana and romaji on the board, and no two stations in a row look alike. The land is laid out the way land is used before anything stands on it: lanes, irrigation ditches and paddy blocks first, then houses that face their lane, with trees in gardens and along roads rather than out in a field. Most stretches of coast get something of their own, such as a small harbour or a windbreak of leaning pines.

At the normal speed, within about five minutes of loading, every ride has passed a crossing, a village and a tunnel and stopped at a station. The seed is written into the URL, so a copied link replays the same line, and the settings menu can copy one that starts at the very place you are looking at.

[![A small Window Seat station in spring, cherry trees in bloom behind its fence](/assets/images/projects/window-seat-spring.webp)](/assets/images/projects/window-seat-spring.webp)

## The day passes

A ride opens on a summer afternoon. Two minutes in, the light starts to turn: the white clouds go gold, the sun comes round to the window, then windows, street lamps and vending machines come on one by one. Night usually ends in a long tunnel, which comes out into another afternoon. A whole day takes about half an hour. Now and then the sky closes over and it rains, with drops running down the glass at a stop and back across it at speed.

To keep one hour or one kind of weather, hold it in the settings menu, or step through the hours with T and the weather with W.

[![Window Seat's coast at golden hour: a fishing harbour at the foot of a wooded headland, the low sun lighting the seats](/assets/images/projects/window-seat-coast.webp)](/assets/images/projects/window-seat-coast.webp)

## A year in four tunnels

The ride sets out in summer, and as the days pass, so does the year. The change happens out of sight, usually behind the wall of the tunnel that ends the night. In autumn the rice is gold or already cut and hung on racks, red spider lilies line the levees and the woods turn. In winter snow lies on the roofs and boughs, and what falls from a closed sky is snow, not rain. In spring the cherries bloom by the stations while the paddies are flooded and planted. Each season has its own sky, its own light and its own advertisements above the window.

The line underneath stays the same, so one place can be seen in all four. The picture at the top of this page is a single view cut into four strips, and these links open that spot in [spring](https://zeikar.dev/window-seat/?seed=42&at=12306&time=day&weather=clear&season=spring){: target="_blank" rel="noopener" data-track="demo" data-project="window-seat" data-placement="project_page"}, [summer](https://zeikar.dev/window-seat/?seed=42&at=12306&time=day&weather=clear&season=summer){: target="_blank" rel="noopener" data-track="demo" data-project="window-seat" data-placement="project_page"}, [autumn](https://zeikar.dev/window-seat/?seed=42&at=12306&time=day&weather=clear&season=autumn){: target="_blank" rel="noopener" data-track="demo" data-project="window-seat" data-placement="project_page"} or [winter](https://zeikar.dev/window-seat/?seed=42&at=12306&time=day&weather=clear&season=winter){: target="_blank" rel="noopener" data-track="demo" data-project="window-seat" data-placement="project_page"}. The settings menu holds the season you like best.

[![A small Window Seat station on a winter night, snow falling past its lit wooden shelter](/assets/images/projects/window-seat-winter.webp)](/assets/images/projects/window-seat-winter.webp)

## Drawn and played in code

The ride loads no image, 3D model or recording. Surfaces, clouds and trees are painted in code in your browser, and the only outside assets are open-licence fonts, cut down to the characters the signs and advertisements use. Four seasons and the sound included, the whole download is about 1.2 MB. Nine of the advertisements have pictures drawn in code after drafts from an AI image generator; the drafts themselves are not shipped. The look is anime light on real materials: soft bands of shade, coloured shadows and thin ink lines, over shadows and reflections worked out from the sun and sky. Four quality presets run from Low to Ultra, and by default the page picks one from how fast your device draws it; Low leaves out the sun's shadows.

Sound is off until you turn it on, and it is made in code too. Every wheel knocks over the same rail joints that make the carriage bump. A crossing's bell strikes in time with its lamps, and when the train slows you hear the land outside: on a summer ride, cicadas by day and frogs by night. Before each station the guard announces its name through a poor loudspeaker, in a synthetic voice you can only half understand. With the sound on, the ride carries on in a hidden tab, so it can keep you company while you work.
