// YouTube title and description for a song's falling-notes video, written next to
// the MP4 by "Make video" as <slug>.txt (TITLE, then DESCRIPTION).
// Title (the user, 2026-11-22): "<Song> Piano Notes | <music director or artist> | <film>"; for a
// film's song the film comes first (the user, 2026-12-08): "<Song> Piano Notes | <film> | <music director>".
// The description lists the decoded notes and swaras bar by bar (Sa = C, like the
// key labels in the video). Credits come from the song's `credits` in library.js:
//   { music, artist, film, album, year, lyrics, song, tamil }  (all optional)
// `tamil` = { song, film }: the Tamil names of a Telugu song (or the other way round), so its
// hashtags, search tags and credit line reach both audiences (the user, 2026-12-03).
import { parseSong } from '../songs/parse.js';
import { SWARA_BY_SEMITONE } from '../songs/carnatic.js';

const sharp = name => name.replace('#', '♯');
const mark = oct => (oct > 0 ? "'".repeat(oct) : ','.repeat(-oct));

// A reel made with a voice that has its own version (the user, 2026-12-05: Dream Keys makes a
// "Dream Version"). VideoMaker sets the song's `version` from the voice; the version then shows
// after "<Song> Piano Notes" in the reel, its caption and the YouTube title and description, and
// the video gets its own folder (<slug>-dream-version), so it doesn't replace the plain one.
export const VOICE_VERSIONS = { dreamkeys: 'Dream' };
const versionOf = song => song.version && `${song.version} Version`;

// The song's name without "(piano melody)" and similar
export const songName = song => song.title.replace(/\s*\((piano melody|opening)\)\s*$/i, '');

// "tere-bina": the folder and file name for the song's video
export function videoSlug(song) {
  return [songName(song), versionOf(song)].filter(Boolean).join(' ').normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^\w\s-]/g, ' ')
    .trim().toLowerCase().replace(/[\s_-]+/g, '-') || 'song';
}

// [[{ notes, swaras }]] per bar, from the pattern's | bar lines (rests left out; a chord as (C E G))
export function bars(song) {
  return song.pattern.split('|').map(text => parseSong(text).events.map(ev => {
    const names = ev.notes.map(n => sharp(n.name) + mark(n.oct));
    const swaras = ev.notes.map(n => SWARA_BY_SEMITONE[n.semitone] + mark(n.oct));
    return ev.notes.length > 1
      ? { note: `(${names.join(' ')})`, swara: `(${swaras.join(' ')})` }
      : { note: names[0], swara: swaras[0] };
  })).filter(bar => bar.length);
}

export function videoTitle(song) {
  const c = song.credits ?? {};
  return [`${songName(song)} Piano Notes`, versionOf(song), c.film, c.music ?? c.artist].filter(Boolean).join(' | ');
}

// The two lines under the piano in a reel (the user, 2026-12-02): "<Song> Piano Notes", then
// the music director or artist (left out when the song has no credits), after its version if any,
// and for a film's song the film before it (the user, 2026-12-08): "Dream Version | Aawaara | Yuvan Shankar Raja".
// The reel caption's first line is these two joined.
export function reelLines(song) {
  const c = song.credits ?? {};
  const second = [versionOf(song), c.film, c.music ?? c.artist].filter(Boolean).join(' | ');
  return [`${songName(song)} Piano Notes`, second].filter(Boolean);
}

// "Tamil: Po Nee Po (Moonu)", for the credit line
const tamilCredit = c => c.tamil && `Tamil: ${[c.tamil.song, c.tamil.film && `(${c.tamil.film})`].filter(Boolean).join(' ')}`;
const tamilHashtags = c => [c.tamil?.song && hashtag(c.tamil.song), c.tamil?.film && hashtag(c.tamil.film)].filter(Boolean);

