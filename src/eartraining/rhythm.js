// Rhythms for Play it back's melodious patterns (the user, 2026-11-25: most music is played
// rhythmically, so this replaced the random Vary gaps). Short cells are joined, so there is
// always a beat. A rhythm is each note's start, in beats: [0, 1.5, 2, 4].

// Note lengths in beats; 2-beat cells only start on beats 1 and 3. `weight` = how often.
const CELLS = [
  { lengths: [1], weight: 1.5 }, // long (3 until 2026-12-23: too many quarters, the first note above all; the user)
  { lengths: [0.5, 0.5], weight: 3 }, // short short
  { lengths: [1.5, 0.5], weight: 1.5 }, // dotted quarter, eighth
  { lengths: [2], weight: 0.5 }, // very long
  { lengths: [0.75, 0.25], weight: 1 }, // dotted eighth, sixteenth (the user, 2026-12-14)
  // One-beat groups of 16ths (the user, 2026-12-17), each beamed together on the staff; the
  // longer cells (½ 1 ½, 1½ 1½ 1, 3 and 4 beats) and triplets may come next
  { lengths: [0.5, 0.25, 0.25], weight: 0.75 }, // gallop: ta ka-dhi
  { lengths: [0.25, 0.25, 0.5], weight: 0.75 }, // reverse gallop: ta-ka dhi
  { lengths: [0.25, 0.25, 0.25, 0.25], weight: 0.5 }, // four quick: ta-ka-dhi-mi
  { lengths: [0.25, 0.5, 0.25], weight: 0.5 }, // syncopated: short, long, short in one beat
  { lengths: [0.25, 0.75], weight: 0.5 }, // snap: sixteenth, dotted eighth
];
// The beats the last note can start on (any beat since 2026-12-09, so short melodies get eighths too;
// before, only even beats, and 3 to 5 notes came out all quarters and halves), scaled to the
// number of notes so a melody of any size gets a similar mix of note lengths: the notes before it
// average 0.5 to 1.1 beats (the user, 2026-12-09: 10 and 12 notes crammed into two bars came out
// nearly all eighths, while 3 to 5 were nearly all quarters; until then it was always beat 2, 4 or 6).
const PER_NOTE = [0.5, 1.1]; // up to 1.35 until 2026-12-23: fewer quarters (the user)
const MAX_BEATS = 16; // four bars at most
export function ends(n) {
  const out = [];
  for (let e = 1; e < MAX_BEATS; e++) if (e >= PER_NOTE[0] * (n - 1) && e <= PER_NOTE[1] * (n - 1)) out.push(e);
  return out.length ? out : [1];
}

// One group of a motif, the same each time it comes
const GROUPS = {
  2: [[1, 1], [1.5, 0.5], [0.5, 0.5]],
  3: [[0.5, 0.5, 1], [1, 0.5, 0.5], [1, 1, 2], [1.5, 0.5, 2]],
};

const sum = list => list.reduce((a, b) => a + b, 0);
const startsOf = lengths => [0, ...lengths.map((_, i) => sum(lengths.slice(0, i + 1)))];

// Every way to join cells into `count` notes lasting `beats`, as { lengths, weight } (remembered:
// long melodies have many)
const filled = new Map();
function fill(count, beats, at = 0) {
  const key = `${count} ${beats} ${at}`;
  if (filled.has(key)) return filled.get(key);
  const out = count === 0 && at === beats ? [{ lengths: [], weight: 1 }] : CELLS.flatMap(c => {
    const size = sum(c.lengths);
    if (c.lengths.length > count || at + size > beats || (size === 2 && at % 2)) return [];
    return fill(count - c.lengths.length, beats, at + size)
      .map(rest => ({ lengths: [...c.lengths, ...rest.lengths], weight: c.weight * rest.weight }));
  });
  filled.set(key, out);
  return out;
}

