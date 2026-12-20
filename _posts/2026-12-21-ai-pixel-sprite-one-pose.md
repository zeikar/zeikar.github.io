---
title: "How dotomata Turns One AI-Drawn Pose into an Animated Pixel Sprite"
subtitle: "Asked for every frame, the image model gave me 150,000 colours and a shield that changed hands mid-swing. Asked for one 80-pixel pose, it drew one 166 pixels tall."
date: 2026-12-21
unit: dotomata
lang: en
translations:
  ko: /blog/ko/ai-pixel-sprite-one-pose/
description: "Building dotomata, an AI pixel art sprite generator: why the image model draws only one pose, how a size pass tames the heights it ignores, and and the Codex run that took its neighbour's picture."
---

[dotomata](/projects/dotomata/) makes game sprites from a sentence or a card illustration: an idle loop, an attack, a hit and a fall, on one transparent sheet with a motion JSON beside it. It started in October as a tool inside a game of my own, and the [sprite player](https://zeikar.dev/dotomata/) now plays what it makes in the browser. The part I wanted to write down is how little of a sprite the image model ends up drawing.

![Four pixel sprites made with dotomata, two adventurers, a lynx and a tortoise, playing the same animations in step: idle, attack, hit and down](/assets/images/projects/dotomata-demo.gif)

## Four ways to make a sprite

Before writing the tool, I tried four ways of making the same few characters and wrote down what each one produced.

| Approach | What came out | Verdict |
|---|---|---|
| The model draws every frame | Good designs. But one "pixel" measured anywhere from 5.7 to 8.0 screen pixels, a frame held 150,000 to 200,000 colours, and after keying out the background 37–58% of the edge pixels were still pink. One character's frames ranged from 286 to 512 px wide, her head changed length from frame to frame, and the knight's shield switched hands in the middle of his attack | Unusable |
| Code draws everything, 32 px | 11 to 18 colours, no half-transparent pixels, consistent by construction. Also plain, and stiff in motion. About 50 lines per new character | A placeholder |
| The model draws one pose, code does the rest, 48 px | The format held. But shrinking to 48 px turned faces and armour into noise. The knight, the worst case, needed 23.6% of his cells fixed by hand | Too small |
| The same at 80 px | Close to the model's original. The knight needed 2.6% of his cells fixed by hand (not quite like for like, since the clean-up rules differed), and took about 8 minutes | **Adopted** |

The first row is the case for everything after it. Each frame was a separate drawing, so nothing tied one frame to the next: not the pixel size, not the palette, not which hand held the shield. Animation needs the same character twenty times. An image model gives you twenty similar characters.

So the model draws one thing, the character standing still on flat magenta, and code makes every frame from it, plus a few small drawings swapped in, like a raised arm or the fallen pose. The pose is split into parts on a rig (head, torso, arms, legs, a weapon or shield on a joint), and motion templates move those parts by whole pixels. Nothing rotates and nothing scales, so every frame keeps the drawn pose's grid and palette. The head can't change length, because there is only one head.

Those prototypes lived in my Downloads folder, and they didn't survive. What did was a page of notes with the table above, so the rebuild two days later began from the notes: the draw order fixed up front (feet, body, head, weapon, hands), or a staff slides behind the face; a 4-frame shield bash moves the shield 53 px in one 70 ms frame, which reads as teleporting, so it takes 6.

## The model draws on its own grid

The prompt asks for a size. The model doesn't follow it. Asked for an 80-pixel knight, it drew one 132 pixels tall, then 116 with its own earlier design as a reference. Across 95 generations for 12 characters, 80-pixel humanoids came back as tall as 166, a 112-pixel boss at 193 to 205, and a 52-pixel bat failed the height check 9 times out of 9.

The model draws on a pixel grid of its own, and the size it picks has little to do with the one asked for. Shrinking in code is easy. Shrinking well isn't, so each sprite takes two passes:

1. **Design pass.** Generate a few candidates and pick the design closest to the description, ignoring size.
2. **Size pass.** Shrink the pick to the target height in code, then send the small version back as a block-exact reference and ask the model only to clean up the face, the outline and the metal on that grid.

Even the size pass misses: in it, one humanoid came back at 226 and a 40-pixel monster at 342. Those go back into the batch, and a candidate that passes the height check is picked.

The shrink had its own trap. Taking each new cell's most common colour erased one-pixel outlines wherever two old cells merged into one, because the outline was never the majority. So a dark outline colour wins a cell once it covers enough of it.

The bat never passed the size pass. For a case like that, the shrunken reference itself can be adopted as the source, but only untouched, and only by a person: the tool checks that its hash and settings reproduce it pixel for pixel. Faces lose detail that way, which can mean more hand fixes.

Wording mattered more than I expected. In December, a prompt variant that called the size pass a "pixel-art cleanup pass" made the model redraw 3 of 4 small characters at 2 to 7 times their height. Rewritten to say "keep the reference's block size", it held in every run ([`256aab2`](https://github.com/zeikar/dotomata/commit/256aab2)).

## Reading the pixels back

A generated picture is a photo of pixel art, not pixel art. Turning it back takes a few steps, and each one has a number in the notes:

- **The background isn't `#FF00FF`.** It sat around (249, 5, 249) with noise of ±31, so it's keyed with a tolerance, and the pink fringe left around the figure is peeled off after.
- **The grid has to be square.** Measured per axis, one picture's horizontal spacing came out as 5.28 when the real one was 5.80. The search now tries one square cell size and offset, and keeps the one whose grid lines catch the most colour edges.
- **A rule that helped at 48 px hurt at 80.** Deleting isolated single cells cleaned up the small sprites. At 80 px it changed 361 cells, among them the pupils and the tips of a cross, and was switched off.

One fix I tried and threw away. Hand fixes keep landing on outlines and eyes, so in November I tested the same dark-wins idea one step later, when reading a generated picture back into cells. Run against eight characters' approved sources, it saved 9 to 20 hand fixes per character and changed 413 to 1,305 cells I had already approved. Hand fixes were only 20 to 104 cells per character to begin with, and since the size pass already hands back even blocks, the most common colour is usually right there.

## The run that took its neighbour's picture

Images come from Codex's image tool, through `codex exec`, several runs in parallel. Early on each run was told to save its picture to a file. Two things went wrong with that.

When a save failed, the model generated again on its own. One run made 9 pictures against a cap of 5. And in a parallel batch, a run that couldn't find its own file copied the newest file from the run beside it, so one character's card-art candidate was byte-identical to another's. In October the fix was to keep a saved file only if its hash matched an image from that run's own session.

In November the picture stopped being a file altogether. Each run's own Codex session record holds the images it generated, and dotomata reads the picture out of that record. A file the model saves is never read, and an image whose hash is already recorded anywhere is refused. The session record also does the counting, since `codex exec --json` reports no image events.

That fix made a new failure. With nowhere to save, the model sometimes called the image tool a second time to "hand over" its picture, and that call drew something else from a throwaway prompt: 3 runs of 16 in one November batch. Now the first picture in the record is the one kept, and the prompt forbids calling the tool again to hand the picture over. The Codex plugin added yesterday draws inside the conversation instead of through `codex exec`, and takes its pictures from that thread's session record the same way ([`9fe83dd`](https://github.com/zeikar/dotomata/commit/9fe83dd)).

Each character has a cap on generations, and a batch that would cross it doesn't start. It began at 3, went to 9 the day the size pass arrived, and is 15 now. One character used 12.

## The same pixels on every machine

Every sprite can be rebuilt from what's committed: the generated image, the grid, the list of hand fixes and the part data. `verify` rebuilds them all and compares. The first Linux CI run flagged every PNG as changed anyway. Pillow's zlib-ng compresses the same pixels into different bytes on Apple silicon and on Linux x86, so PNGs are compared by their decoded pixels now, and JSON and GIFs still byte for byte.

## Out of the game

In November I moved the pipeline out of the game into its own public package. Similar tools were multiplying fast, and I'd rather develop it in the open than mirror a snapshot. The first commit was 34 files ([`5f30193`](https://github.com/zeikar/dotomata/commit/5f30193)), and the Claude Code plugin went in the same day ([`e37182e`](https://github.com/zeikar/dotomata/commit/e37182e)). The game now pins a tagged version like any other user.

In December nine of the game's characters were built with dotomata overnight. For that one batch an agent approved every checkpoint in my place, even the two that are normally mine, and wrote down a reason for each. That batch is where most of December's fixes came from. One was a timeout: Claude Code stops a foreground command at 600 seconds, and the generation record is written only after the whole batch, so the default dropped to 540 ([`a005d37`](https://github.com/zeikar/dotomata/commit/a005d37)).

Yesterday brought the Codex plugin ([`fd94ade`](https://github.com/zeikar/dotomata/commit/fd94ade)), a Unity 6 package and a small web module that play the sheets ([`f06fc48`](https://github.com/zeikar/dotomata/commit/f06fc48)), and the sprite player.

## What's still a person's job

Two of the four checkpoints normally stay with a person: adopting a candidate, and approving the final animation. Hand fixes are still real work: in the prototype, 590 cells of body sat hidden behind the knight's shield until the bash moved it, and they had to be filled in, 116 of them by hand. But hand fixes are a list of cell edits with a reason each, counted in the build report, and the model only ever draws a standing pose, one per run. Everything that has to stay the same across twenty frames is code.

The code is on [GitHub](https://github.com/zeikar/dotomata) and [PyPI](https://pypi.org/project/dotomata/) under MIT. The README covers installing it as a Codex or Claude Code plugin, or running it as a plain CLI, starting from `uvx dotomata init`.
