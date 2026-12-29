// Melodious random patterns for Play it back (the user, 2026-11-24), over a unit's swaras
// (`pool`, low to high), so the patterns sound like small tunes. Each pattern is made in one of
// eleven ways (the user, 2026-11-25; at first only the walk): a weighted random walk, a contour,
// a motif and its variation, an opening and answer, a skeleton filled in, a climb and a slow
// fall home, a stay on four swaras, round home, below Sa and above (these three
// 2026-12-21), runs with a small turn between, a swing
// round one swara, or a jump out and back (these three 2026-12-23). See METHODS. Patterns from the Decoded songs (2026-12-21): contours
// mostly arches, turns round a neighbour, skips answered by skips back, a swara three times.
// They end on any swara, each as often (the user, 2026-11-24; at first 85% ended on Pa or Sa).

// How likely a move of 0, 1, 2, ... swaras is. Set (the user, 2026-11-28) so that the patterns
// move like the Decoded songs do, counted over all of them: 13% repeats, 57% steps, 19% skips
// (a 3rd), 10% jumps (a 4th or 5th), 2% leaps (a 6th or more). Before, 76% were steps and
// only 2% jumps. The odds below are a bit off those numbers because the turns below and the
// edges of the pool change what comes out; melody.test.js checks the outcome. Repeats are
// set high because "never three running" (now: a third time is rarer, a fourth never) turns many away.
// No leaps (a 6th or more) for now, and repeats up to 13% instead (the user, 2026-11-28).
// More repeats and a few less steps (the user, 2026-12-21): repeat 0.22 -> 0.46, step 0.5 -> 0.42,
// for about 19% repeats and 50% steps (were 13% and 56%).
// Then halfway back (the user, 2026-12-21): repeat 0.34, step 0.46, about 17% repeats, 55% steps.
// Then repeat back to 0.22, step left at 0.46 (the user, 2026-12-21): about 14% repeats, 58% steps.
const MOVE = [0.22, 0.46, 0.2, 0.12, 0.09];
const KEEP_GOING = 1.5; // after a step, carrying on the same way
const TURN_BACK = 3; // after a skip or jump, a step the other way...
const LEAP_ON = 0.3; // ...rather than further the same way
const NI_TO_SA = 2; // Ni leans up to upper Sa
// skips and jumps lean towards the chord swaras Sa Ga Pa (in any octave), the way songs outline chords
const CHORD = ['C', 'E', 'G'];
const base = name => name.replace(/[+-]+$/, '');
const ON_CHORD = 1.6;
// From the Decoded songs (the user, 2026-12-21: put the songs' patterns in). Counted over their
// phrases of 5 to 12 notes: 22% of 3-note spots are a turn round a neighbour (Sa Ri Sa), 28% of
// skips are answered by a skip back (A E E C), and 21% of repeated notes come three times.
const NEIGHBOUR = 3.5; // after a step, back to the swara before
const SKIP_BACK = 2.2; // after a skip or jump, a skip back the other way
const THIRD_TIME = 0.35; // a swara a third time running (never a fourth)
const IN_HALVES = 0.35; // patterns whose second half is the first half again, or moved a swara up or down