export function videoDescription(song) {
  const c = song.credits ?? {};
  const name = songName(song);
  const b = bars(song);
  const by = c.film
    ? ` from ${c.film}${c.music ? ` (music by ${c.music})` : ''}`
    : c.artist ? ` by ${c.artist}` : c.music ? ` by ${c.music}` : '';
  const up = /[A-G]#?\+/.test(song.pattern), down = /[A-G]#?-/.test(song.pattern);
  const octaves = [up && "' = the octave above", down && ', = the octave below'].filter(Boolean).join(', ');

  const lines = [
    `${[name, versionOf(song)].filter(Boolean).join(' | ')}${by}, right-hand melody on piano with falling notes.`,
    'Each key shows its note name and swara (Sa = C), so you can play along.',
    '',
    [song.scale && `Key: ${song.scale}`, song.bpm && `Tempo: ${song.bpm} BPM`].filter(Boolean).join(' · '),
    ...(octaves ? [octaves] : []),
    '',
    'NOTES (one line per bar)',
    ...b.map((bar, i) => `${i + 1}. ${bar.map(e => e.note).join(' ')}`),
    '',
    'SWARAS (Sa = C, as on the keys)',
    ...b.map((bar, i) => `${i + 1}. ${bar.map(e => e.swara).join(' ')}`),
    '',
    ...(song.bpm >= 140 ? ["Tip: it's fast, so start at half speed.", ''] : []),
  ];
  const credits = [
    `Song: ${c.song ?? name}`,
    c.artist && `Artist: ${c.artist}`,
    c.film && `Film: ${c.film}${c.year ? ` (${c.year})` : ''}`,
    c.album && `Album: ${c.album}${c.year && !c.film ? ` (${c.year})` : ''}`,
    c.music && `Music: ${c.music}`,
    c.lyrics && `Lyrics: ${c.lyrics}`,
    tamilCredit(c),
  ].filter(Boolean);
  if (song.credits) lines.push(credits.join(' · '));
  lines.push('This is a piano melody cover. All rights to the original song belong to its owners.', '');
  lines.push(videoHashtags(song).join(' '));
  return lines.join('\n');
}

const maker = c => (c.music ?? c.artist)?.split(' ft.')[0];
const hashtag = s => '#' + s.normalize('NFKD').replace(/[^\w\s]/g, '').replace(/\s+(\w)/g, (_, ch) => ch.toUpperCase()).replace(/\s/g, '');

// Hashtags for the end of the description. YouTube shows the first three above the
// title, so the song comes first. A film with no letter in its name ("3") becomes #3Movie
// (the user, 2026-12-08: every film's song tags its film and music director); any other tag with no letter is left out.
export function videoHashtags(song) {
  const c = song.credits ?? {};
  const name = c.song ?? songName(song);
  const tags = [hashtag(name), hashtag(name + ' Piano'), c.film && hashtag(/[A-Za-z]/.test(c.film) ? c.film : `${c.film} Movie`), ...tamilHashtags(c), maker(c) && hashtag(maker(c)),
    '#PianoNotes', '#PianoTutorial', '#FallingNotes', '#EasyPiano'];
  return [...new Set(tags.filter(t => t && /[A-Za-z]/.test(t)))];
}

