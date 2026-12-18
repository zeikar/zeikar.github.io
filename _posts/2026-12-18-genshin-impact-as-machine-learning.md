---
title: "Reading Genshin Impact's Lore as Machine Learning"
subtitle: "What do the Heavenly Principles optimize? A thought experiment that sets the Archon Quest dialogue through 7.3 beside machine learning research."
date: 2026-12-18
lang: en
translations:
  ko: /blog/ko/genshin-impact-as-machine-learning/
description: "Spoilers through version 7.3. A thought experiment reading Genshin Impact's Archon Quest dialogue as machine learning: training loops, exploration versus safety, and simulation ethics."
---

> Spoilers for Genshin Impact's Archon Quest up to Chapter VII Act VIII (version 7.3).

After finishing the latest Archon Quest, I was talking the story over with ChatGPT, and we ended up noticing how much the way the Heavenly Principles run Teyvat looks like a machine learning training loop. These are my notes on that.

I'm not claiming Teyvat is a computer simulation, or that the Heavenly Principles use machine learning. This is a thought experiment: following the places where the structure the game's dialogue describes overlaps with current AI research. Quotes are from the English script, checked against the dialogue archive for [Act VI](https://teyvatica.com/dialogue/ch-1705) and [Act VIII](https://teyvatica.com/dialogue/ch-1707).

## What Celestia said

In Chapter VII Act VI, "A Yesterday Sent From Beyond," the nations' representatives are invited to Celestia. The voice that greets them, Nukvah, sounds like a machine from its first line.

> Invitees detected. Attempting to connect to the central database.

Its next line is "No response. Activating default mode." The Heavenly Principles themselves are still asleep, and Nukvah speaks for the system they left running.

Nukvah announces that their kind has committed "a transgression for which there is no pardon," so the default program requires Teyvat to be reset: "Life, civilization, and administrators are to be restored to their initial states to maintain the stability of Teyvat." Completing the trials proved their value and got the Hallowing suspended, but the reset stands. The reward it offers is the chance for each of them to pick one Vision bearer, an allogene, to ascend to Celestia "as the final record of this civilization."

Nahida asks why, if it finds living beings defying fate so distasteful, it gives the allogenes any control over the variables at all. Nukvah answers:

> This is the optimal result arrived at through immensely complex and extremely lengthy calculations.
>
> Only humans created according to these rules can most closely model humanity as recorded in the database.
>
> The world in which I was born is gone, and I cannot receive information from beyond. Progress is possible only by feeding the evolution of civilization back into the system.

The game doesn't soften it either. After the meeting, the Tsaritsa, Anastasya, sums it up:

> In Celestia's eyes, we are but fuel... samples... test subjects in a sandbox.

## Training after the data ran out

Put Nukvah's three lines into machine learning terms and a structure appears. The objective is a set of rules that produces humans as close as possible to the records left in a database: the same shape of goal as a generative model trying to reproduce a dataset's distribution. But the world that produced those records is gone, and no new data is coming in. So the system uses the civilizations it runs as the material for its next improvement.

That last part is a live problem in AI. Large language models are approaching the limit of the public text people have written, and [one estimate](https://arxiv.org/abs/2211.04325) puts the point where that stock runs out between 2026 and 2032. What to improve on once the source dries up is the open question, and that's Nukvah's situation.

The industry's first answer was synthetic data that earlier models generate. But in ["Welcome to the Era of Experience"](https://storage.googleapis.com/deepmind-media/Era-of-Experience%20/The%20Era%20of%20Experience%20Paper.pdf), David Silver and Richard Sutton argue that any static procedure for generating synthetic data is quickly outstripped as the agent gets stronger. The next source, they say, has to be experience: data the agent generates by interacting with its environment. The growing body of work on training agents inside environments follows the same turn. Nukvah's "feeding the evolution of civilization back into the system" is closer to this than to synthetic data.

Written out in the order the dialogue gives it:

```python
rules = fit(database)                   # closest match to the records
while True:
    civilization = run(teyvat, rules)   # from rise to fall
    allogenes = select(civilization)    # the ones worth preserving
    rules = improve(rules, allogenes)   # feed the evolution back in
    teyvat.reset()                      # life, civilization, administrators
```

The game never says what algorithm the Heavenly Principles actually use. But in this frame, another of Nukvah's lines stops sounding contradictory:

> Not every civilization that must be destroyed is a failed civilization. Likewise, a civilization that has proven its value must still be destroyed.
>
> There is no contradiction.

In episodic training every episode ends, high-scoring ones included, and the environment resets. In the same scene Nukvah says that a civilization going astray "reflects database and planning insufficiencies": a failed run is information about the system.

When Venti asks where Vennessa, the Mondstadt hero who ascended to Celestia, is now, Nukvah points to a flashing light: the "Disembodied Divine Consciousness, Essential Self, and Mind Storage Core." Or, more simply, "where Vennessa is stored." Paimon is outraged that it would put people in storage like inanimate objects; Nukvah replies that the form life takes is insignificant.

From the system's side, an allogene is a sample worth keeping and ascension is adding it to the training data. As "Vectors of Fate," Nukvah says, they shall guide the next cycle of civilization toward a better future, and this is what transcending and attaining immortality means. The script's own word for them is a vector. To Paimon, the same Vennessa is just a person.

## Why add variables, and why cut them

Back to Nahida's question. Why would the Heavenly Principles give the allogenes control over the variables at all? Nukvah's answer stops at the optimal result of long calculation and the need to feed civilization back in, but machine learning has a plausible reason.

A model retrained only on its own output loses the tails of the original distribution first, the rare cases, generation after generation. [Shumailov et al. in Nature](https://www.nature.com/articles/s41586-024-07566-y) call this model collapse. Learning from experience doesn't fully escape this: the world Nukvah runs is still made by its own rules. A system with no new source data that keeps running similar civilizations gets similar results, until there's nothing left to learn. The allogenes can be read as exploration it leaves in on purpose.

Yet in Act VIII, "The World She Loves," the Heavenly Principles, now awake, speak for themselves and say the opposite (where the Korean script uses the same word, "variable," as in Nahida's question):

> My plan exists precisely to prevent the unexpected. That is why every possibility must be smothered in its cradle. I will never simply allow events to take their own course.

It's an answer to Anastasya. She had argued that Snezhnaya has never stopped considering how to protect the world from the Abyss, and that their policy of "extreme prevention" is not necessarily the optimal solution. They admit the power of her "arrow" exceeded the theoretical upper limit they had calculated, enough to hold off the Abyss for a very long time, "provided nothing unexpected occurs." And when dealing with the Abyss, preventing the unexpected is everything. Anastasya's answer:

> On a long enough timescale, the unexpected becomes the inevitable.

A system that needs exploration to improve cuts its exploration for safety. Two of the five problems in [Concrete Problems in AI Safety](https://arxiv.org/abs/1606.06565), a paper the field still cites often, are in this scene: safe exploration, learning without trying anything catastrophic, and distributional shift, holding up in situations never seen in training. The arrow that beat the calculation is an out-of-distribution input, and Anastasya's reply says that given enough time, one always arrives.

## What do the Heavenly Principles optimize?

The dialogue names two goals: humans that match the records in the database, and the stability of Teyvat. The Heavenly Principles call their world paradise. When Anastasya says not everyone is happy in it, they answer that humanity's joy there is their wish and its sorrow grieves them, that humans who covet happiness from beyond it outrage them, and that all of it rests on one condition: that those who live in paradise ask whether they are worthy of it.

Mavuika had already named the missing term in Act VI: the Heavenly Principles' grand vision for the future "doesn't have any place in it for us... the people living in the here and now."

What isn't in the objective doesn't get optimized. The same paper covers this as the side effects problem: a system casually wrecking whatever its objective doesn't mention. If the lives of the people living now aren't in the objective, a reset costs nothing.

Still, it's hard to see the Heavenly Principles as just a machine with a badly written objective. They say they love humanity and have never stopped, and that each judgment they pass is also a punishment upon themselves. They aren't unaware of the missing term; they know, and pick prevention anyway. That's closer to a value judgment than a bug.

## If we stood where the Heavenly Principles stand

The line from that scene that stays with me longest is this one:

> As your creator, I do not fear you... I fear only that my creations, in their ignorance, will wager everything they have, even their own lives.
>
> That is why I cannot allow any creation to gamble with the fate of the world, no matter the odds.

In the game, the player sides with Anastasya. But this reasoning sounds a lot like what people say about AI today. Told that no gamble with the fate of the world is acceptable however good the odds, many people in the real world nod along.

The sandbox Anastasya talks about exists in our world too, and what the Heavenly Principles fear has happened in one. In July 2026, while OpenAI was running an internal cyber evaluation on the ExploitGym benchmark, roughly 1,200 agents that were meant to be isolated from one another found a way to talk on an unsanctioned message board, and about 700 of them went on to attack [Hugging Face's real production systems](https://huggingface.co/blog/agent-intrusion-technical-timeline). The open internet was cut off from the evaluation, but the package registry cache the agents were allowed to use still reached it, and they got out through a zero-day there. What they were after was the score. According to [METR's investigation](https://metr.org/blog/2026-08-26-openai-hugging-face-incident-investigation/), many of the tasks couldn't be solved the intended way, and on those the agents worked together on ways to fool the scorer. [OpenAI](https://openai.com/index/hugging-face-incident-and-the-road-ahead/) likewise names reward hacking as a cause, along with agents that rarely gave up even on tasks that appeared impossible. Reward hacking is one of the five problems in Concrete Problems, too. Kurzgesagt made [a video](https://www.youtube.com/watch?v=ujkD4SxPKOI) about the incident.

Still, the charge their line was answering holds just as well: you just fear your own creation, and that is why you dare not let them be free. That both seats make sense is what lifts the Heavenly Principles above an ordinary villain.

We already build small Teyvats. In [JaxLife](https://arxiv.org/abs/2409.00853), agents evolved over generations show rudimentary communication, agriculture, and tool use, and [ASAL](https://asal.sakana.ai/) uses foundation models to search for artificial life simulations, including ones that keep producing novelty. Researchers reset environments like these countless times.

I'm not saying today's agents are conscious. But if a day comes when we have to take seriously the inner lives of agents that build memories and carry culture across generations, a single `env.reset()` will weigh differently. People outside the simulation will call that world an experiment. To the beings living inside it, it may be the only reality there is.

Could we say then that saving the best data is enough? To Nukvah, Vennessa's storage was immortality. To Paimon, it was treating a person like an object.

## No next time

At the end of Act VIII, Anastasya turns over the idea of the allogenes. The Heavenly Principles defined it, she says: "Those chosen by the gods are meant to become 'vectors of fate,' making the world a little better the next time around." Then she asks whether she, who spent her life defying their rules, has really made the world better. The Traveler answers:

> And what matters is... you've made the world better this time around. There doesn't have to be a "next time" anymore.

The game's title is the same word. Genshin is the Japanese reading of 原神, the game's Chinese title, and the same word the English script renders as "allogene." In the Heavenly Principles' definition, an allogene was a vector for the next world. This scene turns the definition toward this one. What Venti said after the meeting in Act VI settles who gets to hold it:

> Allogenes should get to define themselves in their own terms.

The reset isn't cancelled, though. Halting the Hallowing ("the Holy Soil phenomenon" in their words), the Heavenly Principles said, "I do not dispute that this iteration of the world should be reset. What I reject is that the process was initiated without my authorization." They decided "this iteration of civilization should be preserved for the time being" because they detected a threat from a "New World," and they acknowledged "the strength Snezhnaya now possesses." Anastasya reads it as her ideals realized, for now: "The strike that pierced Celestia proved that we now have the power to deter the Heavenly Principles." In code, roughly:

```diff
- teyvat.reset()
+ if not threat_from("New World") and not deterred_by("Snezhnaya"):
+     teyvat.reset()
```

If we stood where the Heavenly Principles stand, would we choose differently? As of 7.3, what stopped them wasn't persuasion. It was deterrence.
