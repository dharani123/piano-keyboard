// Melodious random patterns for Play it back (the user, 2026-11-24), over a unit's swaras
// (`pool`, low to high), so the patterns sound like small tunes. Each pattern is made in one of
// five ways (the user, 2026-11-25; at first only the walk): a weighted random walk, a contour,
// a motif and its variation, an opening and answer, or a skeleton filled in. See METHODS.
// They end on any swara, each as often (the user, 2026-11-24; at first 85% ended on Pa or Sa).

// How likely a move of 0, 1, 2, ... swaras is. Set (the user, 2026-11-28) so that the patterns
// move like the Decoded songs do, counted over all of them: 13% repeats, 57% steps, 19% skips
// (a 3rd), 10% jumps (a 4th or 5th), 2% leaps (a 6th or more). Before, 76% were steps and
// only 2% jumps. The odds below are a bit off those numbers because the turns below and the
// edges of the pool change what comes out; melody.test.js checks the outcome. Repeats are
// set high because "never three running" turns many away.
// No leaps (a 6th or more) for now, and repeats up to 13% instead (the user, 2026-11-28).
const MOVE = [0.22, 0.5, 0.2, 0.12, 0.09];
const KEEP_GOING = 1.5; // after a step, carrying on the same way
const TURN_BACK = 3; // after a skip or jump, a step the other way...
const LEAP_ON = 0.3; // ...rather than further the same way
const NI_TO_SA = 2; // Ni leans up to upper Sa
// skips and jumps lean towards the chord swaras Sa Ga Pa, the way songs outline chords
const CHORD = ['C', 'E', 'G', 'C+'];
const ON_CHORD = 1.6;
const IN_HALVES = 0.35; // patterns whose second half is the first half again, or moved a swara up or down

// The odds of each next swara (an index into pool), after the indexes so far
export function nextWeights(pool, path) {
  const at = path.at(-1);
  const last = path.length > 1 ? at - path.at(-2) : 0;
  return pool.map((name, i) => {
    const move = i - at;
    if (move === 0 && last === 0 && path.length > 1) return 0; // never three of one swara running
    let w = MOVE[Math.abs(move)] ?? 0;
    if (Math.abs(last) >= 2) {
      if (move * last < 0 && Math.abs(move) === 1) w *= TURN_BACK;
      if (move * last > 0) w *= LEAP_ON;
    } else if (move * last > 0) w *= KEEP_GOING;
    if (pool[at] === 'B' && name === 'C+') w *= NI_TO_SA;
    if (Math.abs(move) >= 2 && CHORD.includes(name)) w *= ON_CHORD;
    return w;
  });
}

// One of the indexes of `weights`, by weight; -1 when all are 0
function draw(weights, random) {
  let r = random() * weights.reduce((a, b) => a + b, 0);
  const i = weights.findIndex(w => (r -= w) < 0);
  return i === -1 ? weights.findLastIndex(w => w > 0) : i; // rounding at the very end
}
const pick = (list, random) => list[Math.floor(random() * list.length)];

// From `start`, `n` swaras in all; `allowed(i, path)` can rule out a next swara.
// null when there is nowhere left to go.
function walkFrom(start, pool, n, random, allowed = () => true) {
  const path = [start];
  while (path.length < n) {
    const i = draw(nextWeights(pool, path).map((w, j) => (allowed(j, path) ? w : 0)), random);
    if (i === -1) return null;
    path.push(i);
  }
  return path;
}

const walk = (pool, n, random) => walkFrom(Math.floor(random() * pool.length), pool, n, random);

// Notes on the path how long its repeating idea is, so the rhythm can repeat with it (rhythm.js)
const grouped = (path, group) => Object.assign(path, { group });

function halves(pool, n, random) {
  const first = walk(pool, n / 2, random);
  const shifts = [-1, 0, 1].filter(s => first.every(i => i + s >= 0 && i + s < pool.length));
  const shift = shifts[Math.floor(random() * shifts.length)];
  return grouped([...first, ...first.map(i => i + shift)], n / 2);
}

