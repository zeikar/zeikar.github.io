---
title: "Na'vi Text-to-Speech: Adding a New Language to eSpeak NG"
subtitle: "I couldn't find a text-to-speech voice for Avatar's alien language, so I made one. Claude did the building, but Claude can't hear, so choosing the voice was left to my ears."
date: 2026-12-18
unit: exoglot
lang: en
translations:
  ko: /blog/ko/navi-text-to-speech-espeak-ng/
description: "How I built text-to-speech for Na'vi, the Avatar language: adding a new language and phonemes to eSpeak NG, audio samples next to a neural TTS, and WebAssembly."
---

[Exoglot](/projects/exoglot/) translates into Na'vi, the language of Avatar. Reading the result wasn't enough; I wanted to hear it. I couldn't find a text-to-speech engine that reads Na'vi sentences, so I added a Na'vi voice to eSpeak NG. This is how it sounds now.

<figure class="audio-clips">
  <div><span><i lang="art-x-navi">Oel ngati kameie</i>, &ldquo;I See you&rdquo;</span><audio controls preload="metadata" src="/assets/audio/navi-tts/oel-ngati-kameie.mp3" aria-label="Oel ngati kameie"></audio></div>
  <div><span><i lang="art-x-navi">Fìtrr lu txon</i>, &ldquo;it's night today&rdquo;</span><audio controls preload="metadata" src="/assets/audio/navi-tts/fitrr-lu-txon.mp3" aria-label="Fìtrr lu txon"></audio></div>
</figure>

It's a robot, but it attempts even the sounds English doesn't have, and those were the hard part.

## The sounds that make Na'vi hard

Na'vi's `px tx kx` are ejectives: the throat closes and the air trapped above it is pushed out in a pop, with no breath behind it. Georgian and some varieties of Quechua have them; English doesn't have them as separate sounds. `rr` and `ll` take the place of a vowel, so the second half of *fìtrr* ("today") is a `t` and a rolled r. The apostrophe is a letter too, a catch in the throat: `'eylan` is "friend", `eylan` is "friends".

Some commercial services accept phonetic symbols (IPA), but only the phonemes they have already defined. I found no language with ejectives in Azure's or Google's phoneme tables, and Azure's docs say an unrecognized phone gets a 400 error. That's from reading the docs; I didn't run them.

[Reykunyu](https://reykunyu.lu), the Na'vi dictionary, has human recordings for about 2,500 words. They are single words, so they can't read an inflected form or a sentence, and using them would need the speakers' permission.

## From Na'vi spelling to IPA

Na'vi spelling matches its sounds almost one to one, so turning it into IPA takes rules, not a language model. `tx` becomes /tʼ/, `ng` becomes /ŋ/, and the word is divided into syllables. Of the dictionary's 3,048 single-word pronunciations, the rule alone divides 2,948 the same way. Dictionary forms keep the dictionary's own syllables, so the rule matters mainly for inflected ones.

Stress can't be worked out from the spelling, so it comes from the root's entry in the dictionary. Some words aren't said as they're spelled: `oe` ("I") is said `we` once it has an ending, which makes the first word of *Oel ngati kameie* sound like "wel", not "o-el".

## Toucan all but ignored the ejectives

I tried two engines that take IPA directly. IMS-Toucan is an open-source neural TTS that claims over 7,000 languages. eSpeak NG is an old-school synthesizer where every phoneme is defined by hand. Both got the same 12 words and sentences.

Claude ran the comparison, and Claude can't hear. It could only measure waveforms and spectrograms to see whether `tx` came out any different from `t`. Here is *kaltxì* ("hello"), next to *kaltì*, which isn't a word, just the same one with a plain `t`.

<figure class="audio-clips">
  <div><span>Toucan, <i lang="art-x-navi">kaltì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/toucan-kalti.mp3" aria-label="Toucan, kaltì"></audio></div>
  <div><span>Toucan, <i lang="art-x-navi">kaltxì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/toucan-kaltxi.mp3" aria-label="Toucan, kaltxì"></audio></div>
  <div><span>eSpeak NG, <i lang="art-x-navi">kaltì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/espeak-kalti.mp3" aria-label="eSpeak NG, kaltì"></audio></div>
  <div><span>eSpeak NG, <i lang="art-x-navi">kaltxì</i></span><audio controls preload="metadata" src="/assets/audio/navi-tts/espeak-kaltxi.mp3" aria-label="eSpeak NG, kaltxì"></audio></div>
</figure>

Toucan's two files are almost the same waveform, even set to Quechua, a language that has ejectives. The ejective mark did reach the model's input; it barely changed the sound. eSpeak goes quiet for about 60 milliseconds between the pop of `tx` and the vowel, which is what an ejective does.

Writing `tx` as a `t` plus the apostrophe's sound got Toucan to fake it. I listened and still picked eSpeak. The voice is awkward and mechanical, but its ejectives were clearer. It also runs in a browser, while Toucan needs a server for a model of several hundred megabytes.

## Adding Na'vi to eSpeak NG

eSpeak NG ships with Klingon, Sindarin and Quenya, but no Na'vi. Someone tried in 2023 and [asked](https://github.com/orgs/espeak-ng/discussions/1804) how to stop eSpeak from treating the apostrophe in `'eylan` as punctuation and dropping it. I send it phonemes instead of spelling, so the problem never comes up.

