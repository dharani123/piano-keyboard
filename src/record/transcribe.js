// The Record tab (the user, 2026-11-26): turn what was played into sheet music and a song
// pattern (library.js syntax) that can be pasted into a song.
//
// notes: [{ semitone, oct, start, end }] with oct relative to middle C's octave and start/end
// in beats from the start of bar 1 (the caller turns seconds into beats). Times are snapped to
// `grid` beats (an eighth note by default); notes that start together become a chord.
// 4/4 throughout: a note or rest that crosses a bar line is split there and tied on the staff.
import { SWARA_BY_SEMITONE } from '../songs/carnatic.js';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export const BAR = 4;
const EPS = 1e-6;
const snap = (x, grid) => Math.round(x / grid) * grid;

// [{ start, beats, notes: [{ semitone, oct }] }] in time order, no overlaps (monophonic per
// moment: a note is cut short where the next one starts). Only notes pressed within
// `chordBeats` of each other make a chord; a later note that snaps onto the same grid point as
// the one before moves on to the next point instead (playing a little fast turned two eighths
// into a chord, the user 2026-11-26).
export function quantize(notes, grid = 0.5, { chordBeats = 0.12 } = {}) {
  const groups = [];
  for (const n of [...notes].sort((x, y) => x.start - y.start)) {
    const last = groups.at(-1);
    if (last && n.start - last.rawStart <= chordBeats) {
      if (!last.notes.some(x => x.semitone === n.semitone && x.oct === n.oct)) last.notes.push({ semitone: n.semitone, oct: n.oct });
      last.rawEnd = Math.max(last.rawEnd, n.end);
    } else {
      groups.push({ rawStart: n.start, rawEnd: n.end, notes: [{ semitone: n.semitone, oct: n.oct }] });
    }
  }
  let prev = -Infinity;
  const events = groups.map(g => {
    const start = Math.max(0, snap(g.rawStart, grid), prev + grid);
    prev = start;
    return { start, end: Math.max(snap(g.rawEnd, grid), start + grid), notes: g.notes };
  });
  return events.map((e, i) => {
    const next = events[i + 1];
    const end = next ? Math.min(e.end, next.start) : e.end;
    e.notes.sort((a, b) => a.oct * 12 + a.semitone - (b.oct * 12 + b.semitone));
    return { start: e.start, beats: end - e.start, notes: e.notes };
  });
}

const noteName = n => NAMES[n.semitone] + (n.oct > 0 ? '+'.repeat(n.oct) : '-'.repeat(-n.oct));
const len = b => (Math.abs(b - 1) < EPS ? '' : `/${+b.toFixed(3)}`);

// Bar lines: barLengths = beats in each bar (a song's own | bars); past the end, bars go on at
// the last length. Without it, every bar is BAR (4/4) beats.
function barGrid(barLengths = []) {
  const starts = [0];
  for (const l of barLengths) starts.push(starts.at(-1) + l);
  const last = barLengths.at(-1) ?? BAR;
  const start = i => (i < starts.length ? starts[i] : starts.at(-1) + (i - starts.length + 1) * last);
  const index = t => {
    let i = 0;
    while (start(i + 1) <= t + EPS) i++;
    return i;
  };
  return { start, index };
}

// The whole timeline as [{ start, beats, notes|null }] with rests filling the gaps, cut at bar lines
function timeline(events, grid = barGrid()) {
  const out = [];
  let t = 0;
  const push = (start, beats, notes, src) => {
    let s = start;
    let left = beats;
    while (left > EPS) {
      const barEnd = grid.start(grid.index(s) + 1);
      const part = Math.min(left, barEnd - s);
      out.push({ start: s, beats: part, notes, src, tieOn: notes && left - part > EPS });
      s += part;
      left -= part;
    }
  };
  for (const e of events) {
    if (e.start > t + EPS) push(t, e.start - t, null);
    push(e.start, e.beats, e.notes, e.src);
    t = e.start + e.beats;
  }
  const end = t > EPS ? grid.start(grid.index(t - 1e-3) + 1) : 0; // fill the last bar with rest
  if (end > t + EPS) push(t, end - t, null);
  return out;
}

// Song pattern in library.js syntax, one bar per line ("A/0.5 E+ ... |"). A note held over a
// bar line is written once, at its full length, in the bar where it starts.
export function toPattern(events) {
  const bars = [];
  const parts = timeline(events);
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    let beats = p.beats;
    // join tied pieces back together (parseSong has no ties)
    while (parts[i].tieOn) beats += parts[++i].beats;
    const bar = Math.floor(p.start / BAR + EPS);
    (bars[bar] ??= []).push((p.notes ? p.notes.map(noteName).join(',') : 'r') + len(beats));
  }
  return bars.map(b => (b ?? []).join(' ')).filter(Boolean).join(' |\n');
}

