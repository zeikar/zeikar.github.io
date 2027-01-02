---
layout: project
title: "Exoglot"
description: "A Na'vi translator: write in any language to get Na'vi, or read Na'vi in eight languages. Every Na'vi word is checked against Reykunyu's dictionary and taken apart, and a sentence with a word the dictionary doesn't recognize is only ever shown as a draft."
tagline: "Na'vi Translator with Dictionary-Checked Words"
tech_stack: ["OpenAI API", "Reykunyu", "eSpeak NG", "TypeScript", "Vercel Functions", "Vite", "WebAssembly", "Zod", "Vitest", "GitHub Pages"]
github_url: "https://github.com/zeikar/exoglot"
demo_url: "https://zeikar.dev/exoglot/"
image: "/assets/images/projects/exoglot.png"
gadget_no: 35
date: 2026-12-12
last_modified_at: 2027-01-02
---

Exoglot translates into and out of Na'vi, the language Paul Frommer built for Avatar. Write in any language and get Na'vi back; paste Na'vi and read it in English, Korean, Spanish, French, German, Portuguese, Japanese or Chinese. A language model left alone writes Na'vi that looks right and isn't: misspelled words, an infix in the wrong place, words that don't exist. So Exoglot doesn't take its word for it. Every Na'vi word is checked against [Reykunyu](https://reykunyu.lu), a Na'vi dictionary and analyzer, and only a sentence whose every word is recognized is shown as a translation (a name written by its sound is the one exception, and it is marked), with its pronunciation and a synthetic voice that reads it aloud.

Exoglot is an unofficial fan project, not affiliated with the makers of Avatar.

## Only checked words count

Each translation into Na'vi ends in one of three states, and the page says which:

- **Words verified.** Reykunyu recognizes every word, names written by their sound aside, in exactly the form it was written, so the sentence is shown as the translation. If a word turns out to be a different word than the model meant, it is marked "Not verified" instead. In simple sentences the case endings are checked too, who does what to whom, and a mistake there is marked.
- **Draft, not a translation.** A word didn't check out, even after the model was given one chance to fix it. The sentence stays visible, with what failed listed under it.
- **Words not checked.** Reykunyu couldn't be reached, so the sentence is shown as an unverified draft and the page says nothing was checked.

"Verified" means the words, not the meaning: a sentence of real words can still say the wrong thing, and the page says so under every translation. When the dictionary has nothing for an idea, the result says "No verified equivalent found" rather than inventing a word or claiming Na'vi has none. A thing without a word may get a description in words Na'vi does have, shown beside the translation.

Going the other way, Na'vi in, the check runs first. A word Reykunyu doesn't recognize, a typo or a made-up word, is left exactly as you wrote it and marked, so the translation never quietly guesses at it.

## Every word taken apart

Each word gets a card with its root, what kind of word it is, and every prefix, infix and suffix with what it does. The greeting *Oel ngati kameie*, "I see you", comes apart like this:

| Word | Parts | Role |
| --- | --- | --- |
| **oel** | `oe` I + `-l` | the one who sees |
| **ngati** | `nga` you + `-ti` | the one who is seen |
| **kameie** | `kame` see into + `‹ei›` | said with a warm feeling |

Under the translator sits a table of common phrases (hello, thank you, I love you, goodbye), each one checked the same way.

## Na'vi text-to-speech

A sentence whose words all pass gets its pronunciation in IPA and a Listen button, and the word cards and phrases have their own. The voice is synthetic: [eSpeak NG](https://github.com/espeak-ng/espeak-ng) with a Na'vi voice defined for it, ejectives and trilled `rr` included, compiled to WebAssembly so the sound is made in your browser and nothing is sent anywhere. No Na'vi speaker has checked it, so take it as a rough guide, not a teacher.

## Tested on Frommer's own sentences

Exoglot is scored on sentences Frommer posted on his blog, Na'viteri, and kept apart from the ones its rules were tuned on. Nearly all of its translations into Na'vi come back with every word verified, where a model writing without the dictionary managed about a quarter, and a judge rates most of them the same meaning as Frommer's. Only English and Korean have been measured; the six other languages were spot-checked, and no other language has been tried.

How the check works and what it still misses is in the Lab note [Checking an LLM's Na'vi Translations Word by Word](/blog/checking-llm-navi-word-by-word/), and the current numbers are in [EVAL.md](https://github.com/zeikar/exoglot/blob/main/docs/EVAL.md).

## Free, but not private

Exoglot needs no sign-up, and it carries no ads or paid tier: the dictionary data is CC BY-NC-SA, which rules them out. It runs on OpenAI's free daily tokens for accounts that share their data, so OpenAI may train on what you type, and I may read it there to improve the translations: don't enter anything private. Each visitor can send 10 translations a minute.