// Search tags for YouTube's Tags field (500 characters in all): what people type to find the song
export function videoTags(song) {
  const c = song.credits ?? {};
  const plain = s => s.normalize('NFKD').replace(/[^\w\s]/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  const name = plain(c.song ?? songName(song));
  const film = c.film && /[A-Za-z]/.test(c.film) ? plain(c.film) : null;
  const by = maker(c) && plain(maker(c));
  const all = [
    `${name} piano notes`, `${name} piano`, `${name} piano tutorial`, `${name} notes`, `${name} swaras`,
    `${name} keyboard notes`, `${name} easy piano`,
    film && `${film} songs piano`, film && `${name} ${film}`,
    c.tamil?.song && `${plain(c.tamil.song)} piano notes`, c.tamil?.song && `${plain(c.tamil.song)} piano`,
    c.tamil?.film && `${plain(c.tamil.film)} songs piano`,
    by && `${by} piano`, by && `${name} ${by}`,
    'piano notes', 'falling notes', 'easy piano tutorial', 'piano swaras',
  ].filter(Boolean);
  const out = [];
  for (const t of new Set(all)) if ([...out, t].join(',').length <= 500) out.push(t);
  return out;
}

// The Instagram reel caption (the user, 2026-12-02), saved by "Generate reel" as
// videos/<slug>/instagram_reel_text.txt to paste as is. Instagram allows 2,200 characters: a long
// song drops its swaras block, then its last bars, to fit. No YouTube line (the user, 2026-12-02).
export const REEL_CAPTION_MAX = 2200;
// The reel's hashtags after the song's own (the user, 2026-12-08): for the page's aim, helping
// people learning piano find the notes of any song. Learners first, then notes, then the format.
// Instagram counts at most 30 hashtags; REEL_HASHTAGS_MAX keeps every caption under that.
export const REEL_HASHTAGS = [
  '#PianoNotes', '#LearnPiano', '#PianoTutorial', '#PianoForBeginners', '#BeginnerPiano', '#EasyPiano',
  '#HowToPlayPiano', '#PianoLessons', '#PianoPractice', '#SongNotes', '#KeyboardNotes', '#PianoSheetMusic',
  '#Swaras', '#SaReGaMa', '#FallingNotes', '#PianoCover', '#PianoReels',
];
export const REEL_HASHTAGS_MAX = 30;
export function reelCaption(song) {
  const c = song.credits ?? {};
  const b = bars(song);
  const up = /[A-G]#?\+/.test(song.pattern), down = /[A-G]#?-/.test(song.pattern);
  const octaves = [up && "' = the octave above", down && ', = the octave below'].filter(Boolean).join(', ');
  const credits = [
    `Song: ${c.song ?? songName(song)}`,
    c.artist && `Artist: ${c.artist}`,
    c.film && `Film: ${c.film}${c.year ? ` (${c.year})` : ''}`,
    c.album && `Album: ${c.album}${c.year && !c.film ? ` (${c.year})` : ''}`,
    c.music && `Music: ${c.music}`,
    tamilCredit(c),
  ].filter(Boolean).join(' · ');
  const tags = [...new Set([...videoHashtags(song).slice(0, 4 + tamilHashtags(c).length),
    ...(/\bBGM\b/.test(song.title) ? ['#BGMPiano'] : []), ...REEL_HASHTAGS])].slice(0, REEL_HASHTAGS_MAX);
  const block = (title, key, upTo) => [title, ...b.slice(0, upTo).map((bar, i) => `${i + 1}. ${bar.map(e => e[key]).join(' ')}`),
    ...(upTo < b.length ? ['…'] : [])];
  const build = (swaras, upTo) => [
    `${reelLines(song).join(' | ')} 🎹`,
    '',
    'Right-hand melody with note names and swaras (Sa = C). Save it to play along later!',
    '',
    [song.scale && `Key: ${song.scale}`, song.bpm && `${song.bpm} BPM`].filter(Boolean).join(' · '),
    ...(octaves ? [octaves] : []),
    '',
    ...block('🎼 NOTES', 'note', upTo),
    ...(swaras ? ['', ...block('🎶 SWARAS', 'swara', upTo)] : []),
    '',
    '💬 Comment the song you want next!',
    '',
    ...(song.credits ? [credits] : []),
    'Piano melody cover. All rights to the original song belong to its owners.',
    '',
    tags.join(' '),
  ].join('\n');
  for (const swaras of [true, false]) {
    for (let upTo = b.length; upTo > 0; upTo--) {
      const text = build(swaras, upTo);
      if (text.length <= REEL_CAPTION_MAX && (swaras ? upTo === b.length : true)) return text;
      if (swaras) break; // with swaras only the whole song; otherwise drop the swaras first
    }
  }
  return build(false, 1).slice(0, REEL_CAPTION_MAX);
}

// The whole .txt saved next to the video
export const videoInfoText = song =>
  `TITLE\n${videoTitle(song)}\n\nDESCRIPTION\n${videoDescription(song)}\n\nTAGS\n${videoTags(song).join(', ')}\n`;