// The odds of each next swara (an index into pool), after the indexes so far
export function nextWeights(pool, path) {
  const at = path.at(-1);
  const last = path.length > 1 ? at - path.at(-2) : 0;
  return pool.map((name, i) => {
    const move = i - at;
    const twice = path.length > 1 && last === 0;
    if (move === 0 && twice && path.length > 2 && path.at(-3) === at) return 0; // never four of one swara running
    let w = MOVE[Math.abs(move)] ?? 0;
    if (move === 0 && twice) w *= THIRD_TIME;
    if (Math.abs(last) >= 2) {
      if (move * last < 0 && Math.abs(move) === 1) w *= TURN_BACK;
      if (move * last < 0 && Math.abs(move) >= 2) w *= SKIP_BACK;
      if (move * last > 0) w *= LEAP_ON;
    } else if (move * last > 0) w *= KEEP_GOING;
    else if (Math.abs(last) === 1 && move === -last) w *= NEIGHBOUR;
    if (move === 1 && base(pool[at]) === 'B' && base(name) === 'C') w *= NI_TO_SA;
    if (Math.abs(move) >= 2 && CHORD.includes(base(name))) w *= ON_CHORD;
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
// How often each is picked: as in the Decoded songs' phrases (the user, 2026-12-21), 45% arch,
// 19% valley, 17% rising, 11% falling, 9% waves; before, each as often
const SHAPE_ODDS = { rising: 0.17, falling: 0.11, arch: 0.45, valley: 0.19, wave: 0.05, 'wave down': 0.04 };
const pickShape = random => { const names = Object.keys(SHAPES); return names[draw(names.map(k => SHAPE_ODDS[k]), random)]; };
export function contour(pool, n, random, shape = pickShape(random)) {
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
  if (!PHRASES[size] || !PHRASES[n - size]) return null; // longer tunes (Improv, up to 12 notes) are made another way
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

// Fall home: climb (by steps and skips) to a high swara early on, then come slowly down by steps
// to the last swara, now and then staying on one (the user, 2026-12-21: songs go far from the
// root and come down to it in steps). The climb takes the first third or so, as in the songs,
// whose phrases reach their highest swara in the first third half the time.
export function fallHome(pool, n, random, end = Math.floor(random() * pool.length)) {
  if (n < 3) return null;
  const climb = 1 + Math.floor(random() * Math.max(1, Math.floor((n - 1) / 2)));
  const fall = n - 1 - climb;
  // the fall's moves: steps down, and a stay (a repeat) at times or when the pool runs out of room
  const room = pool.length - 1 - end;
  const moves = Array.from({ length: fall }, () => (random() < 0.15 ? 0 : -1));
  let steps = moves.filter(m => m).length;
  for (let i = moves.length - 1; i >= 0 && steps > room; i--) if (moves[i]) { moves[i] = 0; steps--; }
  if (!steps) return null;
  const top = end + steps;
  const ups = Array.from({ length: climb }, () => pick([1, 1, 1, 2, 2, 3], random));
  // in a small pool, the climb's biggest moves shrink (down to a stay) until it starts in the pool
  for (let over = ups.reduce((a, b) => a + b, 0) - top; over > 0; over--) {
    const big = ups.indexOf(Math.max(...ups));
    if (!ups[big]) return null;
    ups[big]--;
  }
  const all = [...ups, ...moves];
  if (all.some((m, i) => !m && i && !all[i - 1])) return null; // no swara three times
  const path = [top - ups.reduce((a, b) => a + b, 0)];
  for (const m of all) path.push(path.at(-1) + m);
  return path;
}

// Four swaras: the tune stays on four swaras side by side, going round them in little groups of
// three (the user, 2026-12-21). Almost half the Decoded songs' phrases stay within four swaras,
// most using all four, like Kannuladha's Ga Ma Ri Ga Sa (2 3 1 2 0) or Nee Paata Madhuram's
// 1 3 1 3 2 0; before this, 37% of the tunes made did.
export function fourSwaras(pool, n, random) {
  const from = Math.floor(random() * Math.max(1, pool.length - 3));
  const inside = i => i >= from && i < from + 4;
  const path = walkFrom(from + Math.floor(random() * Math.min(4, pool.length)), pool, n, random, i => inside(i));
  const need = Math.min(n >= 6 ? 4 : 3, pool.length);
  return path && new Set(path).size >= need ? path : null;
}

// Round home: dip below Sa (the scale's home) by a step or two, come back up to Sa, then rise
// above it (the user, 2026-12-21); 4 times in 10 the other way round, above, Sa, then below.
// 47% of the Decoded songs' phrases have swaras on both sides of Sa, and half of those go below,
// Sa, above, like Eppudainna's Ni. Sa Ri Sa Ri Ga Sa; before this, 13% of the tunes made in a
// hidden scale had both sides. Only for a pool with swaras both sides of a Sa (homes).
const homes = pool => pool.map((x, i) => i).filter(i => base(pool[i]) === 'C' && i > 0 && i < pool.length - 1);
export function roundHome(pool, n, random) {
  const places = homes(pool);
  if (!places.length || n < 3) return null;
  const home = pick(places, random);
  const way = random() < 0.6 ? 1 : -1; // 1: below first, then above
  const depth = pick([1, 1, 2], random);
  const path = random() < 0.5 ? [home] : [];
  for (let k = 1; k <= depth; k++) path.push(home - way * k);
  for (let k = depth - 1; k >= 0; k--) path.push(home - way * k);
  for (let k = 0, at = home; k < pick([1, 2, 2, 3], random); k++) path.push(at += way * (random() < 0.7 ? 1 : 2));
  if (path.some(i => i < 0 || i >= pool.length)) return null;
  path.length = Math.min(path.length, n);
  while (path.length < n) {
    const i = draw(nextWeights(pool, path), random);
    if (i === -1) return null;
    path.push(i);
  }
  return path;
}

// Run and turn: a run of steps, a small turn of three swaras, then a run on to the end, like
// 1 2 3 | 4 3 4 | 3 2 1 (the user, 2026-12-23, who heard these turns in the middle of melodies).
// Tunes of 9 notes or more have two turns. 28% of the Decoded songs' 3-note groups are one of these
// turns, mostly the first two, and 21% are straight runs (the tunes made before this had 33% and 16%).
// `starts` (each note's start in beats, when the rhythm is already made) puts the turns on a beat;
// otherwise the path's `turns` (where each begins) lets rhythm.js do it.
export const TURNS = { 121: [0, 1, 0], 212: [0, -1, 0], 132: [0, 2, 1], 213: [0, -1, 1], 231: [0, 1, -1], 312: [0, -2, -1] };
const TURN_ODDS = { 121: 3, 212: 3, 132: 1.5, 213: 1, 231: 1.5, 312: 1 };
const pickTurn = random => { const names = Object.keys(TURNS); return TURNS[names[draw(names.map(k => TURN_ODDS[k]), random)]]; };
export function runAndTurn(pool, n, random, starts) {
  if (n < 5) return null; // a swara, the turn, a swara
  const places = [];
  for (let t = 1; t <= n - 4; t++) {
    if (n < 9) places.push([t]);
    else for (let u = t + 4; u <= n - 4; u++) places.push([t, u]);
  }
  const onBeat = starts ? places.filter(ts => ts.every(t => Number.isInteger(starts[t]))) : [];
  const turns = pick(onBeat.length ? onBeat : places, random);
  const path = [Math.floor(random() * pool.length)];
  let way = pick([1, -1], random);
  while (path.length < n) {
    const next = path.at(-1) + way;
    if (turns.includes(path.length)) {
      path.push(...pickTurn(random).map(i => next + i));
      way = pick([1, -1], random);
    } else path.push(next);
  }
  return path.every(i => i >= 0 && i < pool.length) ? Object.assign(path, { turns }) : null;
}

// Swing: up a step and back, down a step and back, then off upwards, like 2 3 2 1 2 3 4 or
// 2 3 2 1 2 4 3 (the user, 2026-12-23, heard in melodies). From 10 notes it is mostly answered, as in
// the Kaththi Theme (the user, the same day): a step higher, then down home by steps, 3 4 5 4 3 2 1,
// or only the end of that when there are fewer notes left. One of 12 notes is, now and then, the
// swing twice with another ending: 2 3 2 1 2 3, 2 3 2 1 2 4. The rest walk on from the swing.
const SWING = [0, 1, 0, -1, 0];
const SWING_ANSWER = [1, 2, 3, 2, 1, 0, -1];
const ANSWERED = 0.75;
export function swing(pool, n, random) {
  if (n < 6 || pool.length < 4) return null;
  const mid = 1 + Math.floor(random() * (pool.length - 3)); // a swara below it and two above
  const up = random() < 0.5 ? [1, 2] : [2, 1];
  let moves = [...SWING, ...up].slice(0, n);
  if (n >= 10 && random() < ANSWERED) moves.push(...SWING_ANSWER.slice(-(n - moves.length)));
  else if (n === 12 && random() < 0.5) moves = [...SWING, up[0], ...SWING, up[1]];
  const path = moves.map(i => mid + i);
  if (path.some(i => i >= pool.length)) return null; // the answer goes a step higher than the swing
  while (path.length < n) {
    const i = draw(nextWeights(pool, path), random);
    if (i === -1) return null;
    path.push(i);
  }
  return path;
}

// Jump out: the tune stays round three swaras side by side, then once jumps out, three above or
// below the middle one, and comes straight back to it, like 3 4 5 4 7 4 or 3 4 5 1 4 (the user,
// 2026-12-23, heard in melodies). It stays round them a little longer, then a long tune walks on.
export function jumpOut(pool, n, random) {
  if (n < 5) return null; // three swaras, the jump, and back
  const mid = 1 + Math.floor(random() * (pool.length - 2));
  const far = mid + pick([3, -3], random);
  if (far < 0 || far >= pool.length) return null;
  const near = i => Math.abs(i - mid) <= 1;
  const before = 3 + Math.floor(random() * Math.min(3, n - 4)); // 3 to 5 swaras first
  const path = walkFrom(mid + pick([-1, 0, 1], random), pool, before, random, near);
  if (!path || new Set(path).size < 2) return null;
  path.push(far, mid);
  while (path.length < n) {
    const stay = path.length < before + 5;
    const i = draw(nextWeights(pool, path).map((w, j) => (!stay || near(j) ? w : 0)), random);
    if (i === -1) return null;
    path.push(i);
  }
  return path;
}

// The ways a pattern is made and how often each is tried (fall home, four swaras and round home
// added 2026-12-21; each of the others was 0.2). A chord climb (Ga Pa Ni Sa' Pa Ga, from Tarali
// Raada Tane Vasantham) was added and removed the same day (the user). `fits`: only for such pools and sizes.
// Fall home, four swaras, round home, run and turn and swing raised, the free walk lowered (0.13 to
// 0.05) and the skeleton (main swaras filled in between, 0.12) removed (the user, 2026-12-23). These
// are mostly steps, so the tunes now step more than the Decoded songs do (about 60%).
// Then four swaras and round home down to about 12% of tunes each and the free walk up to 10% (the
// user, the same day). The skeleton came back, and all were
// evened out, so each makes about a tenth of the tunes, jump out half that (the user, the same day).
export const METHODS = [
  { weight: 0.12, make: (pool, n, random, inHalves) => (inHalves ? halves : walk)(pool, n, random) },
  { weight: 0.115, make: contour },
  { weight: 0.1, make: motif },
  { weight: 0.1, make: phrase },
  { weight: 0.12, make: skeleton },
  { weight: 0.16, make: (pool, n, random, _, end) => fallHome(pool, n, random, end) },
  { weight: 0.11, make: fourSwaras },
  { weight: 0.125, make: roundHome, fits: pool => homes(pool).length > 0 },
  { weight: 0.12, make: (pool, n, random, _, __, starts) => runAndTurn(pool, n, random, starts), fits: (pool, n) => n >= 5 && pool.length >= 3 },
  { weight: 0.12, make: swing, fits: (pool, n) => n >= 6 && pool.length >= 4 },
  { weight: 0.06, make: jumpOut, fits: (pool, n) => n >= 5 && pool.length >= 5 },
];
const TRIES = 300; // then another way: small units and long tunes can't be made every way
                  // (the plain walk until 2026-12-23, which made it far commoner than its weight)

const fourRunning = path => path.some((p, i) => i > 2 && p === path[i - 1] && p === path[i - 2] && p === path[i - 3]);
// no leap of a 6th or more anywhere, also where halves or motifs join (the user, 2026-11-28)
const leaps = path => path.some((p, i) => i && Math.abs(p - path[i - 1]) >= MOVE.length);

// The patterns with their repeating idea's length and where their turns begin, if any: [{ names, group, turns }].
// `starts`: the rhythm they will be played with, when it is already made (runAndTurn).
// `count` patterns of `n` swaras: at least three different ones each (two in
// patterns of 3 or 4 or with only two swaras; 2 notes may be the same), never the same pattern twice running
export function melodies(pool, n, count, random = Math.random, starts) {
  const different = n <= 2 ? 1 : Math.min(n >= 5 ? 3 : 2, pool.length);
  const rounds = [];
  while (rounds.length < count) {
    // drawn before the retries, so the retries don't change how often each comes up
    const weights = METHODS.map(x => (!x.fits || x.fits(pool, n) ? x.weight : 0));
    let m = draw(weights, random);
    const inHalves = n >= 4 && n % 2 === 0 && random() < IN_HALVES;
    const end = pick(pool, random); // otherwise the middle swaras end more often
    let names;
    let group;
    let turns;
    let tries = 0;
    do {
      if (tries++ >= TRIES && m !== 0) {
        weights[m] = 0; // the walk (0) is always left
        m = draw(weights, random);
        tries = 1;
      }
      const path = METHODS[m].make(pool, n, random, (m === 0 && inHalves && tries <= TRIES) || undefined, pool.indexOf(end), starts);
      group = path?.group;
      turns = path?.turns;
      names = !path || fourRunning(path) || leaps(path) ? null : path.map(i => pool[i]);
    } while (!names || new Set(names).size < different || names.at(-1) !== end || names.join() === rounds.at(-1)?.names.join());
    rounds.push({ names, group, turns });
  }
  return rounds;
}

// Just the swara names
export const melodyRounds = (...args) => melodies(...args).map(m => m.names);
