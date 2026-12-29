// Play it back from the Decoded songs (the user, 2026-12-28): with the Decoded Songs checkbox on, a
// question is a short stretch of a real song instead of a made-up tune, in the song's own rhythm.
// The song is named once it's played back.
import { SONG_LIBRARY } from '../songs/library.js';
import { barStarts } from '../songs/sheet.js';
import { appTitle, songName } from '../video/description.js';

const EPS = 0.02; // triplets are written rounded (0.333)
const QUICKEST = 0.25; // a 16th: grace notes and 16th triplets are too quick to pick out
const LONG = 1; // a phrase can start after a note this long, or a rest
const LAST = 0.5; // the last note is at least this long in the song, so a run isn't cut in the middle
// The most notes in a stretch, as in rhythm.js
const MAX_NOTES = { 2: 5, 4: 6, 6: 10, 8: 12 };

const pitchOf = e => Math.max(...e.notes.map(n => n.semitone + 12 * n.oct)); // a chord's top note
const isNear = (a, b) => Math.abs(a - b) < EPS;

// Every stretch of `span` beats of a song that makes a question: [{ pitches, beats }], pitches in
// semitones from Sa (C4), beats each note's start. It starts on a bar or a new phrase, and is moved
// by whole octaves (so it keeps the song's key) to lie from 0 to `top`; one that can't is left out.
export function songStretches(song, span, top = 16) {
  const { events } = song;
  const bars = barStarts(song);
  const out = [];
  const seen = new Set();
  events.forEach((first, i) => {
    const before = events[i - 1];
    const opens = !before || before.beats >= LONG - EPS || first.beat - (before.beat + before.beats) > EPS
      || bars.some(b => isNear(b, first.beat));
    if (!opens) return;
    const part = events.slice(i).filter(e => e.beat - first.beat < span - EPS);
    const beats = part.map(e => e.beat - first.beat);
    if (part.length < (span >= 4 ? 3 : 2) || part.length > MAX_NOTES[span]) return;
    if (beats.at(-1) < span / 2 - EPS || part.at(-1).beats < LAST - EPS) return;
    if (beats.some((b, k) => k && b - beats[k - 1] < QUICKEST - EPS)) return;
    const raw = part.map(pitchOf);
    if (new Set(raw).size < 2) return;
    const move = [0, 12, -12, 24, -24].find(d => raw.every(p => p + d >= 0 && p + d <= top));
    if (move === undefined) return;
    const pitches = raw.map(p => p + move);
    const key = `${pitches} ${beats.map(b => b.toFixed(1))}`;
    if (seen.has(key)) return; // a repeated line counts once
    seen.add(key);
    out.push({ pitches, beats });
  });
  return out;
}

const shuffled = (list, random) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

// `count` questions' tunes, each from a different song while there are enough: [{ pitches, beats, song }]
export function songTunes(span, count, top = 16, random = Math.random, songs = SONG_LIBRARY.filter(s => s.decoded)) {
  const byName = new Map(); // a song in two entries counts as one
  for (const s of songs) {
    const name = songName({ title: appTitle(s) });
    byName.set(name, [...(byName.get(name) ?? []), ...songStretches(s, span, top)]);
  }
  const pools = [...byName].map(([song, stretches]) => ({ song, stretches })).filter(p => p.stretches.length);
  const out = [];
  while (pools.length && out.length < count) {
    for (const { song, stretches } of shuffled(pools, random).slice(0, count - out.length)) {
      out.push({ ...stretches[Math.floor(random() * stretches.length)], song });
    }
  }
  return out;
}
