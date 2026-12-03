// A library song as staff rows (Listen shows them under the piano with a moving line, the
// user 2026-11-26), using the song's own | bars. Rows of 4 bars (Listen asks for one long row),
// swara names under the notes.
import { parseSong } from './parse.js';
import { toStaffRows } from '../record/transcribe.js';

// A song without a pattern (Carnatic varisais, imported songs) gets one bar per talam cycle, or 4/4.
export function songStaffRows(song, { barsPerRow = 4 } = {}) {
  const barLengths = song.pattern
    ? song.pattern.split('|').map(bar => parseSong(bar).totalBeats).filter(b => b > 0)
    : [song.talam?.beats ?? 4];
  const events = song.events.map((e, src) => ({ start: e.beat, beats: e.beats, notes: e.notes, src }));
  return toStaffRows(events, { barLengths, barsPerRow, beamAt: song.beams, sa: song.saShift ?? 0 });
}

// The beat each bar starts on, from the song's own | bars (for the Listen rewind/forward buttons)
export function barStarts(song) {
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