// The starts, in beats, of `n` notes. `group` = how many notes the pattern's repeating idea has, if any.
// `turns` = where its turns of three notes begin, if any (runAndTurn in melody.js): each starts on a
// beat, short short long when that fits, so it sounds meant (the user, 2026-12-23).
export function rhythm(n, group, random = Math.random, turns) {
  if (GROUPS[group]) {
    const startsWith = cell => {
      const at = startsOf(Array.from({ length: n - 1 }, (_, i) => cell[i % group]));
      at[n - 1] = Math.ceil(at[n - 1]); // the last note always lands on a beat
      return at;
    };
    // only the cells that keep the pattern inside four bars
    const fits = GROUPS[group].map(startsWith).filter(at => at[n - 1] < MAX_BEATS);
    if (fits.length) return fits[Math.floor(random() * fits.length)];
  }
  // where the last note starts, each as likely, then the cells, by their weights
  const possible = ends(n).filter(end => fill(n - 1, end).length);
  const first = Math.floor(random() * possible.length);
  let all = fill(n - 1, possible[first] ?? 1);
  if (turns) {
    // that end, or the next one along with room for the turns
    let onBeat = [];
    let shortLong = [];
    for (let k = 0; k < possible.length && !shortLong.length; k++) {
      const some = fill(n - 1, possible[(first + k) % possible.length])
        .filter(({ lengths }) => turns.every(t => Number.isInteger(sum(lengths.slice(0, t)))));
      if (!onBeat.length) onBeat = some;
      shortLong = some.filter(({ lengths: l }) => turns.every(t => l[t] === l[t + 1] && l[t + 2] > l[t]));
    }
    all = [shortLong, onBeat, all].find(x => x.length);
  }
  let r = random() * sum(all.map(x => x.weight));
  return startsOf((all.find(x => (r -= x.weight) < 0) ?? all.at(-1)).lengths);
}

// Play it back in beats (the user, 2026-12-14): a lesson is a stretch of time, 2, 4, 6 or 8 beats,
// and the rhythm fills it with as many notes as its cells make, so the number of notes varies.
// The cells as above (2-beat cells on beats 1 and 3 only); the last note starts on a beat and
// lasts 1 beat, or 2 now and then, to the end of the stretch. Some stretches of 4 or 8 beats are
// one half played twice, the same rhythm again.
const LAST_LONG = 0.25; // how often the last note is 2 beats long
const TWICE = 0.35; // how often a 4 or 8 beat stretch is one half twice
// The most notes a stretch may have (the user, 2026-12-18: 6 in 4 beats, 10 in 6, 12 in 8; quick
// 16th groups could fill 8 beats with 20 or more; 8, 12 and 16 were tried on 2026-12-23). A rhythm with more is drawn again.
const MAX_NOTES = { 4: 6, 6: 10, 8: 12 };

function lengthsFor(span, random) {
  const last = span >= 4 && random() < LAST_LONG ? 2 : 1;
  const body = span - last;
  const lengths = [];
  let at = 0;
  while (at < body) {
    const fit = CELLS.filter(c => at + sum(c.lengths) <= body && !(sum(c.lengths) === 2 && at % 2));
    let r = random() * sum(fit.map(c => c.weight));
    const cell = fit.find(c => (r -= c.weight) < 0) ?? fit.at(-1);
    lengths.push(...cell.lengths);
    at += sum(cell.lengths);
  }
  return [...lengths, last];
}

// Each note's start, in beats, for a tune `span` beats long: at least 2 notes, 3 from 4 beats, and
// at most MAX_NOTES
export function spanRhythm(span, random = Math.random) {
  const most = MAX_NOTES[span] ?? Infinity;
  for (;;) {
    const half = span % 4 === 0 && random() < TWICE ? lengthsFor(span / 2, random) : null;
    const lengths = half ? [...half, ...half] : lengthsFor(span, random);
    if (lengths.length >= (span >= 4 ? 3 : 2) && lengths.length <= most) return startsOf(lengths).slice(0, lengths.length);
  }
}
