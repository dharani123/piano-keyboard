# Decoded songs: shift the scale — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `−`/`+` buttons in the Decoded songs tab move a song's Sa by semitones; the song moves on the keys, the layout follows, swara names stay the song's own.

**Architecture:** a pure `shiftSong(song, k)` makes a moved copy of the song (events, layout, `saShift`); `SongsMode` swaps it in for `song`, so every view gets it. Swara-naming views read `song.saShift`.

**Tech Stack:** React + Vite, plain JS, vitest.

**Spec:** `docs/superpowers/specs/2026-11-27-decoded-sa-shift-design.md`

## Global Constraints
- Decoded tab only; `TRANSPOSE_ENABLED` stays `false`.
- Shift resets to 0 on picking another song; not saved to localStorage.
- Make video uses the unshifted song.
- Field name `saShift` (Carnatic songs already use `song.sa` for something else).

## Review Focus
- Every decoded song at every k: `shiftSong` returns null or a song whose every note is playable in its `layout` (Task 1 test).
- Swara labels on the sheet are identical before and after a shift; note letters change (Task 2 test).
- A shift of 0 returns the very same song object (own layout kept) (Task 1 test).
- `+`/`−` skip unfit steps and wrap (Task 1 `nextShift` test).
- Scale names spelled as the Scales tab spells them (Task 1 test).

---

### Task 1: `src/songs/shift.js`

**Files:** Create `src/songs/shift.js`, `src/songs/shift.test.js`

**Interfaces — Produces:**
- `shiftSong(song, k: 0..11) -> song | null` — k = 0 returns `song`. Otherwise tries pitch offsets `d` in `[k, k - 12]` ordered by `|d|`, and for each the layouts in `SHIFTS` order; first fit wins. Returns `{ ...song, events: moved, layout, saShift: d }`, events' notes as `{ name, semitone, oct }` (name = sharp spelling, chord `label` dropped). null if nothing fits.
- `shiftedScale(name, k) -> string` — via `MAJOR_ROOTS`/`MINOR_ROOTS` of `src/scales/curriculum.js` (export them).
- `nextShift(song, k, dir: 1 | -1) -> number` — next k in that direction (mod 12) whose `shiftSong` is not null.

**Tests:** `shiftedScale('E♭ major', 1) === 'E major'`, `('F♯ minor', 2) === 'G♯ minor'`, `('B major', 1) === 'C major'`, `('A minor', 1) === 'B♭ minor'`; `shiftSong(s, 0) === s`; Oye Piano BGM at k = 2: same beats, every pitch moved by `saShift`, `saShift` is 2 or −10; Tere Bina at 1 and 2 is null; every decoded song × k: null or all playable; `nextShift(tereBina, 0, 1) === 3`, `nextShift(tereBina, 3, -1) === 0`.

### Task 2: swara names counted from the moved Sa

**Files:** Modify `src/record/transcribe.js` (`toStaffRows` option `sa = 0`), `src/songs/sheet.js` (pass `song.saShift`), `src/components/songs/SongGraph.jsx` (prop `sa = 0`: labels and the Sa grid line), `src/components/songs/FindPanel.jsx` (pass `song.saShift`). Test: `src/songs/sheet.test.js`.

**Test:** for a decoded song shifted by `shiftSong(s, 3)`, `songStaffRows` labels equal the unshifted labels; the `above` letters differ.

### Task 3: the control in `SongsMode`

**Files:** Modify `src/components/songs/SongsMode.jsx`.
- `saShift` state (0), reset in `pickSong`; `baseSong` = picked song; `song` = `shiftSong(baseSong, saShift) ?? baseSong` in the decoded tab.
- Option row after Speed: `Scale  −  <shiftedScale>  +` (buttons disabled while running), plus muted "song's own: <scale>" when shifted.
- Scale line and its swara list use the shifted scale; a note "Keys moved: the hint is for the song's own scale" above the hint when shifted.
- `VideoMaker` gets `baseSong`.
- Verify: `npm test`, `npm run build` to a scratch dir; check in the browser.
