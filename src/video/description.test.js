import { describe, it, expect } from 'vitest';
import { songName, videoSlug, bars, videoTitle, videoDescription, videoHashtags, videoTags, videoInfoText, reelLines, reelCaption, REEL_CAPTION_MAX, REEL_HASHTAGS_MAX } from './description.js';
import { songFromLibrary, SONG_LIBRARY } from '../songs/library.js';

const tereBina = songFromLibrary['tere-bina'];
const blinding = songFromLibrary['blinding-lights'];

describe('video title and description', () => {
  it('names the song without "(piano melody)" and makes a folder slug', () => {
    expect(songName(tereBina)).toBe('Tere Bina');
    expect(videoSlug(tereBina)).toBe('tere-bina');
    expect(videoSlug(songFromLibrary['moonu-just-the-two-of-us'])).toBe('moonu-bgm-just-the-two-of-us');
  });

  it('titles videos "<Song> Piano Notes | <film> | <music or artist>"', () => {
    expect(videoTitle(tereBina)).toBe('Tere Bina Piano Notes | Guru | A. R. Rahman');
    expect(videoTitle(blinding)).toBe('Blinding Lights Piano Notes | The Weeknd');
    expect(videoTitle({ title: 'Mystery (piano melody)' })).toBe('Mystery Piano Notes');
  });

  it('lists notes and swaras bar by bar, with octave marks and no rests', () => {
    const b = bars(tereBina);
    expect(b[0].map(e => e.note).join(' ')).toBe('E A G♯ A');
    expect(b[1].map(e => e.note).join(' ')).toBe("E A G♯ A C♯' B A G♯");
    expect(b[1].map(e => e.swara).join(' ')).toBe("Ga Da da Da ri' Ni Da da");
    expect(bars(blinding).map(bar => bar.map(e => e.note).join(' '))).toEqual([
      'F F D♯', 'F G C D♯', 'F F D♯', 'F G C D♯', 'A♯ G F D♯', 'A♯ G F D♯ F',
    ]);
  });

  it('writes the description with key, tempo, notes, swaras and credits', () => {
    const d = videoDescription(blinding);
    expect(d).toContain('Blinding Lights by The Weeknd, right-hand melody');
    expect(d).toContain('Key: F minor · Tempo: 171 BPM');
    expect(d).toContain('6. ni Pa Ma ga Ma');
    expect(d).toContain('Song: Blinding Lights · Artist: The Weeknd · Album: After Hours (2020)');
    expect(d).toContain('#BlindingLights #BlindingLightsPiano #TheWeeknd #PianoNotes #PianoTutorial');
    expect(d).not.toContain("' = the octave above"); // one octave only
    expect(videoDescription(tereBina)).toContain("' = the octave above");
  });

  it('makes hashtags people search for, a film named without letters as <film>Movie', () => {
    expect(videoHashtags(tereBina)).toEqual(['#TereBina', '#TereBinaPiano', '#Guru', '#ARRahman',
      '#PianoNotes', '#PianoTutorial', '#FallingNotes', '#EasyPiano']);
    expect(videoHashtags(songFromLibrary['nee-paata-madhuram'])).not.toContain('#3');
    expect(videoHashtags(songFromLibrary['nee-paata-madhuram']).slice(2, 4)).toEqual(['#3Movie', '#AnirudhRavichander']);
    // a Telugu song's Tamil names, for both audiences (the user, 2026-12-03)
    const po = songFromLibrary['po-ve-po'];
    expect(videoHashtags(po).slice(0, 6)).toEqual(['#PoVePo', '#PoVePoPiano', '#3Movie', '#PoNeePo', '#Moonu', '#AnirudhRavichander']);
    expect(reelCaption(po)).toMatch(/#3Movie.*#AnirudhRavichander/);
    expect(reelCaption(po)).toContain('Tamil: Po Nee Po (Moonu)');
    expect(reelCaption(po)).toMatch(/#PoNeePo.*#Moonu/);
    expect(videoTags(po)).toContain('po nee po piano notes');
  });

  it('makes YouTube search tags within 500 characters', () => {
    const t = videoTags(tereBina);
    expect(t.slice(0, 3)).toEqual(['tere bina piano notes', 'tere bina piano', 'tere bina piano tutorial']);
    expect(t).toContain('tere bina swaras');
    expect(t).toContain('guru songs piano');
    expect(t).toContain('a r rahman piano');
    for (const song of SONG_LIBRARY.filter(s => s.decoded)) {
      expect(videoTags(song).join(',').length, song.title).toBeLessThanOrEqual(500);
      expect(videoInfoText(song)).toContain('\n\nTAGS\n');
    }
  });

  it('works for every decoded song', () => {
    for (const song of SONG_LIBRARY.filter(s => s.decoded)) {
      const text = videoInfoText(song);
      expect(text.startsWith(`TITLE\n${songName(song)} Piano Notes`), song.title).toBe(true);
      expect(text).toContain('\n\nDESCRIPTION\n');
      expect(text).toContain('1. ');
    }
  });

  it('writes the song name and composer under a reel\'s piano', () => {
    expect(reelLines(songFromLibrary['less-than-zero-melody'])).toEqual(['Less Than Zero Piano Notes', 'The Weeknd']);
    expect(reelLines(songFromLibrary['tere-bina'])).toEqual(['Tere Bina Piano Notes', 'Guru | A. R. Rahman']);
    expect(reelCaption(songFromLibrary['chiru-chiru']).split('\n')[0]).toBe('Chiru Chiru Piano Notes | Aawaara | Yuvan Shankar Raja 🎹');
  });

  it('writes an Instagram reel caption for every decoded song, within Instagram\'s limit', () => {
    for (const song of SONG_LIBRARY.filter(s => s.decoded)) {
      const text = reelCaption(song);
      expect(text.length, song.id).toBeLessThanOrEqual(REEL_CAPTION_MAX);
      expect(text).toContain('Piano Notes');
      expect(text).toContain('🎼 NOTES');
      expect(text).toContain('Comment the song you want next');
    }
    const lights = reelCaption(songFromLibrary['blinding-lights']);
    expect(lights.split('\n')[0]).toBe('Blinding Lights Piano Notes | The Weeknd 🎹');
    expect(lights).toContain('🎶 SWARAS');
    expect(lights).toContain('#BlindingLights');
    expect(lights).toContain('#PianoForBeginners');
    expect(reelCaption(songFromLibrary['awara-bgm'])).toContain('#BGMPiano');
  });

  it('keeps every reel caption within Instagram\'s 30 hashtags', () => {
    for (const song of SONG_LIBRARY.filter(s => s.decoded)) {
      expect(reelCaption(song).match(/#\w+/g).length, song.id).toBeLessThanOrEqual(REEL_HASHTAGS_MAX);
    }
  });
});

describe('Dream Version (a reel made with Dream Keys)', () => {
  const dream = { ...songFromLibrary['aawaara-love-bgm'], version: 'Dream' };
  it('names the version in the reel, its caption, the title and the description, in its own folder', () => {
    expect(reelLines(dream)).toEqual(['Aawaara Movie Love BGM Piano Notes', 'Dream Version | Aawaara | Yuvan Shankar Raja']);
    expect(reelCaption(dream).split('\n')[0]).toBe('Aawaara Movie Love BGM Piano Notes | Dream Version | Aawaara | Yuvan Shankar Raja 🎹');
    expect(videoTitle(dream)).toBe('Aawaara Movie Love BGM Piano Notes | Dream Version | Aawaara | Yuvan Shankar Raja');
    expect(videoDescription(dream).split('\n')[0]).toMatch(/^Aawaara Movie Love BGM \| Dream Version from Aawaara/);
    expect(videoSlug(dream)).toBe('aawaara-movie-love-bgm-dream-version');
    expect(videoSlug(songFromLibrary['aawaara-love-bgm'])).toBe('aawaara-movie-love-bgm');
  });
});
