import { describe, it, expect } from 'vitest';
import { EAR_UNITS, EAR_LESSONS, patternRounds, possiblePatterns, patternQuestions, withVariants } from './curriculum.js';
import { STEPS } from './scaleTune.js';
import { buildFlow, segmentAt, ROUNDS, REST_BEATS } from './flow.js';

describe('ear training', () => {
  it('has the basic-pattern units, Sa Ri up to Ma, then Pa Da up to upper Sa', () => {
    expect(EAR_UNITS.map(u => u.title)).toEqual([
      'Sa, Ri',
      'Sa, Ri, Ga',
      'Sa, Ri, Ga, Ma',
      'Pa, Da',
      'Pa, Da, Ni',
      'Pa, Da, Ni, Sa',
      'All White Keys',
      'All Twelve Keys',
    ]);
    expect(new Set(EAR_LESSONS.map(l => l.id)).size).toBe(EAR_LESSONS.length);
  });

  it('makes patterns of more than one swara, never the same twice running', () => {
    const rounds = patternRounds(['C', 'D'], 3, 300);
    rounds.forEach((r, i) => {
      expect(r).toHaveLength(3);
      expect(new Set(r).size).toBeGreaterThan(1);
      if (i > 0) expect(r.join()).not.toBe(rounds[i - 1].join());
    });
  });

  it('no Identify lessons in the list (2026-11-19); the questions still build: the picture of 10 patterns, up to four different options each', () => {
    const pools = [[0, 2], [0, 2, 4], [0, 2, 4, 5]];
    expect(EAR_LESSONS.some(l => l.exercise.type === 'choice')).toBe(false);
    for (const [unit, n] of [0, 1, 2].flatMap(u => [1, 2, 3, 4].map(n => [u, n]))) {
      const lesson = { unit };
      const qs = patternQuestions(EAR_UNITS[unit].pool, n, 10);
      expect(qs).toHaveLength(10);
      for (const q of qs) {
        expect(new Set(q.options).size).toBe(Math.min(4, possiblePatterns(pools[lesson.unit], n)));
        expect(q.options).toContain(q.answer);
        expect(q.play.map(x => x.semitone)).toEqual(q.slopes[q.answer]);
        for (const o of q.options) {
          expect(q.slopes[o]).toHaveLength(n);
          expect(q.swaras[o]).toHaveLength(n);
          q.slopes[o].forEach(p => expect(pools[lesson.unit]).toContain(p));
        }
      }
    }
  });

  it('pattern lessons fall from their own pattern on through the unit, all open', () => {
    const flow = id => {
      const { exercise } = EAR_LESSONS.find(l => l.id === id);
      expect(exercise.type).toBe('flow');
      return buildFlow(exercise.patterns, exercise.from);
    };
    const first = flow('et-sr-p1');
    expect(first.segments).toHaveLength(7);
    const swaras = (f, k) => f.song.events.filter(e => e.beat >= f.segments[k].start && e.beat < f.segments[k].end)
      .map(e => e.notes[0].name).join(' ');
    expect(swaras(first, 0)).toBe(`${'Sa Sa Sa Sa Ri Ri Ri Ri '.repeat(ROUNDS)}`.trim());
    expect(swaras(first, 6)).toBe(`${'Sa Ri Ri Sa Sa Ri Ri Sa '.repeat(ROUNDS)}`.trim());
    expect(first.segments[1].start).toBe(first.segments[0].end + REST_BEATS);
    const last = flow('et-sr-p7');
    expect(last.segments.map(s => s.index)).toEqual([6]);
    expect(last.song.totalBeats).toBe(8 * ROUNDS);
    expect(swaras(flow('et-srg-p6'), 0)).toBe(`${'Ga Ri Sa Ga Ri Sa '.repeat(ROUNDS)}`.trim());
    expect(swaras(flow('et-srgm-p1'), 0)).toBe(`${'Sa Sa Sa Sa Ri Ri Ri Ri Ga Ga Ga Ga Ma Ma Ma Ma '.repeat(ROUNDS)}`.trim());
    expect(EAR_UNITS[2].lessons).toHaveLength(10); // 7 patterns, Play it back 4, 5 and 6 (Guess the tune removed 2026-12-03)
    expect(EAR_UNITS.map(u => u.lessons.length)).toEqual([10, 10, 10, 10, 10, 10, 4, 5]);
    expect(swaras(flow('et-pdns-p7'), 0)).toBe(`${'Pa Da Ni Sa Sa Ni Da Pa '.repeat(ROUNDS)}`.trim());
    expect(flow('et-pdns-p1').song.events[15].notes[0]).toMatchObject({ semitone: 0, oct: 1 });
    expect(EAR_UNITS.slice(0, 6).map(u => [...new Set(u.lessons.map(l => l.opensOn))])).toEqual(Array(6).fill([undefined]));
    expect(EAR_UNITS.every(u => u.allOpen)).toBe(true);
    // no stars or mistakes anywhere in Ear Training
    expect(EAR_LESSONS.every(l => l.unscored)).toBe(true);
    expect(EAR_LESSONS.filter(l => l.exercise.type === 'choice').every(l => l.exercise.noMistakes)).toBe(true);
    expect(EAR_UNITS[0].lessons.map(l => l.title)).toEqual([1, 2, 3, 4, 5, 6, 7].map(n => `Pattern ${n}`).concat([4, 5, 6].map(n => `Play it back: ${n} notes`)));
  });

  it('knows which pattern is falling, the next one during a rest', () => {
    const { segments } = buildFlow([{ title: 'A', names: ['C', 'D'] }, { title: 'B', names: ['D', 'C'] }]);
    expect(segmentAt(segments, 0).title).toBe('A');
    expect(segmentAt(segments, segments[0].end + 1).title).toBe('B');
    expect(segmentAt(segments, 999).title).toBe('B');
  });
});

