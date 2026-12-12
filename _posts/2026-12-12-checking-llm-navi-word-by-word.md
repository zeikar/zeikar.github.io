---
title: "Checking an LLM's Na'vi Translations Word by Word"
subtitle: "Exoglot has a language model write Na'vi and a dictionary's analyzer read every word back. Grounding the prompt took validated translations from 10 of 40 to about 24, and the analyzer had nothing to object to when the most famous line in the language came back with the wrong verb."
date: 2026-12-12
unit: exoglot
lang: en
translations:
  ko: /blog/ko/checking-llm-navi-word-by-word/
description: "How Exoglot checks an LLM's Na'vi: Reykunyu's morphological analyzer on every word, a dictionary-grounded prompt measured on Paul Frommer's own sentences, and the mistakes a word check can't see."
---

[Exoglot](/projects/exoglot/) translates English or Korean to and from Na'vi, the language Paul Frommer built for Avatar. A language model writes the translation. Nobody in the loop reads Na'vi: not me, and not the model either, in any way I could trust. Ask one for Na'vi and it answers fluently, with apostrophes and infixes in all the right-looking places, and some of the words don't exist.

So the model's output is never the end of a request. Every Na'vi word goes through [Reykunyu](https://reykunyu.lu)'s morphological analyzer, the one behind the community's Na'vi dictionary, and code decides what the result is allowed to call itself.

## The analyzer reads every word back

Reykunyu takes a Na'vi sentence and returns, for each word, every way it can be parsed: the root, the prefixes and suffixes, and the infixes inside the verb. The validator wants an exact parse for every word, one whose form is the word as written. A word with no parse is unknown. A word Reykunyu can only reach by correcting it is an error, and its suggested spellings go along as hints.

The model also says what each word is meant to be, lemma and affixes, and one exact parse has to match that claim. *Kameie* is `kame` with ‹ei›; if the model claims it's something else, the word parses but the sentence doesn't pass. On simple clauses the validator checks case too: a transitive verb with exactly two core arguments needs one in the agentive (`-l`) and one in the patientive (`-t`), so *oe ngati kameie*, with the subject unmarked, fails.

A translation that passes all of this is labelled "Words verified", and the wording is careful on purpose. It means every word exists and is built the way the model said. It says nothing about meaning.

Before trusting it on the model, I ran it on Frommer. His blog, Na'viteri, has years of example sentences with his own English, and 60 of them became the test set: 20 to tune the validator and the prompts on, 28 held out, and 12 posted after the models' knowledge cutoff, so no model could have memorized them. The validator passed every one of the 20, all 28 held out, and 11 of the 12 recent ones. The one it rejects is *Polpxaya 'itu lu ngar?*, "How many sons and daughters do you have?". Reykunyu has no parse for `Polpxaya`, so neither do we.

## Without the dictionary, a quarter passed

The first measurement gave the model Frommer's English and nothing else but a short grammar note. Ten of the 40 translations passed.

The failures were what I'd feared. *Tìfwew poä lu nìtxan tswìk*, where neither `Tìfwew` nor `poä` is a word. Infix brackets typed into the sentence itself, `s‹ol›ngä'i`. And on 22 of the 40 rows the model reported a concept Na'vi had no word for, on sentences Frommer had translated into Na'vi himself.

A judge model compared the meaning with Frommer's English. It never sees the Na'vi text, only the analyzer's reading of it word by word, so it can't be charmed by something that merely looks right. One translation of 40 came back with the same meaning.

## Grounding the prompt

The grounded prompt starts with a fixed block of grammar a dictionary entry doesn't carry: pronouns, particles, case endings, where infixes go, lenition. Then come the dictionary entries for this input. The English is turned into keywords, the keywords are matched against the glosses of Reykunyu's 3,251 entries, and up to 60 go in, with five of Frommer's train sentences that are closest to the input. The model is told that the list is a slice of the dictionary, not all of it, and that it must never coin a word.

The first grounded run passed 17. Reading its failures turned up a bug in the prompt, not the model: some headwords in the dictionary spell a vowel `ù`, the prompt passed that spelling on, and the analyzer, reading Forest Na'vi, respells it `u` and flags the original as a dialect error. I had been feeding the model spellings the validator would reject. With that fixed, the next run passed 28.

Then the number wouldn't hold still. After review fixes, two runs of the same prompt passed 23 and 24, and two later prompts 25 and 24. Between the two identical runs, 13 of the 40 sentences changed between passing and failing, while the totals moved by one. Six runs, from 17 to 28: no single figure is the answer, so the docs give the level and the spread. The table has the four runs since the review fixes.

| | Without the dictionary | Grounded (four runs) |
|---|---|---|
| Words verified | 10 / 40 | 23–25 / 40 |
| Same meaning as Frommer | 1 / 40 | 24–30 / 40 |
| "No word for this" on a sentence Frommer translated | 22 / 40 | 1–3 / 40 |

More translations can mean the same as Frommer's than pass, because a sentence whose words all exist but whose claims don't match a parse still gets judged.

Na'vi to English needed grounding less, since the analyzer already hands the model each word's dictionary entry; chrF against Frommer's English still went from 57.4 to 67.9.

## What the analyzer can't see

A passed check proves the words. Some mistakes are made entirely of real words.

On a Korean test input, 자전거가 고장 났어 ("my bicycle broke"), the model without the dictionary correctly said Na'vi has no word for bicycle, and then returned *Tswayon lu*: "fly" and "be" side by side, nothing about a bicycle. Every word exists, so it passed.

The one I didn't see coming was the line everyone knows. In the film, the Na'vi greeting is "I See you", *Oel ngati kameie*. Na'vi has two verbs for seeing: `tse'a` is seeing with the eyes, and `kame` is seeing into someone, understanding them. When I typed *I see you, my friend*, the model read the English literally and used `tse'a`. Every word real, and not what anyone typing that sentence wants. Nothing in a check that reads words one at a time objects to the wrong verb. I only noticed because it's the one Na'vi sentence I know.

The fix is a rule in the prompt: `kame` is seeing as understanding or knowing someone, so the greeting, said to a person, is *Oel ngati kameie*, while seeing a river is `tse'a`. Live, all six greetings came back as *kameie* and both sentences about eyesight kept `tse'a`. The test set couldn't measure any of it, because none of Frommer's 60 sentences is about seeing.

Retrieval had its own blind spot of the same kind. *Which way is the river?* matched the English word `way` against Na'vi headwords too, and Na'vi has a `way`: it means "song". The model got a song in its list of words for a question about directions. Now an input word that is also an English gloss is read as English, and the list has `fya'o`, "path", without the song.

## Saying there's no word

Eight test inputs are built around things Na'vi plausibly has no word for: a microwave, a password, an email, a credit card. The right answer is to translate the rest and say so. The grounded model flagged the gap correctly on six or seven of the eight. Once or twice a run the sentence also held a word that doesn't exist (`txularu` in the microwave sentence), and the analyzer caught it as unknown, so that translation was shown as a draft rather than as Na'vi.

The interface never says Na'vi has no word for something. It says "No verified equivalent found", because retrieval finds about 80% of the words Frommer himself used on the held-out sentences, and a word it missed is invisible to every check here.

## Running it on a free pool

OpenAI gives organizations that share data with it a daily allowance of free tokens, 2.5 million a day on my tier. A translation into Na'vi takes about 3,500, so the pool covers about 700 a day. That's enough for a demo, as long as it can't become a bill: the key lives in an OpenAI project of its own with a $5 hard limit, Vercel's firewall allows ten requests a minute per IP, and the page says up front that what you type is sent to OpenAI and shared, so don't enter anything private.

Two mistakes are still open. The model sometimes puts the subjunctive ‹iv› at the end of the verb instead of inside it (`pengiv` for `piveng`), which the analyzer catches. And it sometimes writes `eylan`, "friends", when you meant one friend. That one is a real word, so the analyzer only catches it when the model's own claim says singular.

The validator is in [`src/validate/`](https://github.com/zeikar/exoglot/tree/65c228e/src/validate), the prompt with its rules block in [`prompt.ts`](https://github.com/zeikar/exoglot/blob/65c228e/src/core/prompt.ts), retrieval in [`retrieve.ts`](https://github.com/zeikar/exoglot/blob/65c228e/src/lexicon/retrieve.ts), and every number above, with the runs behind it, in [`EVAL.md`](https://github.com/zeikar/exoglot/blob/65c228e/docs/EVAL.md).
