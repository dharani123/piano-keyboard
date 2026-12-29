// Decoded songs: move a song's Sa by k semitones (the user, 2026-11-27: hear and play the same
// swaras from another Sa). The song moves on the keys too, and the keyboard layout follows it.
// The moved song carries `saShift` (the semitones its notes moved, k or k - 12), so the views
// that name swaras can count them from the new Sa. (Carnatic songs use `sa` for their tanpura.)
import { SHIFTS, playable } from '../data/keymap.js';
import { MAJOR_ROOTS, MINOR_ROOTS, sharpRoot } from '../scales/curriculum.js';

const NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const mod12 = x => ((x % 12) + 12) % 12;

const moveNote = d => n => {
  const p = n.semitone + 12 * n.oct + d;
  return { ...n, name: NAMES[mod12(p)], semitone: mod12(p), oct: Math.floor(p / 12) };
};

// The song with Sa moved up k semitones (0..11), an octave lower when that is what fits, on the
// first layout (in SHIFTS order) that holds every note; null when nothing fits. k = 0: the song.
export function shiftSong(song, k) {
  if (!k) return song;
  const pitches = song.events.flatMap(e => e.notes.map(n => n.semitone + 12 * (n.oct - (n.up ?? 0)))); // on the keys
  for (const d of [k, k - 12].sort((a, b) => Math.abs(a) - Math.abs(b))) {
    const layout = SHIFTS.find(s => { const keys = playable(s); return pitches.every(p => keys.has(p + d)); });
    if (layout === undefined) continue;
    const events = song.events.map(({ label: _, ...e }) => ({ ...e, notes: e.notes.map(moveNote(d)) }));
    return { ...song, events, layout, saShift: d };
  }
  return null;
}

// "E♭ major" moved k semitones, spelled as the Scales tab spells its 24 scales
export function shiftedScale(name, k) {
  const [flatOrSharp, quality] = name.split(' ');
  const root = sharpRoot(flatOrSharp);
  const roots = quality === 'minor' ? MINOR_ROOTS : MAJOR_ROOTS;
  const at = [MAJOR_ROOTS, MINOR_ROOTS].map(r => r.indexOf(root)).find(i => i >= 0);
  return `${roots[mod12(at + k)]} ${quality}`;
}

// The next Sa shift (0..11) up (dir 1) or down (dir -1) that fits the keys, wrapping around
export function nextShift(song, k, dir) {
  for (let step = 1; step <= 12; step++) {
    const next = mod12(k + dir * step);
    if (shiftSong(song, next)) return next;
  }
  return k;
}

// The Sa shift (0..11) that moves a song to C major, or to A minor if it is a minor song
// (the user, 2026-11-30: one button straight to the all-white-keys scale)
export function shiftToWhite(name) {
  const [flatOrSharp, quality] = name.split(' ');
  const root = sharpRoot(flatOrSharp);
  const minor = quality === 'minor';
  const at = (minor ? MINOR_ROOTS : MAJOR_ROOTS).indexOf(root);
  return mod12((minor ? 9 : 0) - at);
}
