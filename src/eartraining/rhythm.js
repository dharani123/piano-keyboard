// Rhythms for Play it back's melodious patterns (the user, 2026-11-25: most music is played
// rhythmically, so this replaced the random Vary gaps). Short cells are joined, so there is
// always a beat. A rhythm is each note's start, in beats: [0, 1.5, 2, 4].

// Note lengths in beats; 2-beat cells only start on beats 1 and 3. `weight` = how often.
const CELLS = [
  { lengths: [1], weight: 3 }, // long
  { lengths: [0.5, 0.5], weight: 3 }, // short short
  { lengths: [1.5, 0.5], weight: 1.5 }, // long and a half, short
  { lengths: [2], weight: 0.5 }, // very long
];
const ENDS = [2, 4, 6]; // beats the last note can start on, to last 2 beats or more of its bar

// One group of a motif, the same each time it comes
const GROUPS = {
  2: [[1, 1], [1.5, 0.5], [0.5, 0.5]],
  3: [[0.5, 0.5, 1], [1, 0.5, 0.5], [1, 1, 2], [1.5, 0.5, 2]],
};

const sum = list => list.reduce((a, b) => a + b, 0);
const startsOf = lengths => [0, ...lengths.map((_, i) => sum(lengths.slice(0, i + 1)))];

// Every way to join cells into `count` notes lasting `beats`, as { lengths, weight }
function fill(count, beats, at = 0) {
  if (count === 0 && at === beats) return [{ lengths: [], weight: 1 }];
  return CELLS.flatMap(c => {
    const size = sum(c.lengths);
    if (c.lengths.length > count || at + size > beats || (size === 2 && at % 2)) return [];
    return fill(count - c.lengths.length, beats, at + size)
      .map(rest => ({ lengths: [...c.lengths, ...rest.lengths], weight: c.weight * rest.weight }));
  });
}

// The starts, in beats, of `n` notes. `group` = how many notes the pattern's repeating idea has, if any.
export function rhythm(n, group, random = Math.random) {
  if (GROUPS[group]) {
    const startsWith = cell => {
      const at = startsOf(Array.from({ length: n - 1 }, (_, i) => cell[i % group]));
      at[n - 1] = Math.ceil(at[n - 1]); // the last note always lands on a beat
      return at;
    };
    // only the cells that keep the pattern inside two bars (with 8 notes the long ones run over)
    const fits = GROUPS[group].map(startsWith).filter(at => at[n - 1] < 8);
    return fits[Math.floor(random() * fits.length)];
  }
  const all = ENDS.flatMap(end => fill(n - 1, end));
  let r = random() * sum(all.map(x => x.weight));
  return startsOf((all.find(x => (r -= x.weight) < 0) ?? all.at(-1)).lengths);
}
