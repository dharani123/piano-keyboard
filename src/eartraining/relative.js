// Relative pitch (Ear Training): a root and one more key, both from the unit's keys, a new root
// for every question (the user, 2026-12-24; the Lessons tab's Ear training always starts from C).

// `count` questions { root, target }, note names from `pool` ('C#', 'C+'). The two are always
// different keys, and no root comes twice running.
export function relativeRounds(pool, count, random = Math.random) {
  const pick = from => from[Math.floor(random() * from.length)];
  const rounds = [];
  while (rounds.length < count) {
    const root = pick(pool.filter(x => x !== rounds.at(-1)?.root));
    rounds.push({ root, target: pick(pool.filter(x => x !== root)) });
  }
  return rounds;
}

// How far the second key is from the root, '4 semitones up' (notes are { semitone, oct })
export function moveText(root, target) {
  const d = target.semitone + 12 * target.oct - root.semitone - 12 * root.oct;
  return `${Math.abs(d)} semitone${Math.abs(d) === 1 ? '' : 's'} ${d > 0 ? 'up' : 'down'}`;
}