A new language doesn't take many files. In the eSpeak NG source, a file of phoneme definitions (`ph_navi`) goes into `phsource`, and two lines at the end of `phsource/phonemes` register it. `base1` is eSpeak's basic phoneme table, and any sound I don't define comes from there.

```
phonemetable navi base1
include ph_navi
```

Then a voice file, in `espeak-ng-data/lang/art/navi`:

```
name navi
language art-x-navi
phonemes navi
dictionary navi
```

Normally you would also write spelling rules and a dictionary, but since I send phonemes, empty files are enough. Compiled like this from the source folder, it speaks Na'vi. The part in `[[ ]]` on the last line is *kaltxì* written in phonemes.

```
export ESPEAK_DATA_PATH=$PWD
touch dictsource/navi_rules dictsource/navi_list
espeak-ng --compile-intonations
espeak-ng --compile-phonemes
(cd dictsource && espeak-ng --compile=navi)
espeak-ng -v navi "[[kalt\`'I]]"
```

Most of the work is in `ph_navi`, 120 lines of phoneme definitions. The ejectives use ejective recordings that already ship with eSpeak. This is `kx`:

```
phoneme k`
  vls vel stp
  lengthmod 2
  ipa kʼ
  Vowelin f1=0 f2=1700 -250 250 f3=-200 80 gpaus f4
  Vowelout f1=0 f2=2300 300 400 f3=-200 80 rms=20
  WAV(ustop/k_ejc, 80)
endphoneme
```

`WAV` is the recording, and `Vowelin` and `Vowelout` shape how it joins the vowels around it.

There was nothing ready-made for `rr`. eSpeak has an r that can stand in for a vowel, but it isn't rolled. So mine is a short r-vowel with three rolled r's chained after it, which is what you hear in *Fìtrr lu txon* above.

## The stress on the wrong syllable

Na'vi verbs take infixes, which go inside the word. Put the past ‹am› into `taron` ("hunt") and you get `tamaron`. The stress is on the root's first vowel, so it should be ta.ˈma.ɾon (ˈ marks the stressed syllable), and it came out ˈta.ma.ɾon. The code found the stress by lining the inflected form up with the root letter by letter, and it took the infix's `a` for the root's.

I would never have caught that by ear. Another AI agent, reviewing the code, did. The dictionary marks where each verb takes its infixes, so the code now puts them there first and then looks for the stress. I checked that the stress stays on the root's vowel in 4,150 combinations of verbs with ten infixes, and none were wrong.

## Running eSpeak NG in the browser

eSpeak NG is written in C, so it compiles to WebAssembly. With every other language's phonemes stripped out, it's about 300 kB compressed. A sentence takes a few milliseconds to synthesize, and since the sound is made in the browser, there is no server to pay for. On seven test clips the output matched the native program's sample for sample.

The license needed some care. eSpeak NG is GPL and Exoglot is MIT, so the files with eSpeak in them live in folders of their own under the GPL, and the page talks to them only through web worker messages.

## The Na'vi haven't heard it yet

There's no line to Pandora yet, so the Na'vi have not weighed in. Even with one, it's more than four light-years away, and a reply would take nearly nine years. No Na'vi speaker on Earth has checked the pronunciation either, which is why the page calls it an approximate synthetic voice. The intonation is still eSpeak's default.

To hear it yourself, translate a sentence on [Exoglot](https://zeikar.dev/exoglot/) and press Listen. The phonemes are in [`ph_navi`](https://github.com/zeikar/exoglot/blob/52cdf3b/speech/ph_navi), the build in [`build.sh`](https://github.com/zeikar/exoglot/blob/52cdf3b/speech/build.sh), and the IPA rules in [`ipa.ts`](https://github.com/zeikar/exoglot/blob/52cdf3b/src/phonetics/ipa.ts).
