import { describe, it, expect } from 'vitest';
import { shiftNote, shiftEvent, shiftNoteInLibrary } from './editNote.js';

describe('editing notes from the sheet', () => {
  it('moves a note a semitone, across octaves, in sharps', () => {
    expect(shiftNote('C', 1)).toBe('C#');
    expect(shiftNote('C#+', -1)).toBe('C+');
    expect(shiftNote('B', 1)).toBe('C+');
    expect(shiftNote('C', -1)).toBe('B-');
    expect(shiftNote('C+', -1)).toBe('B');
    expect(shiftNote('X', 1)).toBe(null);
  });

  it('counts notes like parseSong (no bars, no rests) and keeps the spacing', () => {
    const p = `r A/0.5 |\n      C#+/0.5 r/0.5 C,E,G/2 |`;
    expect(shiftEvent(p, 0, 1)).toBe(`r A#/0.5 |\n      C#+/0.5 r/0.5 C,E,G/2 |`);
    expect(shiftEvent(p, 1, -1)).toBe(`r A/0.5 |\n      C+/0.5 r/0.5 C,E,G/2 |`);
    expect(shiftEvent(p, 2, 1)).toBe(`r A/0.5 |\n      C#+/0.5 r/0.5 C#,F,G#/2 |`);
    expect(shiftEvent(p, 3, 1)).toBe(null);
  });

  it('edits only that song in library.js', () => {
    const text = `const RAW = [\n  {\n    id: 'a',\n    pattern: \`C D | E\`,\n  },\n  {\n    id: 'b',\n    pattern: \`C D | E\`,\n  },\n];\n`;
    expect(shiftNoteInLibrary(text, 'b', 2, 1)).toBe(text.replace("id: 'b',\n    pattern: `C D | E`", "id: 'b',\n    pattern: `C D | F`"));
    expect(shiftNoteInLibrary(text, 'c', 0, 1)).toBe(null);
  });
});
