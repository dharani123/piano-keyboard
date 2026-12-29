// A library song as staff rows (Listen shows them under the piano with a moving line, the
// user 2026-11-26), using the song's own | bars. Rows of 4 bars (Listen asks for one long row),
// swara names under the notes.
import { parseSong } from './parse.js';
import { toStaffRows } from '../record/transcribe.js';

// A song without a pattern (Carnatic varisais, imported songs) gets one bar per talam cycle, or 4/4.
// A song with `barBeats` (notes tied over a bar line are written once, so its | bars can't add up)
// gets bars of that many beats instead, and notes that cross one are drawn tied. A list gives the
// first bars' lengths (a pickup: [1, 4]), the last going on.
export function songStaffRows(song, { barsPerRow = 4 } = {}) {
  const barLengths = song.barBeats ? [].concat(song.barBeats) : song.pattern
    ? song.pattern.split('|').map(bar => parseSong(bar).totalBeats).filter(b => b > 0)
    : [song.talam?.beats ?? 4];
  const events = song.events.map((e, src) => ({ start: e.beat, beats: e.beats, notes: e.notes, src }));
  const rows = toStaffRows(events, { barLengths, barsPerRow, beamAt: song.beams, sa: song.saShift ?? 0, spans: true, tieTriplets: song.tieTriplets });
  // the rests that only fill up the last bar aren't written in the song, so they can't be picked
  for (const item of rows.at(-1)?.items ?? []) if (item.r && item.span[0] > song.totalBeats - 0.01) delete item.span;
  return rows;
}

// Bars on each sheet-music row: the song's own `barsPerRow`, else 1 for a Carnatic talam of 6 or
// more beats, else 2 (the user, 2026-12-21: always more lines, so the notes read clearly; it was
// 4, and 2 for a long talam)
export const rowBars = song => song.barsPerRow ?? (song.talam?.beats >= 6 ? 1 : 2);

// The beat each bar starts on, from the song's own | bars (for the Listen rewind/forward buttons)
export function barStarts(song) {
  if (song.barBeats) {
    const lens = [].concat(song.barBeats);
    const starts = [0];
    for (let i = 0; starts.at(-1) + (lens[i] ?? lens.at(-1)) < song.totalBeats; i++) starts.push(starts.at(-1) + (lens[i] ?? lens.at(-1)));
    return starts;
  }
  if (!song.pattern) {
    const len = song.talam?.beats ?? 4;
    return Array.from({ length: Math.max(1, Math.ceil(song.totalBeats / len)) }, (_, i) => i * len);
  }
  const starts = [0];
  for (const bar of song.pattern.split('|')) {
    const beats = parseSong(bar).totalBeats;
    if (beats > 0) starts.push(starts.at(-1) + beats);
  }
  return starts.slice(0, -1);
}

// Rewind: the start of the bar you're in, or of the bar before if you're just past its start.
// Forward: the start of the next bar (or the beat you're at, on the last bar).
export function barJump(starts, beat, dir) {
  if (dir < 0) {
    const i = starts.findLastIndex(s => s <= beat - 0.75);
    return i === -1 ? 0 : starts[i];
  }
  return starts.find(s => s > beat + 1e-6) ?? beat;
}
