import { describe, it, expect } from 'vitest';
import { removeSongEntry } from './removeSong.js';

const lib = `const RAW = [
  {
    id: 'one',
    title: 'One',
    pattern: \`C D |
              E\`,
  },
  {
    id: 'two',
    credits: { film: 'X' },
    title: 'Two',
  },
  {
    id: 'three',
    title: 'Three',
  },
];
`;

describe('removeSongEntry', () => {
  it('cuts out just that song', () => {
    expect(removeSongEntry(lib, 'two')).toBe(lib.replace(`  {
    id: 'two',
    credits: { film: 'X' },
    title: 'Two',
  },
`, ''));
  });

  it('removes the first and last songs too', () => {
    const out = removeSongEntry(removeSongEntry(lib, 'one'), 'three');
    expect(out).toBe(`const RAW = [
  {
    id: 'two',
    credits: { film: 'X' },
    title: 'Two',
  },
];
`);
  });

  it('returns null for an unknown id', () => {
    expect(removeSongEntry(lib, 'four')).toBeNull();
  });
});
