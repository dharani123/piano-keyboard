// YouTube title and description for a song's falling-notes video, written next to
// the MP4 by "Make video" as <slug>.txt (TITLE, then DESCRIPTION).
// Title (the user, 2026-11-22): "<Song> Piano Notes | <music director or artist> | <film>"; for a
// film's song the film comes first (the user, 2026-12-08): "<Song> Piano Notes | <film> | <music director>".
// The description lists the decoded notes and swaras bar by bar (Sa = C, like the
// key labels in the video). Credits come from the song's `credits` in library.js:
//   { music, artist, film, album, year, lyrics, song, tamil, telugu }  (all optional)
// `tamil` = { song, film }: the Tamil names of a Telugu song (only the film for a BGM), or `telugu`,
// the Telugu names of a Tamil one, so its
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

// The song's name without "(piano melody)" and similar, or a "Piano Notes" of its own (titles add it)
export const songName = song => song.title.replace(/\s*(\((piano melody|opening)\)|\bPiano Notes)\s*$/i, '');

// A song in two languages goes by both names, the Telugu one first (the user, 2026-12-24):
// "Pela Pela / Pala Pala", films "Veedokkade / Ayan"; names that are the same appear once.
// Its own title and film are in one language, `credits.tamil` or `credits.telugu` has the other.
function twoNames(song) {
  const c = song.credits ?? {};
  const own = { song: songName(song), film: c.film };
  return c.telugu ? [c.telugu, own] : [own, c.tamil ?? {}];
}
const both = (song, key) => [...new Set(twoNames(song).map(n => n[key]).filter(Boolean))].join(' / ');
// Each name with its own film, "Pela Pela (Veedokkade) / Pala Pala (Ayan)", for titles. Null for a
// song in one language, or when both films have the same name (24).
function namesWithFilms(song) {
  const names = twoNames(song);
  if (names.some(n => !n.song || !n.film) || names[0].film === names[1].film) return null;
  return names.map(n => `${n.song} (${n.film})`).join(' / ');
}
// The song's title in the app's list and heading: both names for a song in two languages, with
// "Piano Notes" after them when its own title ends so (the user, 2026-12-29)
export const appTitle = song => ((song.credits?.tamil ?? song.credits?.telugu)?.song
  ? (namesWithFilms(song) ?? both(song, 'song')) + (/\bPiano Notes\s*$/i.test(song.title) ? ' Piano Notes' : '')
  : song.title);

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

function titleParts(song) {
  const c = song.credits ?? {};
  const names = namesWithFilms(song);
  return [`${names ?? both(song, 'song')} Piano Notes`, versionOf(song), !names && both(song, 'film'), c.music ?? c.artist].filter(Boolean);
}
// YouTube allows 100 characters: two long names with their films leave the composer out
export const TITLE_MAX = 100;
export function videoTitle(song) {
  const parts = titleParts(song);
  const full = parts.join(' | ');
  return full.length > TITLE_MAX && parts.length > 1 ? parts.slice(0, -1).join(' | ') : full;
}

// The two lines under the piano in a reel (the user, 2026-12-02): "<Song> Piano Notes", then
// the music director or artist (left out when the song has no credits), after its version if any,
// and for a film's song the film before it (the user, 2026-12-08): "Dream Version | Aawaara | Yuvan Shankar Raja".
// A song in two languages has both names on each line (the user, 2026-12-24): "Pela Pela / Pala Pala
// Piano Notes", then "Veedokkade / Ayan | Harris Jayaraj". The caption's first line is the
// whole title (titleParts).
export function reelLines(song) {
  const c = song.credits ?? {};
  const second = [versionOf(song), both(song, 'film'), c.music ?? c.artist].filter(Boolean).join(' | ');
  return [`${both(song, 'song')} Piano Notes`, second].filter(Boolean);
}

// "Tamil: Po Nee Po (Moonu)", or only the film for a BGM: "Tamil: Paiya", for the credit line
const otherOf = c => c.tamil ?? c.telugu;
const otherCredit = c => otherOf(c) && `${c.tamil ? 'Tamil' : 'Telugu'}: ${otherOf(c).song ? [otherOf(c).song, otherOf(c).film && `(${otherOf(c).film})`].filter(Boolean).join(' ') : otherOf(c).film}`;
const otherHashtags = c => [otherOf(c)?.song, otherOf(c)?.film].filter(Boolean).map(hashtag);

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
    otherCredit(c),
  ].filter(Boolean);
  if (song.credits) lines.push(credits.join(' · '));
  lines.push('This is a piano melody cover. All rights to the original song belong to its owners.', '');
  lines.push(videoHashtags(song).join(' '));
  return lines.join('\n');
}

const maker = c => (c.music ?? c.artist)?.split(' ft.')[0];
const hashtag = s => '#' + s.normalize('NFKD').replace(/[^\w\s]/g, '').replace(/\s+(\w)/g, (_, ch) => ch.toUpperCase()).replace(/\s/g, '');
const filmTag = film => film && hashtag(/[A-Za-z]/.test(film) ? film : `${film} Movie`);

// Hashtags for the end of the description. YouTube shows the first three above the
// title, so the song comes first. A film with no letter in its name ("3") becomes #3Movie
// (the user, 2026-12-08: every film's song tags its film and music director); any other tag with no letter is left out.
export function videoHashtags(song) {
  const c = song.credits ?? {};
  const name = c.song ?? songName(song);
  const tags = [hashtag(name), hashtag(name + ' Piano'), filmTag(c.film), ...otherHashtags(c), maker(c) && hashtag(maker(c)),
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
    otherOf(c)?.song && `${plain(otherOf(c).song)} piano notes`, otherOf(c)?.song && `${plain(otherOf(c).song)} piano`,
    otherOf(c)?.film && `${plain(otherOf(c).film)} songs piano`,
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
// Instagram allows only 5 hashtags now (the user, 2026-12-24; it was 30, and captions had about 23),
// so the most important come first: the song (by both its names), the film, the music director or
// artist, then these for people learning piano, as far as there is room.
export const REEL_HASHTAGS = ['#PianoNotes', '#LearnPiano', '#PianoTutorial', '#EasyPiano'];
export const REEL_HASHTAGS_MAX = 5;
export function reelHashtags(song) {
  const c = song.credits ?? {};
  const other = otherOf(c);
  const tags = [hashtag(c.song ?? songName(song)), other?.song && hashtag(other.song), filmTag(c.film),
    !other?.song && filmTag(other?.film), maker(c) && hashtag(maker(c)), ...REEL_HASHTAGS];
  return [...new Set(tags.filter(t => t && /[A-Za-z]/.test(t)))].slice(0, REEL_HASHTAGS_MAX);
}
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
    otherCredit(c),
  ].filter(Boolean).join(' · ');
  const block = (title, key, upTo) => [title, ...b.slice(0, upTo).map((bar, i) => `${i + 1}. ${bar.map(e => e[key]).join(' ')}`),
    ...(upTo < b.length ? ['…'] : [])];
  const build = (swaras, upTo) => [
    `${titleParts(song).join(' | ')} 🎹`,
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
    reelHashtags(song).join(' '),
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
