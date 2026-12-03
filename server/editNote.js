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

// library.js with song `id`'s note `event` moved, or null if the song or its written-out
// pattern (`pattern: \`...\``) isn't there exactly once
export function shiftNoteInLibrary(text, id, event, delta) {
  const marker = `id: '${id}',`;
  const at = text.indexOf(marker);
  if (at < 0 || text.indexOf(marker, at + 1) >= 0) return null;
  const end = text.indexOf('\n  },', at);
  const open = text.indexOf('pattern: `', at);
  if (open < 0 || (end >= 0 && open > end)) return null;
  const from = open + 'pattern: `'.length;
  const to = text.indexOf('`', from);
  if (to < 0 || text.slice(from, to).includes('${')) return null;
  const next = shiftEvent(text.slice(from, to), event, delta);
  return next === null ? null : text.slice(0, from) + next + text.slice(to);
}