// Contour: a shape first (1 up, -1 down for each stretch), then the walk's odds within it
export const SHAPES = { rising: [1], falling: [-1], arch: [1, -1], valley: [-1, 1], wave: [1, -1, 1], 'wave down': [-1, 1, -1] };
export function contour(pool, n, random, shape = pick(Object.keys(SHAPES), random)) {
  const runs = SHAPES[shape];
  if (n - 1 < runs.length) return null;
  // where each stretch after the first begins, at least one move each
  const turns = [];
  while (turns.length < runs.length - 1) {
    const at = 1 + Math.floor(random() * (n - 2));
    if (!turns.includes(at)) turns.push(at);
  }
  turns.sort((x, y) => x - y);
  const stretch = move => turns.filter(t => t <= move).length;
  const path = walkFrom(Math.floor(random() * pool.length), pool, n, random,
    (i, so) => (i - so.at(-1)) * runs[stretch(so.length - 1)] >= 0); // a repeat is fine
  const ends = [0, ...turns, n - 1];
  return path && runs.every((dir, r) => (path[ends[r + 1]] - path[ends[r]]) * dir > 0) ? path : null;
}

// Motif: 2 or 3 swaras, then the same idea again: repeated, moved, backwards or upside down
export const VARIATIONS = {
  repeat: m => m,
  move: m => m,
  backwards: m => [...m].reverse(),
  'upside down': m => m.map(i => 2 * m[0] - i),
};
export function motif(pool, n, random, variation = pick(Object.keys(VARIATIONS), random)) {
  const size = n >= 5 && random() < 0.65 ? 3 : 2;
  const first = walk(pool, size, random);
  if (first[0] === first.at(-1) && size === 2) return null; // one swara twice is no idea
  const path = [...first];
  let last = first;
  while (path.length < n) {
    const next = VARIATIONS[variation](last);
    // moved to wherever it fits and joins on smoothly; a repeat stays where it is
    const shifts = variation === 'repeat' ? [0]
      : pool.flatMap((_, i) => [i, -i - 1]).filter(s => next.every(i => i + s >= 0 && i + s < pool.length)
        && Math.abs(next[0] + s - path.at(-1)) <= 1 && !(variation === 'move' && s === 0));
    if (!shifts.length) return null;
    const shift = pick(shifts, random);
    last = next.map(i => i + shift);
    path.push(...last);
  }
  return grouped(path.slice(0, n), size);
}

// Phrase grammar: an opening, then an answer that goes the other way. Moves from the first swara.
// Each size has skip and jump shapes too (the user, 2026-11-28: songs skip and jump, not only step).
const PHRASES = {
  1: [[0]],
  2: [[0, 1], [0, -1], [0, 2], [0, -2], [0, 3], [0, -3], [0, 4], [0, -4]],
  3: [[0, 1, 2], [0, -1, -2], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, 1, 1], [0, -1, -1], [0, 2, 1], [0, -2, -1],
    [0, 2, 4], [0, -2, -4], [0, 4, 3], [0, -4, -3], [0, 3, 2], [0, -3, -2], [0, 2, 0], [0, -2, 0]],
  // for Play it back 8 notes (the user, 2026-11-27)
  4: [[0, 1, 2, 3], [0, -1, -2, -3], [0, 1, 2, 1], [0, -1, -2, -1], [0, 0, 1, 2], [0, 0, -1, -2],
    [0, 1, 1, 2], [0, -1, -1, -2], [0, 2, 1, 2], [0, -2, -1, -2], [0, 1, 0, 1], [0, -1, 0, -1],
    [0, 2, 4, 3], [0, -2, -4, -3], [0, 4, 3, 2], [0, -4, -3, -2], [0, 2, 1, 3], [0, -2, -1, -3], [0, 3, 2, 4], [0, 0, 2, 4]],
};
export function phrase(pool, n, random) {
  const size = Math.ceil(n / 2);
  const start = Math.floor(random() * pool.length);
  const opening = pick(PHRASES[size], random).map(i => start + i);
  const way = opening.at(-1) - opening[0];
  const from = opening.at(-1) + pick([-1, 0, 1], random);
  const answer = pick(PHRASES[n - size], random).map(i => from + i);
  if ((answer.at(-1) - opening.at(-1)) * way > 0 || (way && answer.at(-1) === opening.at(-1))) return null;
  const path = [...opening, ...answer];
  return path.every(i => i >= 0 && i < pool.length) ? path : null;
}

