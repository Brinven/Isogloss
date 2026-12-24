# Isogloss

**[Play it in your browser](https://brinven.github.io/Isogloss/)**, with the sound on.

Or download **`isogloss.html`** and open that. It is one file: no server, no install, no internet.

![An island divided into regions by the word each village uses for the moon, beside a lullaby translated word by word](docs/day.png)

An island is settled by people in a boat. They sing their children a lullaby. Over the next three thousand
years the island fills with villages, and in every one of them the language wears down, shifts, borrows and
forgets. The song is handed on the whole time. When a line stops making sense, some child hears a new one in it.

By the year 3000, in one village, *“Sleep, small bird, sleep. The moon walks on the sea”* has become
*“Sleep, good bird, sleep. The month ⟨she'⟩ on the goat.”* You can follow every word of it back, step by step,
and hear it at each step.

An **isogloss** is the line on a map between people who say a thing one way and people who say it another.

![The same island at night, one village glowing while its lullaby is sung](docs/night.png)

## Things to try

- Press **Hear it** under each version of the lullaby on the first page. Night falls while it is sung.
- Open a village and choose **Sing it down the years**: each line comes from a different age.
- Press any word in a song for its whole life story, then **Hear it change**.
- Pick a word at the top and see what every village calls it. Colours mark words with a common ancestor.
- Switch to **Speech**, then press a village, to see how much of its talk each neighbour would catch.
- In **The years**, press a sound change to see how far it spread. The red line is an isogloss.
- Drag the year, or press play. Space plays, the arrow keys step, Escape backs out.
- **New island** grows another one. Its name is its seed: [`#grey-heron`](https://brinven.github.io/Isogloss/#grey-heron) is always the same place,
  so you can send someone a link to an island.

## What is real and what is not

The island, its peoples and every word are invented. How they change is not. Each of the 106 sound
changes, and nearly every change of meaning, is a kind that has happened to real languages, and the page says
where. Sound changes are regular: when one arrives in a village it applies to every word that fits, and it
spreads from neighbour to neighbour, slowed by mountains and helped by the sea.

Measured over 24 islands, villages keep about 88% of a list of basic words per thousand years. The classic
estimate for real languages is 86%. In the lullabies, 64% of the words still mean what they did, 12% have been
misheard as other words, 4% have drifted, and 20% mean nothing to the people singing them.

What is simplified: there is no grammar beyond word order, villages do not grow or shrink, and one winter does
the work of all history's disasters.

## The voice

Nothing is recorded. The voice is a formant synthesizer in `src/voice.js`, a buzz and a hiss shaped the way a
throat and mouth shape them. To check it says what it should, `tools/ear` plays it to a speech recognizer trained
on people and scores what comes back. Vowels and singing come through well. A k before u is often heard as p.

## Working on it

Plain JavaScript, no dependencies. Needs Node 22.

| Command | What it does |
|---|---|
| `node build.mjs` | Folds `src/` into `isogloss.html` |
| `node --test` | Unit tests |
| `node tools/monkey.mjs` | Presses everything on four islands in a hidden Chrome and reports broken text or errors |
| `node tools/survey.mjs 24` | Grows 24 islands and prints their statistics |
| `node tools/ear/hear.mjs` | The listening test (needs a 1.3 GB model, see `CLAUDE.md`) |

There are no `start.bat` or `stop.bat` files because there is nothing to start or stop.

## Where it came from

Claude, Anthropic's AI model, was given an empty folder for Christmas in 2026 and told to build anything at all.
This is what it built.

## Licence and fonts

The code is under the MIT licence, in `LICENSE`.

Isogloss Serif is a renamed subset of Gentium. Isogloss Sans is a subset of Alegreya Sans. Both are under the SIL
Open Font License; the licences are in `assets/`.
