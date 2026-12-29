// Editing a song's notes from its sheet music (the user, 2026-12-03): the + and − under each
// note move it a semitone up or down, right in the song's pattern in src/songs/library.js.
// Notes are counted like parseSong counts events (every token but "|" and rests "r"), so
// `event` is the index in song.events. A chord moves as a whole.

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// One note ("C#+", "A-") moved `delta` semitones, written with sharps and +/- octave marks
export function shiftNote(note, delta) {
  const m = note.match(/^([A-G]#?)([+-]*)$/);
  if (!m) return null;
  const oct = [...m[2]].reduce((sum, c) => sum + (c === '+' ? 1 : -1), 0);
  const pitch = NAMES.indexOf(m[1]) + 12 * oct + delta;
  const o = Math.floor(pitch / 12);
  return NAMES[pitch - 12 * o] + (o > 0 ? '+'.repeat(o) : '-'.repeat(-o));
}

// The pattern with its `event`-th note (or chord) moved, keeping all spacing, or null
export function shiftEvent(pattern, event, delta) {
  let n = -1;
  for (const m of pattern.matchAll(/\S+/g)) {
    const token = m[0];
    if (token === '|') continue;
    const slash = token.indexOf('/');
    const body = slash < 0 ? token : token.slice(0, slash);
    if (body === 'r') continue;
    if (++n !== event) continue;
    const moved = body.split(',').map(p => shiftNote(p, delta));
    if (moved.some(p => !p)) return null;
    const next = moved.join(',') + (slash < 0 ? '' : token.slice(slash));
    return pattern.slice(0, m.index) + next + pattern.slice(m.index + token.length);
  }
  return null;
}

// Note lengths from the sheet (the user, 2026-12-21): the + and − under the pitch ones step a
// note through these, in beats: 16th, 8th, dotted 8th, quarter, dotted quarter, half, dotted
// half, whole. A length between two (2.25, 3.5) steps to the next one either way.
export const LENGTHS = [0.25, 0.5, 0.75, 1, 1.5, 2, 3, 4];
export function stepLength(beats, delta) {
  const next = delta > 0 ? LENGTHS.find(l => l > beats + 1e-9) : LENGTHS.findLast(l => l < beats - 1e-9);
  return next ?? null;
}

// The pattern with its `event`-th note (or chord) `beats` long ("/1" left off), keeping all
// spacing; with { before } the length it had. Null if there is no such note.
export function setEventLength(pattern, event, beats) {
  if (!(beats > 0)) return null;
  let n = -1;
  for (const m of pattern.matchAll(/\S+/g)) {
    const token = m[0];
    if (token === '|' || token === 'x' || token === 'z') continue;
    const slash = token.indexOf('/');
    const body = slash < 0 ? token : token.slice(0, slash);
    if (body === 'r') continue;
    if (++n !== event) continue;
    const before = slash < 0 ? 1 : Number(token.slice(slash + 1));
    const next = body + (beats === 1 ? '' : `/${+beats.toFixed(4)}`);
    return { pattern: pattern.slice(0, m.index) + next + pattern.slice(m.index + token.length), before };
  }
  return null;
}

// Where song `id`'s written-out pattern (`pattern: \`...\``) sits in library.js: { from, to }
// around its text, or null if the song isn't there exactly once or its pattern isn't plain text
function patternSpan(text, id) {
  const marker = `id: '${id}',`;
  const at = text.indexOf(marker);
  if (at < 0 || text.indexOf(marker, at + 1) >= 0) return null;
  const end = text.indexOf('\n  },', at);
  const open = text.indexOf('pattern: `', at);
  if (open < 0 || (end >= 0 && open > end)) return null;
  const from = open + 'pattern: `'.length;
  const to = text.indexOf('`', from);
  if (to < 0 || text.slice(from, to).includes('${')) return null;
  return { from, to };
}

// Song `id`'s pattern in library.js, or null
export function patternInLibrary(text, id) {
  const span = patternSpan(text, id);
  return span && text.slice(span.from, span.to);
}

// library.js with song `id`'s pattern changed by `edit(pattern)` (null from it: no change), or null
export function editPatternInLibrary(text, id, edit) {
  const span = patternSpan(text, id);
  if (!span) return null;
  const next = edit(text.slice(span.from, span.to));
  return next === null || next === undefined ? null : text.slice(0, span.from) + next + text.slice(span.to);
}

// library.js with song `id`'s note `event` moved, or null if the song or its written-out
// pattern (`pattern: \`...\``) isn't there exactly once
export function shiftNoteInLibrary(text, id, event, delta) {
  return editPatternInLibrary(text, id, pattern => shiftEvent(pattern, event, delta));
}

// Deleting part of a sheet (the user, 2026-12-21; rests too since 2026-12-24): the pattern without
// what sounds or rests from beat `from` up to beat `to`, and the bar lines written between. A rest
// only partly inside is shortened, as one long rest is drawn as several signs. Bars left empty are
// dropped, as are | marks left at the very start or end, and empty lines. Null if the range is
// wrong or would leave no notes.
const NEAR = 0.01; // beats: triplet lengths are rounded, so sums can be a hair off
export function cutBeats(pattern, from, to) {
  if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to - from < NEAR) return null;
  let beat = 0;
  let start = null; // where the cut begins and ends in the text
  let stop = null;
  let before = 0; // beats of rest left over at the cut's two ends
  let after = 0;
  for (const m of pattern.matchAll(/\S+/g)) {
    const token = m[0];
    if (token === '|' || token === 'x' || token === 'z') continue;
    const slash = token.indexOf('/');
    const rest = (slash < 0 ? token : token.slice(0, slash)) === 'r';
    const begins = beat;
    beat += slash < 0 ? 1 : Number(token.slice(slash + 1));
    const inside = rest
      ? Math.min(beat, to) - Math.max(begins, from) > NEAR
      : begins > from - NEAR && begins < to - NEAR;
    if (!inside) continue;
    start ??= m.index;
    stop = m.index + token.length;
    if (rest && from - begins > NEAR) before = from - begins;
    if (rest && beat - to > NEAR) after = beat - to;
  }
  if (start === null) return null;
  const written = beats => (Math.abs(beats - 1) < 1e-6 ? 'r' : `r/${+beats.toFixed(4)}`);
  // what is left of both rests stays on its own side of a bar line, or else becomes one rest
  const kept = before && after && pattern.slice(start, stop).includes('|') ? `${written(before)} | ${written(after)}`
    : before + after > 0 ? written(before + after) : '';
  const left = pattern.slice(0, start) + kept;
  const right = pattern.slice(stop);
  let next = /\s$/.test(left) || !left ? left + right.replace(/^[ \t]+/, '') : left + right;
  const notesLeft = next.split(/\s+/).some(t => t && !['|', 'x', 'z'].includes(t) && !/^r(\/|$)/.test(t));
  if (!notesLeft) return null;
  // a bar with nothing left in it (only spaces between two |) becomes one |
  while (/\|\s*\|/.test(next)) next = next.replace(/\|(\s*)\|[ \t]*/, '|$1');
  // no | at the very start or end, and no lines left with only spaces
  next = next.replace(/^\s*\|\s*/, '').replace(/\s*\|\s*$/, '');
  next = next.replace(/\n[ \t]*(?=\n)/g, '').replace(/[ \t]+\n/g, '\n').replace(/^[ \t]+|[ \t]+$/g, '');
  return next.trim() === '' ? null : next;
}