// Skeleton: 2 or 3 main swaras (first, last and sometimes a middle one), filled in between
// by steps and skips (the user, 2026-11-28; before, steps only)
export function skeleton(pool, n, random) {
  const places = n >= 5 && random() < 0.5 ? [0, Math.floor(n / 2), n - 1] : [0, n - 1];
  const main = places.map(() => Math.floor(random() * pool.length));
  if (main.some((m, i) => i && m === main[i - 1])) return null;
  const path = [main[0]];
  for (let k = 1; k < places.length; k++) {
    const part = walkFrom(main[k - 1], pool, places[k] - places[k - 1] + 1, random, (i, so) => {
      const left = places[k] - places[k - 1] - so.length; // moves left after this one
      return Math.abs(i - so.at(-1)) <= 2 && Math.abs(main[k] - i) <= 2 * left;
    });
    if (!part) return null;
    path.push(...part.slice(1));
  }
  return path;
}

// The ways a pattern is made and how often each is tried
export const METHODS = [
  { weight: 0.2, make: (pool, n, random, inHalves) => (inHalves ? halves : walk)(pool, n, random) },
  { weight: 0.2, make: contour },
  { weight: 0.2, make: motif },
  { weight: 0.2, make: phrase },
  { weight: 0.2, make: skeleton },
];
const TRIES = 300; // then the plain walk: small units can't make every kind

const threeRunning = path => path.some((p, i) => i > 1 && p === path[i - 1] && p === path[i - 2]);
// no leap of a 6th or more anywhere, also where halves or motifs join (the user, 2026-11-28)
const leaps = path => path.some((p, i) => i && Math.abs(p - path[i - 1]) >= MOVE.length);

// The patterns with their repeating idea's length, if any: [{ names, group }].
// `count` patterns of `n` swaras: at least three different ones each (two in
// patterns of 3 or 4 or with only two swaras; 2 notes may be the same), never the same pattern twice running
export function melodies(pool, n, count, random = Math.random) {
  const different = n <= 2 ? 1 : Math.min(n >= 5 ? 3 : 2, pool.length);
  const rounds = [];
  while (rounds.length < count) {
    // drawn before the retries, so the retries don't change how often each comes up
    const m = draw(METHODS.map(x => x.weight), random);
    const inHalves = n >= 4 && n % 2 === 0 && random() < IN_HALVES;
    const end = pick(pool, random); // otherwise the middle swaras end more often
    const extra = m === 0 ? inHalves : undefined;
    let names;
    let group;
    let tries = 0;
    do {
      const path = tries++ < TRIES ? METHODS[m].make(pool, n, random, extra) : walk(pool, n, random);
      group = path?.group;
      names = !path || threeRunning(path) || leaps(path) ? null : path.map(i => pool[i]);
    } while (!names || new Set(names).size < different || names.at(-1) !== end || names.join() === rounds.at(-1)?.names.join());
    rounds.push({ names, group });
  }
  return rounds;
}

// Only repeat/steps (the user, 2026-12-08): from a random swara, each next one is the same swara
// 25% of the time, else a step to the next swara of the pool, 37.5% down and 37.5% up (the user, 2026-12-08; 30/35/35 and 20/40/40 tried the same day and dropped);
// at the pool's ends the step goes inwards. [{ names }], at least two different swaras, never
// the same pattern twice running.
export const STEP_REPEAT = 0.25;
export function stepMelodies(pool, n, count, random = Math.random) {
  const rounds = [];
  while (rounds.length < count) {
    const path = [Math.floor(random() * pool.length)];
    while (path.length < n) {
      const at = path.at(-1);
      if (random() < STEP_REPEAT) { path.push(at); continue; }
      const up = at === 0 ? true : at === pool.length - 1 ? false : random() < 0.5;
      path.push(at + (up ? 1 : -1));
    }
    const names = path.map(i => pool[i]);
    if (n > 1 && new Set(names).size < 2) continue;
    if (names.join() === rounds.at(-1)?.names.join()) continue;
    rounds.push({ names });
  }
  return rounds;
}

// Just the swara names
export const melodyRounds = (...args) => melodies(...args).map(m => m.names);
