---
layout: project
title: "Bay One"
description: "A browser garage where you build machines from blocks, wheels, motors, pistons and cables on one grid, then switch on the power and see what physics makes of them."
tagline: "Physics Machine-Building Game in the Browser"
tech_stack: ["Three.js", "Rapier", "TypeScript", "Lua", "WebAssembly", "Vite", "Vitest"]
github_url: "https://github.com/zeikar/bay-one"
demo_url: "https://zeikar.dev/bay-one/"
image: "/assets/images/projects/bay-one.png"
gadget_no: 39
date: 2026-12-22
---

Bay One is a free machine-building game that runs in the browser, in English and Korean. Parts snap together on one grid: blocks, beams, plates, axles, wheels, motors, pistons, batteries, levers and eyes. Join them with cables, press Power on, and whatever you built does what physics says it does, which is not always what you meant. It is an early prototype, out to answer one question: can you build a machine nobody planned for?

Its sibling is [Ajar](/projects/ajar/), a plaza of doors into other worlds. That one is about being somewhere, this one about making things, and the plan is that a machine built here can one day be driven out there.

## No part knows what it is for

The simulation knows parts, faces and cables. It has no idea what a car is. A motor on a wheel makes a car, on a beam an arm, on a post a turntable. A piston under a car makes it hop, and at the end of a beam it punches.

Everything holds by one rule: faces that touch hold each other. A motor's steel end turns what sits on it, an axle's lets it turn freely, a piston's pushes it out and pulls it back, and a wheel holds only by its hub.

Example machines stand ready to take apart, among them a car, a grabber, a walker, a sweeper, a frog that hops on four pistons, and a rover that finds its own way around.

## When it fails, it says why

Weight, balance, grip, voltage, current and heat are all simulated, as deep as a player can see and fix with a decision. A motor too weak for its load heats up until it burns out, and the game tells you that a stronger gear would help. A cable pulled too far comes out. Two levers feeding the same place opposite ways make a short circuit.

The same machine run the same way always does the same thing, so when you change one part, that change is what made the difference.

## Something to try it on

There is nothing to win, but the road outside the garage has a gap in it, and every time a machine gets across, the gap is 40 cm wider the next time. A bell hangs higher each time it is rung, and a ball has to fly over a line that keeps moving away. The garage remembers the lightest machine that managed each one, and nothing is locked behind any of them.

## A few lines of Lua

A machine can carry code that presses its keys. This is all of the frog's:

```lua
while true do
  hold("Q", "E")
  wait(0.2)
  hold("A", "D")
  wait(0.6)
end
```

With an eye on the machine, `look(1)` says how many metres off the nearest thing is, which is how the rover stays off the edge. You don't have to start from an empty page: drive a machine by hand, and the game can write your run down as code that does the same.

[![Bay One's rover driving itself up the ramp towards the gap, with a panel showing how far each of its four eyes sees](/assets/images/projects/bay-one-rover.webp)](/assets/images/projects/bay-one-rover.webp)

## A machine is a link

The whole machine, code included, is kept in the page's address. Copy the link, and whoever opens it can take your machine apart. Since that code can come from a stranger, it runs in a sandbox that reaches only the keys and the eyes, and it is stopped if it never waits. Machines you want to keep can also be saved in your browser, each with a picture and a name.

The physics is [Rapier](https://rapier.rs), in a simulation that knows nothing about the screen, so it is tested without one. Three.js draws it, and Lua runs in WebAssembly, fetched only once a machine has code. The source is on [GitHub](https://github.com/zeikar/bay-one) under the MIT license.
