# Decoded songs: shift the scale (move Sa)

## Why
The user wants to hear and play the same swaras of a decoded song from a different Sa,
to learn a tune by its swaras wherever Sa sits (like Identify Root, where Sa moves).

## What the user decided
- **Option B:** the song moves on the keys too. Falling notes, highlighted keys and the
  sheet follow the new Sa, and you find the swaras at their new places (not a capo).
- **If the moved song does not fit the keys, the keyboard layout shifts to fit it.**
- **Control:** `−` and `+` buttons next to Speed. As you press them, the song's current
  scale is shown (e.g. `E♭ major` → `+` → `E major`).

## Approaches considered
1. **Move the song's notes once, before anything reads them (chosen).** A shifted copy of
   the song (events and pattern) is what Listen, Play along, Find, falling notes and the
   sheet all receive; the layout is picked from the shifted notes. One place, no drift.
2. Move only the sound (option A, like the app-wide transpose): rejected by the user.
3. Shift inside each view separately: five copies of the same logic that could disagree.

## Design
- New pure module `src/songs/shift.js` (tested):
  - `shiftSong(song, k)`: the song with every note moved k semitones (k = 0..11), placed an
    octave lower when that is what fits; returns the song plus the layout it fits, or null
    when no layout in `SHIFTS` fits either octave.
  - `shiftedScale(name, k)`: the scale name moved k semitones, spelled as the Scales tab
    spells its 24 scales (`src/scales/curriculum.js`).
  - The layout search reuses `playable(shift)` from `src/data/keymap.js` and tries
    `SHIFTS` in their order, the song's own `layout` first when k = 0.
- `SongsMode` (Decoded tab only): a `saShift` state, shown as `Scale − <name> +` in the
  options row by Speed. `+`/`−` step one semitone and wrap around 12, skipping steps that
  don't fit (only Tere Bina at C♯ and D today). Disabled while a song runs.
  The shifted song replaces `song` for everything below it, and its layout replaces `song.layout`.
- **Swara names stay the song's own** (counted from the new Sa), while note letters show the
  real keys. The views that name swaras from the semitone (`SongGraph`, `NoteSheet`,
  `toStaffRows` labels via `songStaffRows`) take a `sa` offset, default 0.

## Calls made by Claude (correct if wrong)
- The shift resets to the song's own scale when you pick another song, and is not saved
  (it would churn the synced progress file).
- Make video always uses the song's own scale (that is the YouTube version).
- While shifted, the song's hint (which names keys for the original scale) gets a short
  note above it: "Keys moved: the hint is for the song's own scale".
- Best scores are shared between shifts (one song, one score).

## Non-goals
- No app-wide transpose (`TRANSPOSE_ENABLED` stays `false`).
- No shifting in the Western or Carnatic tabs.
