// Recorded-note voices (the user, 2026-12-07): a few real notes, each played a
// little higher or lower for the keys between them, like a sampler. No Web Audio here; engine.js
// loads the files and plays them.

const midiOf = freq => 69 + 12 * Math.log2(freq / 440);

// The recorded note nearest to `freq` and how many cents to move it: the gap plus the
// sample's own tuning correction (`tune`, cents, from the instrument's SFZ)
export function pickSample(freq, notes) {
  const midi = midiOf(freq);
  let best = notes[0];
  for (const n of notes) if (Math.abs(n.midi - midi) < Math.abs(best.midi - midi)) best = n;
  return { note: best, cents: (midi - best.midi) * 100 + (best.tune ?? 0) };
}

// The file of a recorded note, <base><file><suffix>.<ext>, '#' written 's' ('#' would end a URL):
// Splendid's D#4 with suffix 'mp' and ext 'flac' → <base>Ds4mp.flac, the soundfonts' Db4 → <base>Db4.mp3
export const sampleUrl = (sampled, note) =>
  `${sampled.base}${note.file.replace('#', 's')}${sampled.suffix ?? ''}.${sampled.ext ?? 'mp3'}`;
