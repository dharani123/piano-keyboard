// Question and answer patterns for Play it back (All White Keys, the user, 2026-12-03): six swaras,
// Not in the lesson list now (removed 2026-12-03, the user); see the All White Keys unit in curriculum.js.
// a 3-swara question and a 3-swara answer that belongs to it, made in one of six ways (KINDS).
// Paths are indexes into the unit's pool, low to high (All White Keys: Sa Ri Ga Ma Pa Da Ni upper Sa).
// The question's last note is held longer, so you hear the two halves (QA_RHYTHMS).

const pick = (list, random) => list[Math.floor(random() * list.length)];

// Swaras that sound open (want to move on) and closed (home), as note names
const OPEN = ['D', 'G', 'B']; // Ri, Pa, Ni
const HOME = ['C', 'C+']; // Sa, upper Sa

// A move of 0, 1, 2 or 3 swaras, by weight: mostly steps, some skips
const MOVES = [[0, 1], [1, 3], [-1, 3], [2, 1.5], [-2, 1.5], [3, 0.6], [-3, 0.6]];
function move(random) {
  let r = random() * MOVES.reduce((s, [, w]) => s + w, 0);
  return (MOVES.find(([, w]) => (r -= w) < 0) ?? MOVES[0])[0];
}
// `n` swaras from `start`, moving by MOVES
function walk(start, n, random) {
  const path = [start];
  while (path.length < n) path.push(path.at(-1) + move(random));
  return path;
}

// Each kind: a name, a line for the lesson, and make(pool, random) -> 6 indexes or null (try again)
export const KINDS = [
  {
    id: 'home',
    title: 'Open, then home',
    about: 'The question stops on an **open** swara (Ri, Pa or Ni) that wants to move on. The answer comes home to **Sa** (or upper Sa).',
    make: (pool, random) => {
      const q = walk(Math.floor(random() * pool.length), 3, random);
      const a = walk(q[2] + move(random), 3, random);
      return OPEN.includes(pool[q[2]]) && HOME.includes(pool[a[2]]) ? [...q, ...a] : null;
    },
  },
  {
    id: 'updown',
    title: 'Up, then down',
    about: 'The question **climbs** and the answer **comes back down**.',
    make: (pool, random) => {
      const up = () => pick([1, 1, 2], random);
      const q = [Math.floor(random() * pool.length)];
      q.push(q[0] + up(), q[0] + up() + up());
      const a = [q[2] + pick([0, -1, -1, 1], random)];
      a.push(a[0] - up(), a[0] - up() - up());
      return q[1] < q[2] && a[1] > a[2] && a[0] > a[1] ? [...q, ...a] : null;
    },
  },
  {
    id: 'samestart',
    title: 'Same start, new ending',
    about: 'The answer **begins like the question**, then turns home: the question ends open (Ri, Pa or Ni), the answer on **Sa**.',
    make: (pool, random) => {
      const q = walk(Math.floor(random() * pool.length), 3, random);
      const end = pick(pool.flatMap((x, i) => (HOME.includes(x) ? [i] : [])), random);
      return OPEN.includes(pool[q[2]]) && Math.abs(end - q[1]) <= 3 ? [...q, q[0], q[1], end] : null;
    },
  },
  {
    id: 'echo',
    title: 'Echo',
    about: 'The answer **repeats the question** exactly, like an echo.',
    make: (pool, random) => {
      const q = walk(Math.floor(random() * pool.length), 3, random);
      return [...q, ...q];
    },
  },
  {
    id: 'sequence',
    title: 'Sequence',
    about: 'The answer is the **same shape, moved** one swara up or down.',
    make: (pool, random) => {
      const q = walk(Math.floor(random() * pool.length), 3, random);
      const s = pick([1, -1], random);
      return [...q, ...q.map(i => i + s)];
    },
  },
  {
    id: 'mirror',
    title: 'Mirror',
    about: 'The answer starts on the **same swara** as the question and goes the **other way**, by the same moves.',
    make: (pool, random) => {
      const q = walk(Math.floor(random() * pool.length), 3, random);
      return [...q, ...q.map(i => 2 * q[0] - i)];
    },
  },
];

// Note starts in beats: the question's last note is long, then the answer in the same rhythm
export const QA_RHYTHMS = [
  [0, 0.5, 1, 2, 2.5, 3],
  [0, 1, 2, 4, 5, 6],
  [0, 1.5, 2, 4, 5.5, 6],
];

const fits = (path, pool) => path.every(i => i >= 0 && i < pool.length);
const threeRunning = path => path.some((p, i) => i > 1 && p === path[i - 1] && p === path[i - 2]);
// the question needs some movement: not one swara three times, nor only one swara twice
const moves = path => new Set(path.slice(0, 3)).size >= 2;

// `count` question-and-answer patterns: [{ names, kind, rhythm }]. `kinds` = the kind ids to use,
// taken in turn (shuffled) so a mixed lesson hears every kind. Never the same pattern twice running.
export function qaPatterns(pool, count, kinds = KINDS.map(k => k.id), random = Math.random) {
  const order = [];
  const rounds = [];
  while (rounds.length < count) {
    if (!order.length) order.push(...[...kinds].sort(() => random() - 0.5));
    const next = order.shift();
    const kind = KINDS.find(k => k.id === next);
    let path;
    do path = kind.make(pool, random);
    while (!path || !fits(path, pool) || threeRunning(path) || !moves(path)
      || path.map(i => pool[i]).join() === rounds.at(-1)?.names.join());
    rounds.push({ names: path.map(i => pool[i]), kind: kind.id, rhythm: pick(QA_RHYTHMS, random) });
  }
  return rounds;
}