// Note shapes, longest first: [beats, Staff duration, dotted]
const SHAPES = [[4, 'w', false], [3, 'h', true], [2, 'h', false], [1.5, 'q', true], [1, 'q', false],
  [0.75, 'e', true], [0.5, 'e', false], [0.25, 's', false]];
// shorter than a 16th (a song's 1/8-beat grace notes): drawn as a 16th, there is no smaller shape
const TINY = [0.125, 's', false];
function shapes(beats) {
  const out = [];
  let left = beats;
  while (left > EPS) {
    const s = SHAPES.find(([b]) => b <= left + EPS) ?? TINY;
    out.push(s);
    left -= s[0];
  }
  return out;
}

// Staff rows for <Staff>: [{ items, start, end }] with `barsPerRow` bars on each row (start and
// end in beats, for a playhead); swara names (Sa = C) under the notes and letters above, like
// the Ear Training staffs. barLengths: see barGrid. beamAt: beats where a pair of eighths or
// 16ths (or one of each, dotted or not) starts that should be beamed even off the beat (a song's `beams`).
// sa: semitones Sa sits above middle C (a decoded song moved to another Sa, songs/shift.js), so the
// swara names count from it; the letters above stay the real notes.
export function toStaffRows(events, { barsPerRow = 4, barLengths, beamAt = [], sa = 0 } = {}) {
  const rows = [];
  const grid = barGrid(barLengths);
  const parts = timeline(events, grid);
  parts.forEach((p, i) => {
    const bar = grid.index(p.start);
    const r = Math.floor(bar / barsPerRow);
    const row = (rows[r] ??= { items: [], start: grid.start(r * barsPerRow), end: grid.start((r + 1) * barsPerRow) });
    const pieces = shapes(p.beats);
    let beat = p.start;
    pieces.forEach(([b, d, dot], k) => {
      if (!p.notes) row.items.push({ r: d, dot, beat });
      else {
        const last = k === pieces.length - 1;
        const first = k === 0 && !parts[i - 1]?.tieOn;
        const heads = p.notes.map(n => NAMES[n.semitone] + (4 + n.oct));
        row.items.push({
          n: heads.length === 1 ? heads[0] : heads,
          d, dot, beat,
          ...((!last || p.tieOn) && { tie: true }),
          ...(first && {
            ...(p.src !== undefined && { src: p.src }), // the event it came from, for editing
            label: p.notes.map(n => {
              const rel = n.semitone + 12 * n.oct - sa;
              const oct = Math.floor(rel / 12);
              return SWARA_BY_SEMITONE[rel - 12 * oct] + (oct > 0 ? "'".repeat(oct) : ','.repeat(-oct));
            }).join(' '),
            above: p.notes.map(n => NAMES[n.semitone].replace('#', '♯')).join(' '),
          }),
        });
      }
      beat += b;
    });
    // parts are cut at bar lines, so a part ends its bar when it reaches its bar's end
    const endsBar = Math.abs(grid.start(grid.index(p.start) + 1) - (p.start + p.beats)) < EPS;
    if (endsBar) row.items.push({ bar: i === parts.length - 1 ? '|.' : '|' });
  });
  // beam pairs of eighths that start on a beat, or at a beat in beamAt
  for (const row of rows) {
    const it = row.items;
    for (let i = 0; i < it.length - 1; i++) {
      const a = it[i], b = it[i + 1];
      const named = beamAt.some(x => Math.abs(x - a.beat) < EPS);
      const pair = (a.d === 'e' && b.d === 'e') || (named && 'es'.includes(a.d) && 'es'.includes(b.d));
      // on a beat of its own bar (a song with a pickup bar has its beats off the whole numbers)
      const inBar = a.beat - grid.start(grid.index(a.beat));
      const onBeat = Math.abs(inBar - Math.round(inBar)) < EPS || named;
      if (a.n && b.n && pair && ((!a.dot && !b.dot) || named) && onBeat) {
        a.beam = 's'; b.beam = 'e'; i++;
      }
    }
    row.items = it.map(({ beat: _, ...item }) => item);
  }
  return rows.filter(Boolean);
}

// Notes and swaras per bar, for reading out: [{ notes: 'A E′ …', swaras: 'Da Ga′ …' }]
export function barLines(events) {
  const bars = [];
  for (const e of events) {
    const bar = Math.floor(e.start / BAR + EPS);
    const b = (bars[bar] ??= { notes: [], swaras: [] });
    const mark = n => (n.oct > 0 ? "'".repeat(n.oct) : ','.repeat(-n.oct));
    const one = (f) => (e.notes.length > 1 ? `(${e.notes.map(f).join(' ')})` : f(e.notes[0]));
    b.notes.push(one(n => NAMES[n.semitone].replace('#', '♯') + mark(n)));
    b.swaras.push(one(n => SWARA_BY_SEMITONE[n.semitone] + mark(n)));
  }
  return bars.map((b, i) => ({ bar: i + 1, notes: (b?.notes ?? []).join(' '), swaras: (b?.swaras ?? []).join(' ') }));
}
