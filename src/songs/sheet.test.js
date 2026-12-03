import { describe, it, expect } from 'vitest';
import { songStaffRows, barStarts } from './sheet.js';
import { parseSong } from './parse.js';
import { shiftSong } from './shift.js';
import { SONG_LIBRARY, songFromLibrary } from './library.js';

describe('songStaffRows', () => {
  it('draws every library song, covering all its beats', () => {
    for (const song of SONG_LIBRARY) {
      const rows = songStaffRows(song);
      expect(rows.length, song.id).toBeGreaterThan(0);
      expect(rows.at(-1).end, song.id).toBeGreaterThanOrEqual(song.totalBeats - 1e-6);
    }
  });

  it('keeps a 3/4 song in bars of 3', () => {
    const rows = songStaffRows(songFromLibrary['arjun-reddy-sad-bgm']);
    expect(rows[0].end).toBe(12);
    expect(rows).toHaveLength(4);
  });
});

describe('songStaffRows with a song\'s own beams', () => {
  const song = pattern => ({ pattern, ...parseSong(pattern) });
  const toItems = s => songStaffRows({ ...s, events: s.events }, { barsPerRow: 10000 })[0].items.filter(i => i.n);

  it('beams eighths off the beat only where a song names them in `beams`', () => {
    const s = song('C+/0.75 C+/0.5 B/0.5 A/1 A/1 r/0.25');
    expect(toItems(s).some(i => i.beam)).toBe(false);
    const items = toItems({ ...s, beams: [0.75] });
    expect(items.map(i => i.beam)).toEqual([undefined, 's', 'e', undefined, undefined]);
  });

  it('can join a dotted eighth and a 16th there', () => {
    const items = toItems({ ...song('C+/0.75 C+/0.75 B/0.25 A/1 A/1 r/0.25'), beams: [0.75] });
    expect(items.map(i => i.beam)).toEqual([undefined, 's', 'e', undefined, undefined]);
  });

  it('can join a 16th and an eighth there', () => {
    const items = toItems({ ...song('C+/0.75 C+/0.25 B/0.5 A/1 A/1 r/0.5'), beams: [0.75] });
    expect(items.map(i => i.beam)).toEqual([undefined, 's', 'e', undefined, undefined]);
  });
});

describe('songStaffRows after moving Sa', () => {
  it('keeps the swara names and changes the note letters', () => {
    const song = songFromLibrary['oye-piano-bgm'];
    const notes = s => songStaffRows(s, { barsPerRow: 10000 })[0].items.filter(i => i.label);
    const before = notes(song), after = notes(shiftSong(song, 3));
    expect(after.map(i => i.label)).toEqual(before.map(i => i.label));
    expect(after.map(i => i.above)).not.toEqual(before.map(i => i.above));
    expect(after[0].above).toBe('F♯'); // E♭ moved up 3
  });
});

describe('songStaffRows in one row', () => {
  it('puts the whole song on a single row', () => {
    const song = songFromLibrary['moonu-sad-emotional-bgm'];
    const rows = songStaffRows(song, { barsPerRow: 10000 });
    expect(rows).toHaveLength(1);
    expect(rows[0].items.filter(i => i.bar)).toHaveLength(song.pattern.split('|').length);
  });
});

describe('barStarts and barJump', () => {
  it('jumps a bar back or forward like a tape recorder', async () => {
    const { barStarts, barJump } = await import('./sheet.js');
    const starts = barStarts(songFromLibrary['arjun-reddy-sad-bgm']);
    expect(starts.slice(0, 4)).toEqual([0, 3, 6, 9]);
    expect(barJump(starts, 7.5, -1)).toBe(6); // back to the start of this bar
    expect(barJump(starts, 6.2, -1)).toBe(3); // just past a bar start: the bar before
    expect(barJump(starts, 0.3, -1)).toBe(0);
    expect(barJump(starts, 7.5, 1)).toBe(9);
    expect(barJump(starts, 46, 1)).toBe(46); // last bar: stays
  });
});

describe('songs without a pattern', () => {
  it('use one bar per talam cycle', () => {
    const song = { talam: { beats: 8 }, totalBeats: 16, events: [{ beat: 0, beats: 8, notes: [{ semitone: 0, oct: 0 }] }, { beat: 8, beats: 8, notes: [{ semitone: 2, oct: 0 }] }] };
    const [row] = songStaffRows(song);
    expect(row.items.filter(i => i.bar).length).toBe(2);
    expect(barStarts(song)).toEqual([0, 8]);
  });
});
