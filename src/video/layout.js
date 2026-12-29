// Pure layout for the falling-notes video (no canvas, no audio, so it can be tested).
// The video shows the same keys as the app's piano for the song's layout
// (the user, 2026-11-21), drawn like the app's Big piano, at YouTube's 16:9 1920x1080.
import { LAYOUTS } from '../data/keymap.js';

// fps: frames a second, 60 for both (a 30 fps reel with heavier blur looked worse: the user,
// 2026-12-02). subframes: the moments averaged into each frame (motion blur).
export const VIDEO = { width: 1920, height: 1080, fps: 60, subframes: 4 };
// The Instagram reel (the user, 2026-12-02): 9:16 portrait. Instagram's caption and buttons
// cover the bottom of a reel, so the piano sits `bottom` px above the edge, and the keys
// span only the song's own notes so they stay big enough to read on a phone.
// Its notes fall at the same pixels per second as the song's YouTube video (the user, 2026-12-02,
// after 3 s and 4 s felt too fast in its tall fall area): see record.js.
// The song name sits near the top (the user, 2026-12-02: below the piano it was hidden under the
// account name on Instagram and YouTube Shorts): centred at captionY (moved up from 370 after
// checking it on a phone), just under the ~220 px the apps'
// own headers cover, and the notes start falling from `top`, below it.
export const REEL = { width: 1080, height: 1920, fps: 60, subframes: 4, bottom: 420, top: 440, captionY: 290, reel: true };
// Keys in the same proportions as the app's Big piano (App.css .size-big: white
// 72x240 with a 2px gap, black 42x150), filling the width like the app does
// (the user, 2026-11-21), centred at the bottom.
export const WHITE_KEY_RATIO = 240 / 72;
export const KEY_GAP = 2 / 72; // share of a white key's width
export const BLACK_KEY = { width: 42 / 72, length: 150 / 240 };
export const MAX_WIDTH = 1840;
export const MAX_HEIGHT = 540;
// How long a note takes from the top to the keys. The app's own speed (2.1 s) felt too fast here (the user, 2026-11-25).
export const FALL_SECONDS = 3;
export const TAIL_SECONDS = 0.5; // after the last note ends, before the closing card (2 s felt too long: the user, 2026-12-20)
export const END_SECONDS = 4; // the closing card asking for song requests (the user, 2026-12-01)

const BLACK = [1, 3, 6, 8, 10];
export const isBlack = semitone => BLACK.includes(((semitone % 12) + 12) % 12);
export const midiOf = (semitone, octave) => (octave + 1) * 12 + semitone;

// MIDI range of the app's piano in keyboard layout `shift`, with middle C's octave at `base`
export function layoutRange(shift, base) {
  const midis = LAYOUTS[shift].map(k => midiOf(k.semitone, base + k.octaveUp));
  return { lo: Math.min(...midis), hi: Math.max(...midis) };
}

// Every key from lo to hi ({ x, width, black }) plus where the piano sits:
// { keys, left, width, top, height }
// `frame` is VIDEO or REEL.
export function keyboard(lo, hi, frame = VIDEO) {
  if (isBlack(lo)) lo--; // start and end on white keys
  if (isBlack(hi)) hi++;
  const whites = [];
  for (let m = lo; m <= hi; m++) if (!isBlack(m)) whites.push(m);
  const maxWidth = frame.reel ? frame.width - 60 : MAX_WIDTH;
  const w = Math.min(maxWidth / whites.length, MAX_HEIGHT / WHITE_KEY_RATIO);
  const height = Math.round(w * WHITE_KEY_RATIO);
  const width = w * whites.length;
  const left = (frame.width - width) / 2;
  const keys = new Map();
  whites.forEach((m, i) => keys.set(m, { x: left + i * w, width: w, black: false }));
  for (let m = lo; m <= hi; m++) {
    if (!isBlack(m)) continue;
    const prev = keys.get(m - 1);
    keys.set(m, { x: prev.x + w - (w * BLACK_KEY.width) / 2, width: w * BLACK_KEY.width, black: true });
  }
  return { keys, left, width, top: frame.height - (frame.bottom ?? 0) - height, height };
}

// MIDI range of a reel's keys: the song's own lowest to highest note, one white key more on each side
export function songRange(midis) {
  let lo = Math.min(...midis) - 1, hi = Math.max(...midis) + 1;
  if (isBlack(lo)) lo--;
  if (isBlack(hi)) hi++;
  return { lo, hi };
}

// The letter of a falling note `height` px tall, `size` being its normal font size:
// { size, up } with `up` the px from the note's bottom to the letter's baseline. A note too short
// for that gets a smaller letter in its middle; null when even that would be unreadable.
const LETTER_HEIGHT = 0.75; // a capital's share of the font size, with a little room for ♯
const MIN_LETTER = 10;
export function noteLetter(height, size) {
  if (height > size + 12) return { size, up: 10 };
  const fit = Math.min(size, Math.floor((height - 6) / LETTER_HEIGHT));
  return fit < MIN_LETTER ? null : { size: fit, up: (height - fit * 0.7) / 2 };
}