describe('ear training practice sizes', () => {
  it('draws each Identify choice as a staff with swara names and no letters', () => {
    const [q] = patternQuestions(['C', 'D', 'E'], 3, 1);
    for (const o of q.options) {
      expect(q.staffs[o].items.map(i => i.label)).toEqual(q.swaras[o]);
      expect(q.staffs[o].items.every(i => !i.above)).toBe(true);
    }
  });

  it('one note from Sa, Ri gives two pictures; two notes may repeat a swara', () => {
    expect(possiblePatterns(['C', 'D'], 1)).toBe(2);
    expect(possiblePatterns(['C', 'D'], 2)).toBe(4);
    expect(possiblePatterns(['C', 'D'], 3)).toBe(6);
    const twos = patternRounds(['C', 'D'], 2, 400);
    expect(twos.some(([a, b]) => a === b)).toBe(true);
    const ones = patternRounds(['C', 'D'], 1, 400);
    expect(ones.some((r, i) => i > 0 && r[0] === ones[i - 1][0])).toBe(true);
  });
});

describe('ear training play it back', () => {
  it('every unit has Play it back 3 to 6 notes (All White Keys 8 too), no modes: 10 unscored patterns from its swaras', () => {
    const pools = [[0, 2], [0, 2, 4], [0, 2, 4, 5], [7, 9], [7, 9, 11], [7, 9, 11, 12], [0, 2, 4, 5, 7, 9, 11, 12], Array.from({ length: 30 }, (_, i) => i - 6)];
    const lessons = EAR_LESSONS.filter(l => l.exercise.type === 'playback');
    expect(lessons.map(l => l.id)).toEqual(['sr', 'srg', 'srgm', 'pd', 'pdn', 'pdns', 'white', 'all12'].flatMap(k => (k === 'all12' ? [3, 4, 5, 6, 8] : k === 'white' ? [4, 5, 6, 8] : [4, 5, 6]).map(n => `et-${k}-pb${n}`)));
    lessons.forEach(l => {
      expect(l.unscored).toBe(true);
      expect(l.sectionTitle).toBe('Play It Back');
      expect(l.exercise.modes).toBeUndefined(); // Fast removed 2026-12-08
      const qs = l.exercise.make();
      expect(qs).toHaveLength(10);
      qs.forEach(q => { expect(q.fast).toBeUndefined(); expect(q.rhythm).toHaveLength(q.play.length); });
      qs.forEach(q => {
        expect(q.play).toHaveLength(Number(l.id.at(-1)));
        q.play.forEach(n => expect(pools[l.unit]).toContain(n.semitone + 12 * n.oct));
        expect(q.swaras).toHaveLength(q.play.length);
      });
    });
  });
});

describe('ear training guess the tune', () => {
  it('Guess the Tune is out of the list (the user, 2026-12-03)', () => {
    expect(EAR_LESSONS.some(l => l.exercise.type === 'guess')).toBe(false);
  });

  it('All Twelve Keys: Play it back 3, 4, 5, 6, 8 makes tunes in one hidden scale, Sa to upper Sa, no checkboxes', () => {
    const lessons = EAR_LESSONS.filter(l => l.id.startsWith('et-all12-'));
    expect(lessons.map(l => l.id)).toEqual(['et-all12-pb3', 'et-all12-pb4', 'et-all12-pb5', 'et-all12-pb6', 'et-all12-pb8']);
    const seen = new Set();
    for (const l of lessons) {
      expect(l.exercise.options).toBeUndefined();
      for (let k = 0; k < 20; k++) for (const q of l.exercise.make()) {
        expect(q.prompt).not.toMatch(/major|minor/);
        expect(q.layout).toBeUndefined();
        expect(q.scaleKeys).toBeUndefined();
        expect(q.octave).toBeUndefined();
        const ps = q.play.map(n => n.semitone + 12 * n.oct);
        // lower Sa to upper Sa only (C4 to C5)
        ps.forEach(p => { expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThanOrEqual(12); seen.add(((p % 12) + 12) % 12); });
        // the notes fit one major or minor scale
        const fits = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].some(r => ['major', 'minor'].some(k =>
          ps.every(p => STEPS[k].includes((((p - r) % 12) + 12) % 12))));
        expect(fits).toBe(true);
        q.swaras.forEach(x => expect(x).toBeTruthy());
      }
    }
    expect(seen.size).toBe(12);
  });

  it('the White Keys, C♯, G♯ swaps (unit commented out 2026-12-08) still work', () => {
    expect(withVariants(['C', 'D', 'A', 'D'], { D: 'C#', A: 'G#' }, () => 0)).toEqual(['C', 'C#', 'G#', 'C#']);
    expect(withVariants(['C', 'D', 'A'], { D: 'C#', A: 'G#' }, () => 0.9)).toEqual(['C', 'D', 'A']);
  });
});
