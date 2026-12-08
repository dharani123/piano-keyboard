# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Desk Piano: a React + Vite app for practising piano on a computer keyboard. It has lessons, ear training, falling-notes songs, Carnatic varisais and sheet reading. All sound is synthesised with Web Audio; there is no backend beyond a small dev-server plugin. The code is plain JS/JSX (no TypeScript).

## Commands

```sh
npm install
npx vite --port 5173                     # dev server (http://localhost:5173)
npm run build                            # production build to dist/
npm test                                 # all tests once (vitest run)
npx vitest run src/songs/player.test.js  # one test file
npx vitest run -t "dChordThird"          # tests matching a name
```

There is no linter or formatter configured. Tests sit next to the code as `*.test.js` and cover logic modules only; there are no component tests.

## Architecture

**Pure logic vs. UI.** Logic that can be tested lives in plain modules (`src/ear`, `src/lessons`, `src/songs`, `src/sheet`, `src/data`) and components in `src/components` stay thin. Keep Web Audio out of tested code: `VoiceManager` is free of it on purpose, and `engine.js` injects its start/stop functions.

**The `piano` object.** `App.jsx` owns all playing state and passes a single `piano` prop down through `Lessons` to every exercise and mode. This is the contract between the instrument and the learning features:
- `subscribe(fn)` delivers every note played, with `{ semitone, octave, code, time, held, chordFilled }`.
- `setHighlight` lights keys, `setStatus` writes to the display, and `getHeld` returns the keys held now.
- `setLayout` lets a song tab force a keyboard layout (it overrides the player's Shift setting; pass `null` to release).
- `lockTranspose` returns its unlock function, so it can be an effect's cleanup.
- `setOctave(o)` sets the octave (All Twelve Keys uses it so a root is never in octave 3, and puts it back on leaving).
- `onStartStop(fn)` gives the left Shift key (tapped alone) to the open song tab, and returns its release function, also for an effect's cleanup.
- `slot`, `fallSlot` and `playSlot` are DOM elements in the instrument that features render into through portals.

**Tabs.** `src/components/lessons/Lessons.jsx` is the tab shell. `Course` runs both the Lessons and Sheet Reading tabs from different data. `SongsMode` serves the Western, Decoded and Carnatic (Practice) tabs through its `kind` prop. `RelaxMode` is Carnatic (Relax). The Record tab was removed (2026-12-04); `src/record/transcribe.js` stays because its `toStaffRows` draws all song sheet music (its `quantize`, `toPattern` and `barLines` were the tab's and are now unused). `Course` also runs the Scales tab from `src/scales/curriculum.js` (24 units, one per major and minor scale); its lessons carry a `layout` that `LessonPage` forces while they are open. `Course` also runs the Ear Training tab from `src/eartraining/curriculum.js` (basic swara patterns, Sa = C: pattern lessons fall like Relax through `FlowExercise` and `src/eartraining/flow.js`, flowing on to the unit's last pattern; Identify 1 to 4 notes play random swaras and ask for the matching staff (each choice is a small treble staff with swara names, from `src/eartraining/staff.js`, Sa = middle C); Play it back 4 to 6 notes (4, 5, 6 and 8 in All White Keys, and 3, 4, 5, 6 and 8 in All Twelve Keys (2026-12-08), by default each tune in one random major or minor scale that is not named or lit, in the normal layout around Sa to upper Sa (`hiddenScaleTune`); an **Only repeat/steps** checkbox (unticked by default; an option's `default: true` would tick it at first) makes every move a repeat (25%) or a step of the scale down or up (37.5% each, `stepMelodies` in `melody.js`), with or without Scales; with its **Scales** checkbox ticked (unticked by default, an exercise `options` entry that `LessonPage` shows next to the modes) each tune is in one major or minor scale on any key, named in the prompt with its keys lit (root to upper root only) and the layout the Scales tab uses for that scale (`placeScale`), the octave raised to 5 when the root would be in octave 3 (G to B) through `piano.setOctave` (`src/eartraining/scaleTune.js`: made on scale degrees by `melody.js`, going up from the root to an octave above); it replaced White Keys, C♯, G♯, which is commented out in `curriculum.js`), with a Melodious (default, `src/eartraining/melody.js`, with a beat from `src/eartraining/rhythm.js`) or Fast (2026-12-03: melodious, a beat (or with Rhythm unticked a gap) of 0.3 to 0.4 s; Random was removed the same day) mode picked before starting (`PlaybackExercise`, `src/eartraining/playback.js`) shows the first swara from the start and the rest of the names and the graph (`Slope`, 12 lines, spaced by the timing it was played with, no staff since 2026-12-01) only once your last notes are the whole pattern; Identify Root (`RootExercise`, `src/eartraining/root.js`, played the tanpura on a random Sa to find on the keys) was removed from the list on 2026-12-08, its `ROOT_UNIT` still in `curriculum.js`; every lesson is `unscored`, with no stars or mistakes). Guess the Tune (`GuessExercise`, 2026-12-02) was removed from the list on 2026-12-03; its lesson code is still in `curriculum.js`. Each unit's lessons sit in sections (Patterns, Play It Back) shown as numbered subheadings. The Ear Gym tab was removed (2026-11-09) and the Identify Notes tab too (2026-11-17, Ear Training covers it); `src/components/ear/EarGym.jsx` and `src/identify/` are still there but unused.

**Content is data.**
- Courses are `UNITS`/`LESSONS` in `src/lessons/curriculum.js` and `SHEET_UNITS`/`SHEET_LESSONS` in `src/sheet/curriculum.js`. The header comments in those files document the theory block and exercise types.
- Songs are pattern strings in `src/songs/library.js`; the syntax is documented in `src/songs/parse.js` (`"C E G/2 | C,E,G/4 r"`).
- Instruments are data in `src/audio/instruments.js`, whose header documents every field. `engine.js` turns them into Web Audio nodes, and `pluck.js` renders the plucked and veena samples.
- Voices are sampled instruments (2026-12-07), picked in the Voice panel from two dropdowns (sound set, then instrument by General MIDI family; `src/audio/voices.js`, saved in `desk-piano-voice`; the default and first is Splendid Grand, the user's favourite). They are the Salamander Piano (in `instruments.js`, files in `piano_samples/salamander/`, converted from a sparse checkout of sfzinstruments/SalamanderGrandPiano), the Upright Piano KW (in `instruments.js`, FreePats' Kawai upright, CC0: its soft layer's FLACs copied with D# → Ds into `piano_samples/upright-kw/` from the clone in `piano_samples/upright-piano-KW/`, looping held low notes as its SFZ does), the Splendid Grand Piano (Akai's public-domain Steinway: its MP layer copied into `piano_samples/splendid/` renamed by true pitch, as the repo's names are an octave low) and 385 soundfont instruments from `src/audio/soundfonts.js` (FluidR3 GM, Musyng Kite and FatBoy, 128 each, and Tabla; every key A0 to C8 as a ~3 s MP3 in `piano_samples/midi-js-soundfonts/`, a sparse checkout of gleitz/midi-js-soundfonts). `engine.prepare(id)` loads a voice's notes; until they are in, or if `piano_samples/` is missing, the voice plays synthesised partials (`samples.js` picks the nearest recorded note and its cents). The synthesised voices (Grand Piano, Dream Keys, veena…) left the panel and its Shift+1 to = keys but stay in `instruments.js`.

**Keyboard layouts.** `src/data/keymap.js` defines layout shifts: `SHIFTS` is `[0, 2, -2, 1, -1]`. Songs pick the first layout that fits, so that order matters. The tests enforce that exercises stay playable, so check them when adding content that uses new notes. In the default layout the range is B3 (on `A`, added 2026-11-09) to high F.

**Progress storage.** All state lives in `desk-piano-*` localStorage keys. `src/storage/fileSync.js` patches `Storage.prototype` to mirror them through the `/__progress` plugin in `vite.config.js` into `saved-progress.json`, which is committed so progress follows the user between machines.
- `main.jsx` runs this sync and only then dynamically imports and renders `App`, so that nothing reads localStorage before the file has been loaded into it.
- On load, the file wins over the browser.
- Keys in `BROWSER_ONLY` are never synced. That covers imported songs (the repo is public and they may transcribe copyrighted recordings) and the current place in the app (it changes on every click, and syncing it would make reloads jump back). Add new high-churn or private keys there.
- The dev server rewrites `saved-progress.json` while you use the app, so it often shows as modified. Only include it in a commit when that is intended.

## Conventions

- Don't commit audio: `piano_samples/` and `*.mp3`/`*.wav`/`*.m4a` are git-ignored because they are personal, copyrighted recordings. Songs in `library.js` are public-domain tunes, or the user's own transcriptions marked as such in its header.
- `TRANSPOSE_ENABLED` in `App.jsx` is deliberately `false` (the user's choice). The control stays visible but greyed out.
- The player's keyboard can't register some three-key chords, so `App.jsx` fills in the third note of a D major chord when two of its notes land within `CHORD_WINDOW_MS` (see `src/data/dChord.js`). Exercises see this as `chordFilled` on the note event.
- A song's sheet music sits below the piano in every phase (the lesson slot). Its **✏️ Edit** puts a + and − at each note; they POST `/__songs/note` (`vite.config.js`, `server/editNote.js`), which moves that note a semitone in the song's pattern in `library.js`, so edits are real source changes (HMR reloads them). **↶ Undo** sends the opposite step for this song's last edits (kept in component state, so a page reload forgets them).
- `classic.html` is a standalone single-file version of the piano. It isn't part of the Vite build or linked from the app.
- **Make Reel** (Decoded songs, since 2026-12-02 the only button: Instagram Reels and YouTube Shorts) makes a 1080x1920 falling-notes reel, `videos/<slug>/<slug>_reel.mp4` with its caption in `instagram_reel_text.txt`. Since 2026-12-04 it is made in the background so practice can go on: `/__reel` (`server/reelJobs.js`) opens `reel.html` (`src/video/reelJob.js`, which never loads the app) in a hidden, muted, low-priority Chrome that runs `makeVideo` through `/__video`, and `ReelDownloads.jsx` shows each job's progress in a corner card like Chrome's downloads. The 16:9 **Make video** it replaced recorded a song's falling notes with its sound in real time on a 1920x1080 canvas (`src/video/`, drawn like the app's Big piano in black and white). The dev server's `/__video` plugin in `vite.config.js` turns it into an MP4 with ffmpeg in `videos/<slug>/` (git-ignored), next to `<slug>.txt` with the YouTube title and description from `src/video/description.js` (title "<Song> Piano Notes | <music or artist> | <film>", notes and swaras per bar, credits from each decoded song's `credits` in `library.js`). `server/youtube.js` (`/__youtube`) can then upload it to YouTube; the setup is in `docs/youtube-upload.md`. Its credentials, `youtube-client.json` and `.youtube-token.json`, are git-ignored and must never be committed.
- `docs/` holds the ear-training design and plan.
