# Isogloss

A Christmas present project: Claude had a free hand to build anything. See `README.md` for what it is.

## Stack (locked)
Vanilla JS ES modules, zero dependencies, one self-contained `isogloss.html` built by `build.mjs`. No server, no port,
no launchers. Never edit `isogloss.html` by hand: change `src/` and run `node build.mjs`.

## Live page
GitHub Pages serves `main` at https://brinven.github.io/Isogloss/, so a push to `main` goes live. `index.html` only
forwards to `isogloss.html` and keeps the island name after the `#`. Build before pushing.

## Layout
- `src/rng.js` seeded random streams. `src/phon.js` sounds, spelling, distance. `src/rules.js` sound changes.
- `src/concepts.js` meanings, shifts of meaning, the three peoples and their songs. `src/island.js` terrain.
- `src/sim.js` the history. `simulate(seed)` is a generator, one step per generation (120 of 25 years).
- `src/voice.js` speech and singing. `src/ui/` the page. `src/ui/chronicle.js` is pure text and is tested in Node.

## Rules
- **Same seed, same island, always.** Any change to the order of random draws changes every island. Do it knowingly.
- Words are immutable linked nodes (`prev`), so every word can be followed back to an origin. Never edit one in place.
- `build.mjs` joins modules into one scope, so top-level names must be unique across `src/`. It stops on a clash.
- Every `real` note in `rules.js` and `concepts.js` is a factual claim shown to the reader. Check it before adding one.
- Words are arrays of sounds such as `'ˈãː'`. Cached fields (`key`, `nums`) hang off the array: copy before changing.
- Do not put a CSS transition on a scrolling panel's background. Chrome keeps showing the old pixels. Fade the
  colour variables on `:root` instead, as `style.css` does.

## Checks before calling a change done
`node build.mjs`, `node --test`, `node tools/monkey.mjs`. After touching the sim, `node tools/survey.mjs 24`
(retention near 0.88, elder tongue silent on some islands but not most). After touching the voice, the listening test.

## The listening test
Lives in `M:/cache/isogloss-ear` (1.3 GB, safe to delete): `model.onnx` and `vocab.json` from
`onnx-community/wav2vec2-lv-60-espeak-cv-ft-ONNX`, and a Python 3.12 `venv` built from
`tools/ear/requirements.lock.txt`. Last score 0.224 (0 is perfect), sung line 0.109.

## Fonts
`tools/fonts.py SOURCE_DIR assets` cuts the fonts down (run it with the ear's venv, which has fonttools). It needs the
official Gentium Plus and Alegreya Sans TTFs in SOURCE_DIR. If a new letter shows up in the page, add it there first.
