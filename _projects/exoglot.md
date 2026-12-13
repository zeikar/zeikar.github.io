---
layout: project
title: "Exoglot"
description: "English, Korean and six more languages to and from Na'vi. An LLM writes from a dictionary-grounded prompt, Reykunyu's analyzer checks every Na'vi word, and a sentence with a word it can't parse exactly is only ever shown as a draft."
tagline: "Na'vi Translator with Dictionary-Checked Words"
tech_stack: ["OpenAI API", "Reykunyu", "TypeScript", "Vercel Functions", "Vite", "Zod", "Vitest", "GitHub Pages"]
github_url: "https://github.com/zeikar/exoglot"
demo_url: "https://zeikar.dev/exoglot/"
image: "/assets/images/projects/exoglot.png"
gadget_no: 35
date: 2026-12-12
---

Exoglot translates between Na'vi, the language Paul Frommer built, and English, Korean, Spanish, French, German, Portuguese, Japanese or Chinese. A language model left alone writes Na'vi that looks right and isn't: misspelt words, an infix in the wrong slot, words that don't exist. So the model (`gpt-5.6-terra`) doesn't get the last word. Every Na'vi sentence it writes goes through [Reykunyu](https://reykunyu.lu)'s morphological analyzer, and only a sentence whose every word has an exact parse is shown as the translation. "Verified" means verified words, not a verified meaning, and the page says so under every translation it shows.

The interface is a static page on GitHub Pages, dressed as a deep-space observatory; the translation runs in one Vercel function. Exoglot is an unofficial fan project, not affiliated with the makers of Avatar.

## Every word goes through the analyzer

The validator sends the sentence to Reykunyu in the Forest dialect and reads its analysis. Each word needs a parse whose form is the word exactly as written. A word Reykunyu reaches only by correcting it (`kaeiyme` for `kameie`) is an error with the corrections shown as hints, and a word it has to respell into Forest Na'vi (`bay` for `pxay`) is a dialect error. The model also says what each word is, a lemma and its affixes, and one exact parse must match that claim, so a real word used as the wrong one is marked "Not verified" instead of passing.

In simple clauses it checks case marking too: with one transitive verb and exactly two core arguments, one has to take `-l` and the other `-t/-ti`, so `oe ngati kameie` fails. Anything outside the shapes it was built to judge (a dropped subject, an adposition, a participle) comes back `unchecked` rather than passed, and a word with several readings is never resolved in whichever direction would pass. The rules were tuned on 20 of Frommer's sentences only, every one of which validates, and then frozen.

What comes out is one of three states. Every word exact: the sentence is the translation, with case marking reported beside it, and marked "Not verified" if a word isn't the one the model said it was. Any word without an exact parse: the sentence becomes a labelled draft, "Draft, not a translation", with what failed listed under it. Reykunyu unreachable: the result says nothing was checked.

## A slice of the dictionary in every prompt

The model writes from a grounded prompt. First comes a fixed rules block of about 2,600 tokens: pronouns, particles, adpositions, case endings, the three infix positions, lenition, `kame` against `tse'a` for seeing, and the output format. It is byte for byte the same on every request, so OpenAI serves it from the prompt cache. Then come up to 60 entries from a snapshot of Reykunyu's dictionary (3,251 entries), found by mapping the input to English keywords (locally for English, with one short model call for every other language) and matching them against the glosses, plus the five closest of Frommer's training sentences as examples.

The prompt tells the model the entries are a part of the dictionary, not all of it, and never to coin a word. A concept it finds nothing for goes into a list instead, which the page shows as "No verified equivalent found", deliberately not "Na'vi has no word": a gap means retrieval and the model came up empty, not that the language lacks one.

## Word by word, both ways

Every checked result comes with a card per word, built from the same analysis the validator used: the root, part of speech, gloss and case, and each affix with what it does, so `kameie` opens up into `kame` and the positive-affect infix `‹ei›`. A word with several readings and no claim shows the first and lists the others.

Going the other way, Na'vi in, the analysis runs before the model sees anything. A word without an exact parse (unknown, misspelt or not Forest Na'vi) never reaches the model: it is swapped for a numbered placeholder, put back exactly as written in the translation, and marked as unverified, so the model can't quietly guess what a typo or a made-up word means. If a placeholder comes back lost or doubled, the translation is withheld.

## Scored on Frommer's own sentences

The eval harness uses 60 sentences Frommer posted on his blog Na'viteri, split by post: 20 for prompts and calibration, 28 held out, and 12 posted after the model's knowledge cutoff, so it can't have learned them. The judge for meaning never reads the Na'vi text: it gets Frommer's English and Reykunyu's parse of the candidate, word by word, so `oel ngati` and `oeti ngal` reach it as different sentences.

Only English and Korean have been measured; the other six languages were spot-checked when they were added. On the 40 scored sentences, English to Na'vi:

| | without grounding | grounded |
| --- | --- | --- |
| validated | 10/40 | 23 to 25 of 40 over four runs |
| same meaning as Frommer's | 1/40 | 24 to 30 of 40 |
| false "no word" flags | 22/40 | 1 to 3 of 40 |

Na'vi to English rose from a chrF of 57.4 to 67.9. Two of the grounded runs were the same command with fresh calls, and their totals sit within one row, but 13 of the 40 sentences changed between validated and not. So the numbers are a level, not a rate, and a single sentence's outcome is not stable from run to run. The full tables, including the validator's own false rejections on Frommer's Na'vi, are in [EVAL.md](https://github.com/zeikar/exoglot/blob/main/docs/EVAL.md).

## Free to run, with hard limits

Translations draw on OpenAI's complimentary daily tokens for organizations that share their data with it, so the page warns not to enter anything private. An English to Na'vi request costs about 3,500 tokens, which puts the 2.5M-token daily pool, shared with the rest of the account, at roughly 710 translations a day if cached input counts. A Vercel WAF rule limits each IP to 10 requests a minute, and the OpenAI project has an enforced monthly spend limit for anything past the pool. The key went into Vercel only after both were in place. The function logs status, lengths and timings, never the text.

The dictionary data is Reykunyu's, under CC BY-NC-SA, so Exoglot carries no ads and no paid tier.
