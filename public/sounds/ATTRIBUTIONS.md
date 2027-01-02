# Audio Sample Attributions

All sample files shipped in `public/sounds/` must be commercially redistributable (since the app serves them to end users' browsers). This file is the license record. When adding new audio, append an entry here in the same change.

---

## Instruments

### Piano — `public/sounds/piano/` (85 files, ~16 MB)

- **Instrument source:** [Versilian Studios Community Orchestra 2 (VSCO 2)](https://vis.versilstudios.com/vsco-community.html)
- **Intermediate distribution:** [tonejs-instruments](https://github.com/nbrosowsky/tonejs-instruments) by Nicolas Brosowsky — collates and edits VSCO 2 samples for `Tone.Sampler` use (trimmed silence, normalized, pitch-corrected)
- **License:** CC0 (VSCO 2 Community Edition)
- **Retrieval date:** 2026-04-23
- **Retrieval method:** `curl` against `raw.githubusercontent.com` — per-note `.mp3` files
- **Files:** A0–C8 chromatic (A, A#/As, B, C, C#/Cs, D, D#/Ds, E, F, F#/Fs, G, G#/Gs)
- **Commercial use:** ✅ allowed
- **Redistribution:** ✅ allowed
- **Attribution required:** optional (CC0) — we credit anyway as good practice

### Violin — `public/sounds/violin/` (15 files, ~4.7 MB)

- **Instrument source:** VSCO 2 Community
- **Intermediate distribution:** tonejs-instruments
- **License:** CC0
- **Retrieval date:** 2026-04-23
- **Notes:** Sparser than piano — mostly root + 5th every octave. `Tone.Sampler` interpolates missing notes.

### Flute — `public/sounds/flute/` (10 files, ~1.8 MB)

- **Instrument source:** VSCO 2 Community
- **Intermediate distribution:** tonejs-instruments
- **License:** CC0
- **Retrieval date:** 2026-04-23

### Harp — `public/sounds/harp/` (23 files, ~4.7 MB)

- **Instrument source:** VSCO 2 Community
- **Intermediate distribution:** tonejs-instruments
- **License:** CC0
- **Retrieval date:** 2026-04-23

---

## Drums / Percussion — `public/sounds/drums/`

### `Djembe.ogg` (165 KB)

- **Source:** [Wikimedia Commons — File:Djembe.ogg](https://commons.wikimedia.org/wiki/File:Djembe.ogg)
- **Author:** Freddythehat (English Wikipedia)
- **License:** Public Domain
- **Retrieval date:** 2026-04-23

### `SingingBowl1.ogg` (108 KB)

- **Source:** [Wikimedia Commons — File:SingingBowl1.ogg](https://commons.wikimedia.org/wiki/File:SingingBowl1.ogg)
- **Author:** BambooBeast
- **License:** Public Domain
- **Retrieval date:** 2026-04-23

### `Tambourine.ogg` (712 KB)

- **Source:** [Wikimedia Commons — File:Tambourine.ogg](https://commons.wikimedia.org/wiki/File:Tambourine.ogg)
- **Author:** Freddythehat (English Wikipedia)
- **License:** Public Domain
- **Retrieval date:** 2026-04-23

### `Schamanische_Reise.ogg` (20 MB — long ambient shamanic journey, ~60 min)

- **Source:** [Wikimedia Commons — File:Schamanische Reise.ogg](https://commons.wikimedia.org/wiki/File:Schamanische_Reise.ogg)
- **Author:** Schamanenstube.com
- **License:** Public Domain
- **Retrieval date:** 2026-04-23
- **Note:** Large file. If mobile bundle size becomes a concern, consider moving to Supabase Storage and lazy-loading this layer.

---

## Space game — `public/sounds/space/` (59 files, ~1.2 MB)

Our own mixes for the space game: recorded layers from the two CC0 sets below, layered with sounds
we modelled in code (struck cable, electric arcs, bells), then saved as mono 80 kbps MP3.

- **Kenney**: [Sci-Fi Sounds](https://kenney.nl/assets/sci-fi-sounds) and
  [Impact Sounds](https://kenney.nl/assets/impact-sounds), by Kenney (kenney.nl)
  - **License:** CC0 1.0
  - **Retrieved from:** npm package `game-sound-effects` 0.2.5 (its README states Kenney, CC0)
- **SFX Kit by Wyzowl**: [github.com/wyzowl/sfx-kit](https://github.com/wyzowl/sfx-kit) (impacts,
  booms, cinematic hits)
  - **License:** CC0 1.0
  - **Retrieved from:** npm package `@fastmotion/sfx` 0.7.0 (`LICENSE-SOUNDS`)
- **The canyon's mine** (`drip`, `creak`, `chain`, `pick`, `siren`, `blast`; 2026-12-28): the two sets
  above, Kenney's [RPG Audio](https://kenney.nl/assets/rpg-audio) (creaks), and chain, clang, hammer
  and siren recordings from [OpenGameArt](https://opengameart.org) authors
  - **License:** CC0 1.0 (as the package's README states)
  - **Retrieved from:** npm package `game-sound-effects` 0.2.6
- **The start of a race** (`crowd`, `boots`, `start`, `start-canyon`, `start-short`; 2026-12-29): made by our own
  scripts. The crowd, boots, drums and air horns are made from scratch; the strings and horns are the CC0 orchestra in this folder.
  `start-canyon` is the Epic Theme, short and whole cut together: its brass and strings also play MuseScore General (MIT License, S. Christian Collins).
- **After a race** (`five`, `applause`; 2026-12-30): clapping tin hands, made from scratch by our own script.
- **Retrieval date:** 2026-12-24
- **Attribution required:** no (CC0); credited as good practice

---

## `trail/`

`town-rebels.mp3` (2026-12-26) was made for this app in code: a plucked string worked out by the
project's own script, with made wind. No outside recording is in it.

## The story's opening — `public/sounds/story/` (5 of 6 files, ~3 MB)

Our own music for the walk after the crash (`docs/specs/drive-story.md`), composed and mixed with a
script on 2026-12-26 from the recorded CC0 orchestra already in this folder and sounds made from
scratch: `1-waking.mp3`, `2-walk-loop.mp3`, `3-wide-view.mp3`, `4-scorpions-loop.mp3`,
`5-first-lights.mp3`. Nothing in it comes from elsewhere.

## The lost saxophonist — `story/radio.mp3`, `tower/dish.mp3`

Our own tune, played by a script on 2026-12-29 from the recorded saxophone in `saxophone/` and, for the low
string in the second one, the cello in this folder. The radio's noise is made from scratch.

### Saxophone — `public/sounds/saxophone/`

- **Distribution:** npm package `tonejs-instrument-saxophone-mp3` (tonejs-instruments by Nicolas Brosowsky)
- **License:** [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/), as its README states
- **Attribution required:** yes. Changes: cut, bent, joined and mixed.

---

## Jazz cellar band (`bars/cellar-band.mp3`)

Written for the game and played with recorded notes from **tonejs-instruments** by Nicholaus P. Brosowsky (saxophone, acoustic guitar, electric guitar, contrabass, piano). The brushes and the bass drum are made in code.

- Source: https://github.com/nbrosowsky/tonejs-instruments (npm `tonejs-instrument-*-mp3`, retrieved 2026-12-29)
- License of the samples: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Changes: tuned, bent, layered and mixed into one tune of 86.4 seconds

## Jukebox of the bikers' bar (`bars/juke-1.mp3`, `juke-2.mp3`, `juke-3.mp3`)

Three tunes written for the game and played with recorded notes from **tonejs-instruments** by Nicholaus P. Brosowsky (electric guitar, electric bass, piano, saxophone). Drums, spring echo and the crackle of the old record are made in code.

- Source: https://github.com/nbrosowsky/tonejs-instruments (npm `tonejs-instrument-*-mp3`, retrieved 2026-12-29)
- License of the samples: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Changes: tuned, bent, distorted, layered and mixed into tunes of 71, 76 and 35 seconds

---

## The communists' hymn (`insides/hymn.mp3`)

Our own melody and words, sung and played by the project's script on 2026-12-29.

- **Choir:** voices made from festvox-ru, Copyright (c) 2005 Nickolay V. Shmyrev. All rights reserved. Modified. BSD-like licence, whole notice in `insides/hymn-voices-licence.txt`; it must stay with the file.
- **Instruments:** MuseScore General SoundFont, Copyright (c) 2018-2021 S. Christian Collins; based on Fluid (R3) GM, Copyright (c) 2000-2002, 2008 Frank Wen, and Fluid (R3) Mono GM, Copyright (c) 2014-2017 Michael Cowgill. MIT License, whole notice in `insides/hymn-instruments-licence.txt`. Marching drums CC0.
- **Commercial use and redistribution:** allowed, with the notices.

The signals of the launch station are made in the browser (`lib/art/station-signals.ts`), from no recording.

---

## Kitchen waltz of the mafia restaurant (`bars/kitchen-waltz.mp3`)

A tune of our own, written for the game and played with recorded notes from **tonejs-instruments** by Nicholaus P. Brosowsky (acoustic guitar, harmonium, contrabass). The mandolin is the guitar in quick double strokes, the accordion the harmonium. The hiss, the room and the old radio are made in code.

- Source: https://github.com/nbrosowsky/tonejs-instruments (npm `tonejs-instrument-*-mp3`, retrieved 2026-12-29)
- License of the samples: [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)
- Changes: tuned, layered, filtered and mixed into one tune of 94.4 seconds

---

## Crocodile Life, the song at Jack's lake (`lake/crocodile-life.mp3`)

Words and music of our own, made for the game on 2026-12-29 by a script.

- **Voices:** made with **Kokoro-82M** by hexgrad, model and voices [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) (https://huggingface.co/hexgrad/Kokoro-82M; npm `kokoro-q8-shards` and `kokoro-js`, retrieved 2026-12-29). Changes: pitch, length and body of the voice remade into singing. No real singer or actor was copied.
- **Saxophone:** recorded notes from **tonejs-instruments** by Nicholaus P. Brosowsky (https://github.com/nbrosowsky/tonejs-instruments), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Changes: cut, bent, joined and mixed.
- **Band:** **MuseScore General** (MIT; S. Christian Collins, Frank Wen, Michael Cowgill and others). The notice is `insides/hymn-instruments-licence.txt`.
- **Commercial use and redistribution:** allowed, with the notices.

## The narrator of the story (`narrator/*.mp3`)

Words of our own, spoken by a computer voice on 2026-12-30 with `scripts/narrator/record.py`.

- **Voice:** **Kokoro-82M** by hexgrad, model and voices [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0) (https://huggingface.co/hexgrad/Kokoro-82M; the model from https://github.com/thewh1teagle/kokoro-onnx, release `model-files-v1.0`, the voices from npm `kokoro-js`, retrieved 2026-12-30). Changes: the voices `am_michael` and `am_onyx` mixed into one, levelled and slowed. No real person was copied.
- **Commercial use and redistribution:** allowed, with this notice.

---

## Made by the owner

### Music room: `public/sounds/music-room/` (25 files, 5 MB) and compound: `public/sounds/sky-compound/` (1 file, 3.7 MB)

- **Source:** Vikash's own music. The drones, hums, choirs and air come from his instrument Liquid Slide; "Alien city at rest" is his own track.
- **License:** his own work, used here at his request
- **Retrieval date:** 2027-01-02
- **Attribution required:** no

---

## Licensing policy for new additions

When adding new sample files to this repo, **only** the following licenses are acceptable:

- **Public Domain** (preferred — no obligations)
- **CC0** (same as Public Domain for our purposes)
- **CC-BY** or **CC-BY 3.0 / 4.0** (attribution required — add to this file)

**Do NOT add:**

- **CC BY-SA** — share-alike licenses can force derivative works (user-created mixes) to be licensed the same way. This conflicts with a commercial SaaS where users own their output.
- **CC BY-NC** or any non-commercial clause — app is commercial.
- **GPL-licensed audio** — can extend to derivative works; legal gray area for commercial web app.
- **Proprietary EULAs that forbid redistribution** — e.g. Spitfire LABS. Fine for local DAW use, not for a web app that streams samples to browsers.
- **"Free for personal/educational use only"** — e.g. BBC Sound Effects, some academic sample libraries.

### Source-verification checklist before committing new audio

1. Open the source page, copy the exact license text.
2. Confirm the license is in the allowed list above.
3. Note the author / uploader name if CC-BY.
4. Add an entry to this file with: filename, URL, author, license, retrieval date.
5. If the file is > 5 MB, consider whether it belongs in the repo or in Supabase Storage / a CDN.

---

## Historical note

Pre-2026-04-23 "real-*.ogg" files in `public/sounds/` are the earlier batch from Wikimedia Commons. Those entries pre-date this attribution file and should be added retroactively in a follow-up audit PR (tracked as a TODO in `docs/specs/next-steps.md` under Phase 1 housekeeping).
