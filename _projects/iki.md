---
layout: project
title: "Iki"
description: "Open 2D character engine for the web whose auto-rigger wires blink, lip-sync and head turns into a .iki model, from a character an AI agent draws, one picture it cuts, or layers you already have."
tagline: "AI-Rigged 2D Character Engine for the Web"
tech_stack:
  [
    "TypeScript",
    "WebGL2",
    "MCP",
    "Claude Code plugin",
    "pnpm Monorepo",
    "React",
    "Vitest",
    "Changesets",
  ]
github_url: "https://github.com/zeikar/iki"
demo_url: "https://zeikar.dev/iki/"
llms_url: "https://zeikar.dev/iki/llms.txt"
image: "/assets/images/projects/iki.png"
gadget_no: 17
date: 2026-06-04
---

**Iki** (息 breath · 生き life · 粋 chic) is a 2D puppet rig engine for the web, and an AI agent can build its characters: describe one, and an image model draws it, the agent cuts the picture into parts, and the auto-rigger turns them into a rigged, animated model. Hand the agent one finished picture instead, and it starts from that. Art already in layers needs no AI at all: the editor rigs it in the browser. Live2D Cubism is the industry standard and [Inochi2D](https://inochi2d.com/) the established open alternative. I made Iki because I couldn't find a permissive license, a plain-text format, and a rig an agent can build in one place.

## An agent draws and rigs the character

- **What goes in:** one of three things. A text description, from which the plugin has one picture drawn. A finished, front-facing picture of your own, a bust or a whole figure. Either way the plugin cuts the picture into layers in place and paints in what each layer hides. At rest a bust keeps the picture's own pixels, apart from the mouth; a full body may be mostly redrawn. The third is your own transparent PNG layers named by role, or a plain PSD of the same layers, in the editor. `face`, `eye_L`, `eye_R` and a mouth (one drawing, or a lip set that folds open) are required; irises, brows, lashes, nose, blush, hair, and torso are optional.
- **What comes out:** a validated `.iki` model that blinks, gazes, lip-syncs, turns, nods and tilts its head, moves its brows, and breathes, with hair swaying on physics. It also gets motions, from a nod to turning away in a huff; loops for listening, thinking and swaying; and expressions that a host plays by name, from smile and wink to smug and unimpressed. On a turn the nose leads, the features slide across the face, and the back hair trails behind, so it reads as a head rotating rather than a cutout sliding.
- **How an agent drives it:** the `@ikijs/mcp` server exposes `auto_rig_from_layers`, plus `compose_layers_from_parts` to place generated part images on a shared canvas and `measure_layers`, a geometry report that catches an iris the wrong size for its eye or a cropped edge before it costs another round of image generation. `measure_turn_reference` measures how far a head turns between a front and a turned reference image, so the rig's turn can be fitted to it. For a finished picture, `view_illustration_grid` shows it under a coordinate grid so the agent can read landmarks off it (the eyes, the brows, the bangs), and `cut_layers_from_illustration` cuts along them and reports numeric checks the agent fixes against.

![Stella, a front-facing picture of a lavender-haired girl in a cardigan, beside the same picture rigged by Iki: she looks around, talks, winks, laughs, is startled and turns away in a huff.](/assets/images/projects/iki-stella.webp){: loading="lazy"}

Stella started as one picture from an image model. Google's Nano Banana 3 drew most of her layers from it, the agent's scripts joined them, and the auto-rigger did the rest.

[Ember](https://zeikar.dev/iki/playground/?model=ember), at the top of this page, is a full body from one tall picture: her feet stay planted while her hips and knees move, and her elbows bend. [Volt](https://zeikar.dev/iki/playground/?model=volt) and [Ash](https://zeikar.dev/iki/playground/?model=ash) were made the same way. A full body takes the agent longer than a bust, and the picture has to suit it: arms hanging clear of the body with empty hands, a gap between the legs, loose hair.

The plugin, for Claude Code and Codex, bundles the server with its skills: one draws a character from a description and rigs it, one cuts and rigs a finished picture, and one does the drawing for both. Drawing goes through Codex CLI's image tool; without it, the skill hands you the prompts. A full body also needs its layers drawn by Gemini, with your API key or by hand in the web app.

```
/plugin marketplace add zeikar/iki
/plugin install iki@iki
```

Any other agent that runs MCP servers and can edit images can rig a finished picture too. You ask the Gemini app for the picture's layers one at a time, and the agent cleans them up and rigs them through the same server; [the guide](https://github.com/zeikar/iki/blob/main/packages/mcp/ANY-AGENT.md) has the prompts for both of you.

## What a rig is made of

That only works because the model is small and readable. A `.iki` file is one JSON document, textures included, and it's made of:

- **Parameters.** Named, ranged values like `ParamAngleX` or `ParamEyeLOpen`. A standard set of ids lets any host drive any model without wiring it up per model.
- **Parts.** Quads or triangle meshes cut from a texture atlas, moved, rotated, scaled, and faded by parameters through linear bindings.
- **Deformers.** Pivoted matrix deformers in a parent hierarchy, plus warp grids with keyforms, including 2D grids that blend a head turn with a nod.
- **Clipping masks.** Stencil-based, so an iris clipped to its eye white never spills out at extreme gaze.
- **Physics.** Spring-mass-damper rigs and multi-segment gravity chains for hair.

The validator fails fast and names the exact path, e.g. `parts[3].mesh.indices[12] 40 is out of range`, so an agent can check its own output. The WebGL2 runtime depends only on the format and knows nothing about its host, which sets parameters from lip-sync, gaze, and expressions while the engine's motion driver handles idle blinking, breathing, and physics.

## Using it

The format, engine, a headless editing core, and the MCP server are on npm under `@ikijs`. The [landing page](https://zeikar.dev/iki/) plays Stella live. The [playground](https://zeikar.dev/iki/playground/) opens on her too, with the sliders, expressions, and motions a host would use. It switches between characters, full-body ones among them, and opens any `.iki` you load. The [editor](https://zeikar.dev/iki/editor/) auto-rigs a set of named layers (or [its sample set](https://zeikar.dev/iki/editor/?sample)) in a couple of seconds, authors parts, deformers, and physics rigs, and exports a validated `.iki`.

The runtime goes wherever WebGL2 does: a web page, an Electron window, an OBS browser source. [Charivo](/projects/charivo/) renders `.iki` models through [`@charivo/render-iki`](https://www.npmjs.com/package/@charivo/render-iki), and its [playground](https://zeikar.dev/charivo/playground/) runs Iki characters, Stella, Twin and the full-body Mint among them, with no API key: they react to buttons with expressions and glances and speak pre-recorded lines with lip-sync. Its [live demo](https://charivo.vercel.app/?character=twin) lets you talk to Twin and Mint by chat or voice.

![Charivo's playground with Iki's Stella smiling. Under her, the claims readout shows one explicit claim, smile, held for the next speech or 7.3 seconds. Beside her are buttons for reactions, pre-recorded voice lines, the AI pick and expressions.](/assets/images/projects/charivo.webp){: loading="lazy"}

## An engine, not an app

Iki covers the ground Cubism covers for Live2D: the model format, the rigging, and the runtime that plays the result. What moves the character is up to the app on top. It sets parameters, and the engine doesn't care whether they come from an AI's reply, the pointer or a face tracker.

So webcam tracking isn't part of Iki, just as Live2D streamers get theirs from an app like VTube Studio (which doesn't load `.iki` models). It can be built on top, and someone has: [Yuzuki's browser studio](https://x.com/Elyvsaya/status/2132086354037375119) runs on Iki's engine with webcam face tracking and a transparent background for OBS. Charivo is my own app layer, for characters an AI drives.

## Not there yet

Iki hasn't reached 1.0, and until then the `.iki` format can still change. Characters are front views that turn about 30° either way, not full 3D turns. It can't load Live2D models, and there's no native or Unity runtime. For production-grade rigging today, use Cubism; [Live2D alternatives, compared](/iki/live2d-alternative/) sets Iki beside Cubism, Inochi2D and Spine.
