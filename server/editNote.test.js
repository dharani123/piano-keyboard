import { describe, it, expect } from 'vitest';
import { songStaffRows } from '../src/songs/sheet.js';
import { SONG_LIBRARY } from '../src/songs/library.js';
import { shiftNote, shiftEvent, shiftNoteInLibrary, cutBeats, patternInLibrary, editPatternInLibrary, stepLength, setEventLength } from './editNote.js';
import { parseSong } from '../src/songs/parse.js';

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

  it('cuts from one beat to another: the notes, rests and bars there', () => {
    const p = `C D |\n      E/0.5 r/0.5 F G |\n      A B`;
    expect(cutBeats(p, 1, 2.5)).toBe(`C r/0.5 F G |\n      A B`);
    expect(cutBeats(p, 1, 2)).toBe(`C |\n      E/0.5 r/0.5 F G |\n      A B`);
    const names = t => parseSong(t).events.map(e => e.notes[0].name).join('');
    expect(names(cutBeats(p, 2, 5))).toBe('CDAB');
    expect(names(cutBeats(p, 0, 2))).toBe('EFGAB');
    expect(names(cutBeats(p, 5, 7))).toBe('CDEFG');
  });

  it('cuts rests alone, or as the first or last of a part (the user, 2026-12-24)', () => {
    const p = `r/0.5 C/0.5 D |\n      E/0.5 r/0.5 F G |\n      r/4 |\n      A B r`;
    expect(cutBeats(p, 0, 0.5)).toBe(`C/0.5 D |\n      E/0.5 r/0.5 F G |\n      r/4 |\n      A B r`);
    expect(cutBeats(p, 2.5, 3)).toBe(`r/0.5 C/0.5 D |\n      E/0.5 F G |\n      r/4 |\n      A B r`);
    expect(cutBeats(p, 5, 9)).toBe(`r/0.5 C/0.5 D |\n      E/0.5 r/0.5 F G |\n      A B r`);
    expect(cutBeats(p, 2.5, 4)).toBe(`r/0.5 C/0.5 D |\n      E/0.5 G |\n      r/4 |\n      A B r`);
    expect(cutBeats(p, 11, 12)).toBe(`r/0.5 C/0.5 D |\n      E/0.5 r/0.5 F G |\n      r/4 |\n      A B`);
  });

  it('shortens a rest when only part of it is cut (one long rest is drawn as several)', () => {
    expect(cutBeats(`C r/2.5 D`, 1, 3)).toBe(`C r/0.5 D`);
    expect(cutBeats(`C r/3 D`, 2, 3)).toBe(`C r/2 D`);
    expect(cutBeats(`C r/2 D E`, 2, 4)).toBe(`C r E`);
    expect(cutBeats(`C D r/2 E`, 1, 3)).toBe(`C r E`);
    expect(cutBeats(`C r/2 | r/2 D`, 2, 4)).toBe(`C r | r D`);
  });

  it('takes triplet lengths, whose beats are rounded', () => {
    expect(cutBeats(`C/0.333 D/0.333 r/0.334 E F`, 0.333, 0.666)).toBe(`C/0.333 r/0.334 E F`);
    expect(cutBeats(`C/0.333 D/0.333 r/0.334 E F`, 0.666, 1)).toBe(`C/0.333 D/0.333 E F`);
  });

  it('drops bars left empty and | at the ends', () => {
    expect(cutBeats(`C | D | E`, 1, 2)).toBe(`C | E`);
    expect(cutBeats(`C |\n  D |\n  E`, 1, 2)).toBe(`C |\n  E`);
    expect(cutBeats(`C | D | E`, 0, 1)).toBe(`D | E`);
    expect(cutBeats(`C | D | E`, 2, 3)).toBe(`C | D`);
    expect(cutBeats(`C | D | E`, 1, 3)).toBe(`C`);
  });

  it('refuses a wrong range or one that leaves no notes', () => {
    expect(cutBeats(`C D E`, 0, 3)).toBe(null);
    expect(cutBeats(`C D E`, 2, 1)).toBe(null);
    expect(cutBeats(`C D E`, 1, 1)).toBe(null);
    expect(cutBeats(`C D E`, 7, 8)).toBe(null);
    expect(cutBeats(`C D E`, -1, 1)).toBe(null);
    expect(cutBeats(`C D E`, undefined, undefined)).toBe(null);
  });

  it('reads and replaces only that song\'s pattern', () => {
    const text = `const RAW = [\n  {\n    id: 'a',\n    pattern: \`C D | E\`,\n  },\n  {\n    id: 'b',\n    pattern: \`C D | E\`,\n  },\n];\n`;
    expect(patternInLibrary(text, 'b')).toBe('C D | E');
    expect(editPatternInLibrary(text, 'b', () => 'G')).toBe(text.replace("id: 'b',\n    pattern: `C D | E`", "id: 'b',\n    pattern: `G`"));
    expect(editPatternInLibrary(text, 'b', () => null)).toBe(null);
    expect(patternInLibrary(text, 'c')).toBe(null);
  });

  it('steps a length through 16th, 8th, dotted 8th, quarter, dotted quarter, half, dotted half, whole', () => {
    expect(stepLength(0.5, 1)).toBe(0.75);
    expect(stepLength(0.75, 1)).toBe(1);
    expect(stepLength(1, 1)).toBe(1.5);
    expect(stepLength(1.5, -1)).toBe(1);
    expect(stepLength(2.25, 1)).toBe(3);
    expect(stepLength(2.25, -1)).toBe(2);
    expect(stepLength(4, 1)).toBe(null);
    expect(stepLength(0.25, -1)).toBe(null);
  });

  it('sets a note\'s length, counting notes like parseSong and keeping the spacing', () => {
    const p = `r A/0.5 |\n      C#+ r/0.5 C,E,G/2 |`;
    expect(setEventLength(p, 0, 0.75)).toEqual({ pattern: `r A/0.75 |\n      C#+ r/0.5 C,E,G/2 |`, before: 0.5 });
    expect(setEventLength(p, 1, 1.5)).toEqual({ pattern: `r A/0.5 |\n      C#+/1.5 r/0.5 C,E,G/2 |`, before: 1 });
    expect(setEventLength(p, 2, 1).pattern).toBe(`r A/0.5 |\n      C#+ r/0.5 C,E,G |`);
    expect(setEventLength(p, 3, 1)).toBe(null);
  });

  it('cuts exactly the beats of any note or rest picked on a song\'s sheet', () => {
    for (const id of ['pela-pela', 'jd-intro', 'kaththi-theme']) {
      const song = SONG_LIBRARY.find(s => s.id === id);
      if (!song) continue; // songs can be deleted from the app
      const spans = songStaffRows(song).flatMap(r => r.items).filter(i => i.span).map(i => i.span);
      expect(spans.length).toBeGreaterThanOrEqual(song.events.length);
      for (const [from, to] of spans) {
        const next = parseSong(cutBeats(song.pattern, from, to));
        expect(next.totalBeats, `${id} ${from}-${to}`).toBeCloseTo(song.totalBeats - (to - from), 2);
        const gone = song.events.filter(e => e.beat > from - 0.01 && e.beat < to - 0.01).length;
        expect(next.events.length, `${id} ${from}-${to}`).toBe(song.events.length - gone);
      }
    }
  });
});
