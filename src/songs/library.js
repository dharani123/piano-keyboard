import { parseSong } from './parse.js';

// Melody only (no bass), written to fit the on-screen keys, C to high F.
// All are old public-domain tunes except "Less Than Zero", which is a chord
// track only (the chords found in the user's tutorial recording, not its melody).
// "Decoded songs" are melodies the user transcribed from their own recordings
// (sheet music made with an online transcriber), kept for their own practice.
// Each decoded song names its `scale`, one of the Scales tab's 24 (scales/curriculum.js).
const RAW = [
  {
    id: 'hot-cross-buns',
    title: 'Hot Cross Buns',
    level: 'Easy',
    bpm: 80,
    pattern: 'E D C/2 | E D C/2 | C/0.5 C/0.5 C/0.5 C/0.5 D/0.5 D/0.5 D/0.5 D/0.5 | E D C/2',
  },
  {
    id: 'rain-rain',
    title: 'Rain, Rain, Go Away',
    level: 'Easy',
    bpm: 90,
    hint: 'Only three notes: G, E and A (Pa, Ga, Da). Listen for the little hill G → E → G and the lift up to A.',
    pattern: 'G E G/0.5 G/0.5 E | G/0.5 G/0.5 E/0.5 E/0.5 A/0.5 A/0.5 G | G/0.5 G/0.5 E/0.5 E/0.5 A/0.5 A/0.5 G | G E G/0.5 G/0.5 E',
  },
  {
    id: 'three-blind-mice',
    title: 'Three Blind Mice',
    level: 'Easy',
    bpm: 100,
    hint: 'Built from sets of three: "Three blind mice" is E D C (Ga Ri Sa) going down, "see how they run" is G F E (Pa Ma Ga). The middle part climbs up to high C.',
    pattern: `E/1.5 D/1.5 | C/3 | E/1.5 D/1.5 | C/3 | G/1.5 F F/0.5 | E/3 | G/1.5 F F/0.5 | E/2.5 G/0.5 |
              C+ C+/0.5 B/0.5 A/0.5 B/0.5 | C+ G/0.5 G G/0.5 | C+/0.5 C+/0.5 C+/0.5 B/0.5 A/0.5 B/0.5 | C+ G/0.5 G G/0.5 |
              C+/0.5 C+/0.5 C+/0.5 B/0.5 A/0.5 B/0.5 | C+ G/0.5 G F/0.5 | E/1.5 D/1.5 | C/3`,
  },
  {
    id: 'mary',
    title: 'Mary Had a Little Lamb',
    level: 'Easy',
    bpm: 100,
    pattern: 'E D C D | E E E/2 | D D D/2 | E G G/2 | E D C D | E E E E | D D E D | C/4',
  },
  {
    id: 'au-clair',
    title: 'Au Clair de la Lune',
    level: 'Easy',
    bpm: 100,
    pattern: 'C C C D | E/2 D/2 | C E D D | C/4 | C C C D | E/2 D/2 | C E D D | C/4',
  },
  {
    id: 'twinkle',
    title: 'Twinkle Twinkle Little Star',
    level: 'Easy',
    bpm: 90,
    pattern: `C C G G | A A G/2 | F F E E | D D C/2 | G G F F | E E D/2 | G G F F | E E D/2 |
              C C G G | A A G/2 | F F E E | D D C/2`,
  },
  {
    id: 'lightly-row',
    title: 'Lightly Row',
    level: 'Easy',
    bpm: 110,
    pattern: `G E E/2 | F D D/2 | C D E F | G G G/2 | G E E/2 | F D D/2 | C E G G | C/4 |
              D D D D | D E F/2 | E E E E | E F G/2 | G E E/2 | F D D/2 | C E G G | C/4`,
  },
  {
    id: 'ode',
    title: 'Ode to Joy',
    level: 'Medium',
    bpm: 100,
    // the low G at the end of the middle part is moved up an octave
    pattern: `E E F G | G F E D | C C D E | E/1.5 D/0.5 D/2 | E E F G | G F E D | C C D E | D/1.5 C/0.5 C/2 |
              D D E C | D E/0.5 F/0.5 E C | D E/0.5 F/0.5 E D | C D G/2 |
              E E F G | G F E D | C C D E | D/1.5 C/0.5 C/2`,
  },
  {
    id: 'london-bridge',
    title: 'London Bridge',
    level: 'Medium',
    bpm: 110,
    pattern: 'G/1.5 A/0.5 G F | E F G/2 | D E F/2 | E F G/2 | G/1.5 A/0.5 G F | E F G/2 | D/2 G/2 | E C/3',
  },
  {
    id: 'frere-jacques',
    title: 'Frère Jacques',
    level: 'Medium',
    bpm: 110,
    // in G so it stays on the white keys and above middle C
    pattern: `G A B G | G A B G | B C+ D+/2 | B C+ D+/2 |
              D+/0.5 E+/0.5 D+/0.5 C+/0.5 B G | D+/0.5 E+/0.5 D+/0.5 C+/0.5 B G | G D G/2 | G D G/2`,
  },
  {
    id: 'old-macdonald',
    title: 'Old MacDonald',
    level: 'Medium',
    bpm: 110,
    // in G so it stays on the white keys and above middle C
    pattern: `G G G D | E E D/2 | B B A A | G/3 D | G G G D | E E D/2 | B B A A | G/3 D/0.5 D/0.5 |
              G G G D/0.5 D/0.5 | G G G/2 | G/0.5 G/0.5 G G/0.5 G/0.5 G | G/0.5 G/0.5 G/0.5 G/0.5 G G |
              G G G D | E E D/2 | B B A A | G/4`,
  },
  {
    id: 'row-boat',
    title: 'Row, Row, Row Your Boat',
    level: 'Medium',
    bpm: 90,
    pattern: `C/1.5 C/1.5 | C D/0.5 E/1.5 | E D/0.5 E F/0.5 | G/3 |
              C+/0.5 C+/0.5 C+/0.5 G/0.5 G/0.5 G/0.5 E/0.5 E/0.5 E/0.5 C/0.5 C/0.5 C/0.5 | G F/0.5 E D/0.5 | C/3`,
  },
  {
    id: 'saints',
    title: 'When the Saints Go Marching In',
    level: 'Medium',
    bpm: 120,
    pattern: `r C E F | G/4 | r C E F | G/4 | r C E F | G/2 E/2 | C/2 E/2 | D/4 |
              r E E D | C/3 C | E/2 G/1.5 G/0.5 | F/4 | r E F G | E/2 C/2 | D/4 | C/4`,
  },
  {
    id: 'jingle',
    title: 'Jingle Bells',
    level: 'Medium',
    bpm: 500,
    pattern: `E E E/2 | E E E/2 | E G C/1.5 D/0.5 | E/4 | F F F/1.5 F/0.5 | F E E E/0.5 E/0.5 | E D D E | D/2 G/2 |
              E E E/2 | E E E/2 | E G C/1.5 D/0.5 | E/4 | F F F F | F E E E/0.5 E/0.5 | G G F D | C/4`,
  },
  {
    id: 'birthday',
    title: 'Happy Birthday',
    level: 'Medium',
    bpm: 100,
    // in F so the whole tune sits between middle C and high C; one black key, A♯ (I)
    pattern: `C/0.75 C/0.25 D C F E/2 | C/0.75 C/0.25 D C G F/2 |
              C/0.75 C/0.25 C+ A F E D/2 | A#/0.75 A#/0.25 A F G F/2`,
  },
  {
    id: 'fur-elise',
    title: 'Für Elise (opening)',
    level: 'Hard',
    bpm: 100,
    hint: "Beethoven, in A minor. The E–D♯ wiggle is the keys ' and [ (high E, high D♯). Keep it light and even, and start at a slower speed.",
    pattern: `E+/0.5 D#+/0.5 | E+/0.5 D#+/0.5 E+/0.5 B/0.5 D+/0.5 C+/0.5 | A/1 r/0.5 C/0.5 E/0.5 A/0.5 |
              B/1 r/0.5 E/0.5 G#/0.5 B/0.5 | C+/1 r/0.5 E/0.5 E+/0.5 D#+/0.5 |
              E+/0.5 D#+/0.5 E+/0.5 B/0.5 D+/0.5 C+/0.5 | A/1 r/0.5 C/0.5 E/0.5 A/0.5 |
              B/1 r/0.5 E/0.5 C+/0.5 B/0.5 | A/2`,
  },
  {
    id: 'greensleeves',
    title: 'Greensleeves (verse)',
    level: 'Hard',
    bpm: 120,
    hint: 'A minor in 3/4, with dotted rhythms. G♯ (key U) is the leading note that pulls up to A.',
    pattern: `A | C+/2 D+ | E+/1.5 F+/0.5 E+ | D+/2 B | G/1.5 A/0.5 B | C+/2 A | A/1.5 G#/0.5 A | B/2 G# | E/2 A |
              C+/2 D+ | E+/1.5 F+/0.5 E+ | D+/2 B | G/1.5 A/0.5 B | C+/1.5 B/0.5 A | G#/1.5 F#/0.5 G# | A/3`,
  },
  {
    id: 'less-than-zero',
    title: 'Less Than Zero (chords)',
    level: 'Chords',
    bpm: 136,
    chords: true,
    // C F loop, then C F C F Am Em G; every chord lasts 2 bars (G lasts 4)
    pattern: `C,E,G/8 F,A,C+/8 C,E,G/8 F,A,C+/8 | C,E,G/8 F,A,C+/8 C,E,G/8 F,A,C+/8 |
              C,E,G/8 F,A,C+/8 C,E,G/8 F,A,C+/8 | A,C+,E+/8 E,G,B/8 G,B,D+/16 |
              C,E,G/8 F,A,C+/8 C,E,G/8 F,A,C+/8 | C,E,G/8 F,A,C+/8 C,E,G/8 F,A,C+/8 |
              C,E,G/8 F,A,C+/8 C,E,G/8 F,A,C+/8 | A,C+,E+/8 E,G,B/8 G,B,D+/16 | C,E,G/8 F,A,C+/8`,
  },
  {
    id: 'tere-bina',
    credits: { music: 'A. R. Rahman', film: 'Guru', year: 2007 }, // for the YouTube title and description (src/video/description.js)
    title: 'Tere Bina (piano melody)',
    level: 'Decoded songs',
    bpm: 75,
    decoded: true,
    scale: 'F♯ minor',
    // the tune climbs to A5, so the keys slide two places for this song (row = D4…A5)
    layout: -2,
    hint: "Right-hand melody from your Songscription sheet, in F♯ minor. The keys slide two places for this song (E is on S, A on G, high C♯ on I, high A on Enter). It has fast runs, so start with Listen & play at 50%.",
    // Right hand only, from the user's Songscription sheet of A. R. Rahman's
    // "Tere Bina" (Guru), F# minor; tied notes joined. The two C#4s in bar 1
    // are raised an octave (C#+) because the high layout starts at D4.
    // (user's edit: the opening five A's are replaced by the E A G# A phrase,
    // same note lengths, with a short rest first to fill their 2.75 beats)
    pattern: `r/0.75 E/0.5 A/0.5 G#/0.25 A/0.75 |
              E/0.5 A/0.5 G#/0.25 A/0.75 C#+/0.5 B/0.5 A/0.125 G#/0.125 |
              F#/2 r/0.75 F#/0.5 G#/0.5 A/0.25 |
              C#+/0.75 F#/0.5 G#/0.5 A/0.25 D+/0.75 G#/0.5 A/0.5 C#+/0.25 |
              E+/0.75 G#/0.5 A/0.5 C#+/0.25 F#+/1 F+/0.5 F#+/0.25 G#+/0.25 |
              A+/0.75 C#+/0.5 A+/0.5 C#+/0.25 G#+/0.5 B/0.25 F#+/1 B/0.25 |
              E+/0.75 D+/0.5 C#+/0.5 B/0.25 A/0.25 B/0.25 C#+/1.5 |
              C#+/0.5 C#+/0.5 C#+/0.5 C#+/0.5 C#+/0.5 C#+/0.5 C#+/0.75 B/0.25 |
              A/0.5 A/0.5`,
  },
  {
    id: 'namo-namo-ji-shankara',
    credits: { song: 'Namo Namo', music: 'Amit Trivedi', film: 'Kedarnath', year: 2018, lyrics: 'Amitabh Bhattacharya' }, // for the YouTube title and description (src/video/description.js)
    title: 'Namo Namo Ji Shankara (piano melody)',
    level: 'Decoded songs',
    bpm: 180,
    decoded: true,
    scale: 'E major',
    hint: "Right-hand melody merged from your two Songscription sheets, in E major: keys E F Y U J K (C♯ E F♯ G♯ A B). It lives on F♯ and G♯ (Y and U), so keep those two fingers ready. At 180 BPM the beats go by fast, so start at 50–75%.",
    // Right hand only, merged from two Songscription sheets of "Namo Namo" (Kedarnath),
    // E major, q = 180. Opening (5 bars of 6/8) from the second sheet (first 15 s),
    // which caught the held G#s the first sheet missed (its B A G# pickup left out at
    // the user's request, rest kept so the timing stays; the empty bar after C# E F#
    // filled with another G#/2.5 F#/0.5 at the user's request);
    // the rest from the first sheet (6/4 bars; its start matches sheet 2 bars 6-14).
    // Chords: F#m B E G#m7 F#m7/E A B E/B G#m7 F#m7/E ... A/E B. Tied notes joined.
    pattern: `r/1.5 C#/0.5 E/0.5 F#/0.5 | G#/2.5 F#/0.5 | G#/2.5 F#/0.5 | G#/2.5 F#/0.5 |
              G# F#/0.5 F# E/0.5 F#/2.5 E/0.5 | F#/2.5 E/0.5 F#/2.5 G#/0.5 |
              F#/0.5 G#/0.5 G#/0.5 F# E/0.5 G#/2.5 B/0.5 | G#/2.5 B/0.5 G#/2.5 G#/0.5 |
              F#/0.5 G#/0.5 G#/0.5 F# E/0.5 E F#/0.5 F# F#/0.5 | F# E/0.5 G# E/0.5 E/6 C# F#/1.5 F#/0.5 |
              F# E/0.5 G# E/0.5 E/3 | F#/3 E F#/0.5 G#/1.5`,
  },
  {
    id: 'blinding-lights',
    credits: { artist: 'The Weeknd', album: 'After Hours', year: 2020 }, // for the YouTube title and description (src/video/description.js)
    title: 'Blinding Lights (piano melody)',
    level: 'Decoded songs',
    bpm: 171,
    decoded: true,
    scale: 'F minor',
    hint: "The opening riff from your Songscription sheet, right hand only, an octave lower so it fits: keys S R G H I (C E♭ F G B♭). F (G) is home, so keep a finger there. At 171 BPM the beats go by fast, so start at 50–75%.",
    // Right hand only, from the user's Songscription sheet of The Weeknd's "Blinding Lights",
    // q = 171, 4/4, 7 bars. Written an octave lower: the sheet runs C5 to B♭5, above the top key.
    // Tied notes joined. The closing F D B♭ chord takes its top note, F, as in other decoded songs.
    // Chords: Fm | | Cm | | E♭ | | B♭/F
    pattern: `F/2 F/1.5 D#/0.5 |
              F/0.5 G C D#/1.5 |
              F/2 F/1.5 D#/0.5 |
              F/0.5 G C D#/1.5 |
              A#/0.5 G F D#/1.5 |
              A#/0.5 G F D# F/4.5`,
  },
  {
    id: 'pink-panther',
    credits: { music: 'Henry Mancini' }, // for the YouTube title and description (src/video/description.js)
    title: 'Pink Panther Theme (opening)',
    level: 'Decoded songs',
    bpm: 116,
    decoded: true,
    scale: 'E minor',
    // the tune creeps up by half steps (D♯→E, F♯→G), notes outside E minor on purpose
    chromatic: true,
    hint: "The sneaky opening, in E minor. It starts with two half steps up: R→F (D♯ E), then Y→H (F♯ G). Then H L K (G, high C, B), F H K (E G B), the long I (B♭), and J H F D F (A G E D E) to finish. Hum the half steps along with it.",
    // Henry Mancini's "The Pink Panther Theme" (1963), opening phrase only, melody from
    // memory (not a Songscription sheet), straight eighths. Kept for half-step practice.
    pattern: `r/0.5 D#/0.5 E/2 r/0.5 F#/0.5 G/2 |
              r/0.5 D#/0.5 E/0.5 F#/0.5 G/0.5 C+/0.5 B/0.5 E/0.5 G/0.5 B/0.5 A#/3 |
              A/0.5 G/0.5 E/0.5 D/0.5 E/4`,
  },
  {
    id: 'moonu-just-the-two-of-us',
    credits: { music: 'Anirudh Ravichander', film: '3 (Moonu)', year: 2012 }, // for the YouTube title and description (src/video/description.js)
    title: 'Moonu BGM: Just the Two of Us (piano melody)',
    level: 'Decoded songs',
    bpm: 101,
    decoded: true,
    scale: 'A minor',
    hint: "Right-hand melody from your two Songscription sheets, moved up to A minor, all white keys on the normal layout: H J K (G A B, Pa Da Ni), L ; ' Enter (high C D E F, Sa' Ri' Ga' Ma'). It keeps falling back to A (Da), and from bar 10 it circles A D D D C B. 101 BPM is gentle, so try 75% and then full speed.",
    // Right hand only, from the user's two Songscription sheets of the Moonu BGM "Just the two
    // of us" ("3 Bgm The piano n I"): 0-30 s (bars 1-13, q = 101) and 25-55 s (q = 99), which
    // overlap: the second sheet's bars 1-3 are the first's bars 11-13, so it joins at its bar 4
    // (bar 14 here). D minor (one flat), 4/4, 21 bars. Written an octave lower: the sheets run
    // G4 to B♭5. Top note of each chord; grace notes and trills left out; tied notes joined.
    // The last bar's quick run up to D6 and the 8va D is left out: it ends on the held D.
    // Bars 1 and 5: E G F is E F, the G (Pa) dropped and the F (Ma) held for both (the user, 2026-11-19).
    // The notes below C4 are left out too, for the default layout (the user, 2026-11-19): the G
    // ending bar 20 is a rest and the A C B♭ bar after it is dropped.
    // Transposed up 7 semitones, D minor to A minor (the user, 2026-11-26), so it now runs G4 to F5;
    // the notes and chords described above are the sheets' D minor ones. The last bar's held
    // note (A, D on the sheet) is left out too (the user, 2026-11-26): it ends on bar 20. (A recorded
    // ending was tried in its place the same day and reverted.) Then G A C A G, the last part of
    // that recording, added as the ending (the user, 2026-11-26): the G picks up at the end of bar 20.
    // Bar 7's quick C B A G run is bar 3 instead, B G B C (the user, 2026-11-26).
    // Bar 12's quick A B A G ending is A G in eighths, like bar 16 (the user, 2026-11-26).
    // Chords: Dm | Am7 | B♭maj7 | Gm7 Am7 | Dm | Am7 | B♭maj7 | Gm7 Am7 | Dm | Dm7/C | Gm | Am7 |
    //         Dm | Dm7/C | Gm | Am | Dm Am7 | Dm Am7 | Dm Am7 | Dm9 (the F Am/E bar dropped)
    pattern: `r/3 B/0.5 C+/0.5 |
              A/2 r/1 A/0.5 G/0.5 |
              B/1.5 G/1.5 B/0.5 C+/0.5 |
              A/2 r/1.5 G/0.5 |
              B/2 r/1 B/0.5 C+/0.5 |
              A/2 r/1 A/0.5 G/0.5 |
              B/1.5 G/1.5 B/0.5 C+/0.5 |
              A/2 r/1.5 G/0.5 |
              B/2 r/2 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 B/2 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 F+/0.5 E+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 B/2 |
              C+/0.5 A/0.5 C+/0.5 B/2.5 |
              C+/0.5 A/0.5 C+/0.5 B/2.5 |
              C+/0.5 A/0.5 C+/0.5 B/2 G/0.5 |
              A/0.5 C+/1 A/0.5 G/2`,
  },
  {
    id: 'nee-paata-madhuram',
    credits: { music: 'Anirudh Ravichander', film: '3', year: 2012, tamil: { song: 'Nee Paartha Vizhigal', film: 'Moonu' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Nee Paata Madhuram (piano melody)',
    level: 'Decoded songs',
    bpm: 115,
    decoded: true,
    scale: 'A minor',
    hint: "Right-hand melody from your Songscription sheet, in A minor, all white keys on the normal layout: F (E), H J K (G A B), L ; (high C D). Bars 1 to 8 rock J L J L K H (A C A C B G, Da Sa Da Sa Ni Pa). From bar 9 it turns into J ; L K J K J H (A D C B A B A G). Try 75% first.",
    // Right hand only, from the user's Songscription sheet of "3 (Telugu) - Nee Paata Madhuram"
    // (Anirudh), C major / A minor, 4/4, q = 115; the screenshot shows 14 bars. Bars 1 to 12 as
    // written (E4 to D5). The sheet then climbs to D6, too wide for any layout, so the 16th-note
    // run that ends bar 12 (C5 D5 E5 G5) and bars 13 and 14 sit an octave lower. Bars 13 and 14
    // then match bars 9 and 10.
    // Chords: Fmaj7 | Em7 | Dm7 | Cmaj7 | Fmaj7 | Em7 | Dm7 | Cmaj7 | Am | G/A | Am | Em7 | Dm7 | Em7
    pattern: `A/0.5 C+/0.5 A/0.5 C+/0.5 B/0.5 G/1.5 |
              A/0.5 C+/0.5 D+/1 C+/0.5 B/1.5 |
              A/0.5 C+/0.5 A/0.5 C+/0.5 B/0.5 G/1.5 |
              A/0.5 E/1.5 A/2 |
              A/0.5 C+/0.5 A/0.5 C+/0.5 B/0.5 G/1.5 |
              A/0.5 C+/0.5 D+/1 C+/0.5 B/1.5 |
              A/0.5 C+/0.5 A/0.5 C+/0.5 B/0.5 G/1.5 |
              A/0.5 E/1.5 A/2 |
              A/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 B/0.5 A/0.5 G/0.5 |
              A/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 B/1.5 |
              A/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 B/0.5 A/0.5 G/0.5 |
              A/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 B/0.5 C/0.25 D/0.25 E/0.25 G/0.25 |
              A/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 B/0.5 A/0.5 G/0.5 |
              A/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 B/1.5`,
  },
  {
    id: 'kannuladha',
    credits: { music: 'Anirudh Ravichander', film: '3', year: 2012, tamil: { song: 'Kannazhaga', film: 'Moonu' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Kannuladha (piano melody)',
    level: 'Decoded songs',
    bpm: 115,
    decoded: true,
    scale: 'A minor',
    hint: "Right-hand melody from your three Songscription sheets, moved up to A minor, on the normal layout: D F G H J K (C D E F G A B), L ; ' (high C D E), and two black keys, D♯ (ga) and G♯ (da). Bars 1 to 4 swing J F J J (A E A A, Da Ga Da Da). Bars 5 to 8 rock K J (B A, Ni Da), and from bar 9 it circles J ; ; ; L (A D D D C). The last part rocks J H (A G, Da Pa) with G♯ between them. Try 75% first.",
    // Right hand only, from the user's Songscription sheet of "3 (Telugu) - Kannuladha"
    // (Anirudh), G♯ minor (five sharps), 4/4, q = 115, 14 bars. Moved up a semitone to A minor
    // so it is all white keys. Bars 9 to 14 are written around G♯3 to D♯4 on the sheet; they sit
    // an octave higher here so the whole song fits the normal layout (E4 to E5).
    // The quick E D 16ths in the A D D E D C bars are one D eighth, and the dotted G A in the
    // G A B C B B bars is two even eighths, and its B B is one B
    // of 2 beats. The D C ending bar 14 is one C of 1 beat. Bar 22's two Cs are one low C of 2 beats and
    // its closing B B A is an octave up. Bar 23's B D C is B and a
    // 2-beat C, like bar 27. Bar 26 is the same as bar 22,
    // bar 20 ends on one E half note, then an added 1.5-beat bar, E F D♯ (the sheet music draws it as its own short bar),
    // leads into bar 21 the way bar 21 leads into bar 22. Bar 33 ends G G G♯, like bar 29
    // (the user, 2026-12-05).
    // Bar 11 sits low on the sheet and was the hardest to read: check it by ear.
    // Then the user's second sheet (pickup + 14 bars, same key and tempo) and third sheet (pickup
    // + 14 bars, q = 114, played at 115), each a semitone up. The sheets overlap by about three
    // bars: sheet 2's bars 1 to 3 are sheet 1's bars 12 to 14 (D♯m7 G♯m F♯), and sheet 3's bars 1
    // to 3 are sheet 2's bars 12 to 14. Where they overlap the later sheet is kept (its notes sit
    // on the staff and read clearly), so: sheet 1 bars 1-11, sheet 2 bars 1-11, sheet 3 bars 1-14,
    // 36 bars. Each later sheet's pickup (the overlap's first beat) is left out.
    // Sheet 2 is at its own octave; its C𝄪 is D♯ here. (It went down to A3 and used layout 1 until
    // bar 22's low C B B A moved up an octave, the user, 2026-12-05.)
    // Sheet 3 climbs to G♯5 in its bars 2 to 4, past the layout's top E5, so the D♯ G♯ E C𝄪
    // notes there sit an octave lower. Its F𝄪 is G♯ here.
    // Chords (sheet 2): D♯m7 | G♯m | G♯m/F♯ | C♯m7 | D♯m7 | G♯m7 … (G♯m7 to its end)
    // Chords (sheet 3): G♯m/B … | C♯m7 | D♯m | G♯m | E | F♯ | C♯m | G♯m | E | F♯ | C♯m
    pattern: `A/1 E/0.5 A/0.5 A/2 |
              A/1 E/0.5 A/0.5 G/2 |
              A/1 E/0.5 A/0.5 A/2 |
              A/1 E/0.5 A/0.5 G/1 E/0.5 G/0.5 |
              B/1.5 A/0.5 B/1.5 A/0.5 |
              G/0.5 A/0.5 G/0.5 F/0.5 E/1 E/0.5 G/0.5 |
              B/1.5 A/0.5 B/1.5 A/0.5 |
              G/0.5 A/0.5 G/0.5 F/0.5 E/2 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 B/2 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 E+/0.5 E+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 B/2 |
              C+/0.5 A/0.5 C+/0.5 B/0.5 D/0.5 E/0.5 F/0.5 E/0.5 |
              C+/0.5 A/0.5 C+/0.5 B/2.5 |
              C+/0.5 A/0.5 C+/0.5 B/0.5 D/0.5 E/0.5 F/0.5 D/0.5 |
              E/0.5 G/1 F/0.5 E/2 |
              E/0.5 F/0.5 D#/0.5 |
              E/0.5 A/2 E/0.5 F/0.5 D#/0.5 |
              E/0.5 C/2 B/0.5 B/0.5 A/0.5 |
              B/0.5 C+/2 B/0.5 C+/0.5 A/0.5 |
              B/0.5 G/2 E/0.5 F/0.5 D#/0.5 |
              E/0.5 A/2 E/0.5 F/0.5 D#/0.5 |
              E/0.5 C/2 B/0.5 B/0.5 A/0.5 |
              B/0.5 C+/2 B/0.5 C+/0.5 A/0.5 |
              B/0.5 G/2 G/0.5 G/0.5 G#/0.5 |
              A/1 G#/0.5 A/1 G/0.5 A/0.5 G/0.5 |
              A/1 G/0.5 A/1 G/0.5 A/0.5 G/0.5 |
              A/1 C+/0.5 B/1 A/0.5 G/1 |
              F/1.5 E/1 G/0.5 G/0.5 G#/0.5 |
              A/1 G#/0.5 A/1 G/0.5 A/0.5 G/0.5 |
              A/1 G/0.5 A/1 G/0.5 A/0.5 G/0.5 |
              A/1 C+/0.5 B/1 A/0.5 G/1 |
              F/1.5 E/2 r/0.5`,
  },
  {
    id: 'eppudainna',
    // no credits yet: the sheet doesn't name the film or composer
    title: 'Eppudainna (piano melody)',
    level: 'Decoded songs',
    bpm: 93,
    decoded: true,
    scale: 'F minor',
    hint: "Right-hand melody from your Songscription sheet, in F minor (four flats), on the normal layout: R (E♭), G H (F G), U I (A♭ B♭), L (high C). Bars 2 to 8 keep coming back to U G, then climb R G H and hold H. Bar 9 ends the first part on a long G key (F). From bar 10 it jumps up G to L and walks down I L I H G. Try 75% first.",
    // Right hand only, from the user's Songscription sheet "Eppudainna", A♭ major / F minor, 4/4,
    // q = 93; the screenshot shows 12 bars, as written (E♭4 to C5). Tied notes joined (the G in
    // bars 2, 3, 6 and 7, the E♭ in bars 5 and 9). Flats as sharps: E♭ = D#, A♭ = G#, B♭ = A#.
    // Chords: E♭11 | Fm A♭maj7 | D♭maj9 E♭11 | Fm A♭maj7 | D♭maj9 E♭11 | Fm A♭maj7 |
    // D♭maj9 E♭11 | Fm A♭maj7 | D♭maj9 E♭11 | Fm | Fm | Fm
    pattern: `r/2 F/1.5 F/0.25 G/0.25 |
              G#/0.5 F/0.5 r/1 D#/0.25 F/0.25 G/1 F/0.25 G/0.25 |
              G#/0.5 F/0.5 r/1 D#/0.25 F/0.25 G/1 F/0.25 G/0.25 |
              G#/0.5 F/0.5 r/1 G#/0.5 F/0.5 r/1 |
              D#/0.5 F/0.25 D#/0.5 F/0.25 D#/0.25 F/0.25 G/1.5 F/0.25 G/0.25 |
              G#/0.5 F/0.5 r/1 D#/0.25 F/0.25 G/1 F/0.25 G/0.25 |
              G#/0.5 F/0.5 r/1 D#/0.25 F/0.25 G/1 F/0.25 G/0.25 |
              G#/0.5 F/0.5 r/1 G#/0.5 F/0.5 r/1 |
              D#/0.5 F/0.25 D#/0.5 F/0.25 D#/0.5 F/2 |
              r/0.25 F/0.25 F/0.25 C+/0.25 C+/0.5 C+/0.5 A#/0.5 C+/0.25 A#/0.25 G/0.5 F/0.5 |
              A#/0.5 C+/0.25 A#/0.25 G/0.5 F/0.5 F/0.5 G/0.5 F/0.25 G/0.75 |
              r/0.5 F/0.5 C+/0.5 C+/0.5 A#/0.25 A#/0.25 C+/0.25 A#/0.25 G/0.25 F/0.25 F/0.5`,
  },
  {
    id: 'manam-theme',
    credits: { music: 'Anup Rubens', film: 'Manam', year: 2014 }, // for the YouTube title and description (src/video/description.js)
    title: 'Manam Theme (piano melody)',
    level: 'Decoded songs',
    bpm: 70,
    decoded: true,
    scale: 'D minor',
    barBeats: 3, // 6/8: two groups of three eighths a bar
    layout: -2, // the row runs D4 to A5
    hint: "Right-hand melody from your Songscription sheet, in D minor. The keys slide two places for this song, so D is on A: F G (G A), Y (B♭), J K L (high C D E), ; ' Enter (high F G A). It is in 6/8: count 1-2-3 4-5-6. Bars 2 and 4 hold the high A, then climb K ; Enter; from bar 8 it walks down to a long G key (A). Try 75% first.",
    // Right hand only, from the user's Songscription sheet of the Manam theme, D minor (one flat),
    // 6/8 (3 beats a bar), q = 70, 10 bars, as written (G4 to A5), which fits layout -2.
    // Chords: (none) | Dm | Gm | Dm | Gm | Dm Am | Dm Am | Dm C | B♭ Gm | A7
    pattern: `r/2.5 A+/0.25 G+/0.25 |
              A+/1.5 D+/0.5 F+/0.5 A+/0.5 |
              G+/1.5 r/1 A+/0.25 G+/0.25 |
              A+/1.5 D+/0.5 F+/0.5 A+/0.5 |
              G+/1.5 r/1 D+/0.25 E+/0.25 |
              F+/1 A+/0.25 G+/0.25 E+/1 D+/0.25 E+/0.25 |
              F+/0.5 F+/0.5 A+/0.25 G+/0.25 E+/1 D+/0.25 E+/0.25 |
              F+/0.5 E+/0.5 D+/0.5 E+/0.5 D+/0.5 C+/0.5 |
              D+/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.75 G/0.25 |
              A/3`,
  },
  {
    id: 'arjun-reddy-sad-bgm',
    credits: { music: 'Harshavardhan Rameshwar', film: 'Arjun Reddy', year: 2017 }, // for the YouTube title and description (src/video/description.js)
    title: 'Arjun Reddy Sad BGM (piano melody)',
    level: 'Decoded songs',
    bpm: 109,
    decoded: true,
    scale: 'C major',
    hint: "Right-hand melody from your Songscription sheet, a semitone down in C major, all white keys on the normal layout: S (C, Sa), F G H J (E F G A, Ga Ma Pa Da), L (high C, Sa'). Each line goes L L J H, then a G H G H G H rocking run, then J J H, G G F and back down to S. Bars 9 to 16 repeat bars 1 to 8. Try 75% first.",
    // Right hand only, from the user's Songscription sheet "Arjun Reddy sad BGM in piano",
    // D♭ major (five flats), 3/4, q = 109, 16 bars: bars 9 to 16 repeat bars 1 to 8.
    // Moved a semitone down to C major (user, 2026-11-26), so C4 to C5, all white keys.
    // Chords (after the move): C | | | | F | | C (bars 1, 6, 8), the same again in bars 9 to 16
    pattern: `C+/1 C+/1.5 A/0.5 | G/3 |
              C+/1 C+/1.5 A/0.5 | G/3 |
              F/0.5 G/0.5 F/0.5 G/0.5 F/0.5 G/0.5 |
              A/1 A/1.5 G/0.5 | F/1 F/1.5 E/0.5 | C/3 |
              C+/1 C+/1.5 A/0.5 | G/3 |
              C+/1 C+/1.5 A/0.5 | G/3 |
              F/0.5 G/0.5 F/0.5 G/0.5 F/0.5 G/0.5 |
              A/1 A/1.5 G/0.5 | F/1 F/1.5 E/0.5 | C/3`,
  },
  {
    id: 'moonu-sad-emotional-bgm',
    credits: { music: 'Anirudh Ravichander', film: '3 (Moonu)', year: 2012 }, // for the YouTube title and description (src/video/description.js)
    title: 'Moonu Sad Emotional BGM (piano melody)',
    level: 'Decoded songs',
    bpm: 85,
    decoded: true,
    scale: 'A minor',
    hint: "Right-hand melody from your Songscription sheet, in A minor, all white keys on the normal layout: H J K (G A B, Pa Da Ni), L ; (high C D, Sa' Ri'), ' Enter (high E F, Ga' Ma'). From bar 9 it carries on with Just the Two of Us, moved up to start on B. It keeps coming back to J ' J J ' (A E A A E, Da Ga' Da Da Ga'), then ; L J K (D C A B, Ri' Sa' Da Ni). 85 BPM is gentle, so try full speed after one Listen.",
    // Right hand only, from the user's Songscription sheet "3 movie sad emotional Bgm | Moonu
    // movie bgm" (piano arrangement), A minor, 4/4, q = 85, 11 bars, as written (G4 to E5),
    // which fits the normal layout. Tied notes joined; staccato played as written lengths.
    // Shortened (user, 2026-11-26): the G pickup (bar 1) and bars 4-7 left out, so the opening
    // phrase plays twice (bars 2-3, then 8-9 leading into the ending), and the two-bar ending
    // (bars 10-11) plays twice: 8 bars. Bar 6 ends on a short B, so bar 7 starts B B like bars 5 and 6.
    // Then (the user, 2026-11-26) "Moonu BGM: Just the Two of Us" carries on from bar 9, exactly
    // as in its own entry but 7 semitones up (D minor to A minor) so it starts on B: 21 bars,
    // its notes G4 to F5. The whole song is 29 bars at this song's 85 BPM.
    // Its quick C B A G run (bar 15 here) is B G B C, as in its own entry (the user, 2026-11-26).
    // Bar 20's quick A B A G ending is A G in eighths, also as in its own entry.
    // Chords: Am | Dm Am/C G | Am | Dm Am/C G | F/A Am/E Em/G | F/A Am/E Em/D | F/A Am/E Em/G | F/A Am/E Em/D
    pattern: `A/0.5 E+/1 A/1.5 A/0.5 E+/0.5 | D+/1 C+/0.5 A/0.5 B/2 |
              A/0.5 E+/1 A/1.5 A/0.5 E+/0.5 | D+/1 C+/0.5 A/0.5 B/1.5 B/0.5 |
              B/0.5 C+/1 A/0.5 B/1 r/0.5 B/0.5 |
              B/0.5 C+/1 A/0.5 G/1 r/0.5 B/0.5 |
              B/0.5 C+/1 A/0.5 B/1 r/0.5 B/0.5 |
              B/0.5 C+/1 A/0.5 G/1 r/1 |
              r/3 B/0.5 C+/0.5 |
              A/2 r/1 A/0.5 G/0.5 |
              B/1.5 G/1.5 B/0.5 C+/0.5 |
              A/2 r/1.5 G/0.5 |
              B/2 r/1 B/0.5 C+/0.5 |
              A/2 r/1 A/0.5 G/0.5 |
              B/1.5 G/1.5 B/0.5 C+/0.5 |
              A/2 r/1.5 G/0.5 |
              B/2 r/2 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 B/2 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 F+/0.5 E+/0.5 D+/0.5 C+/0.5 B/0.5 C+/1 |
              A/0.5 D+/0.5 D+/0.5 D+/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 B/2 |
              C+/0.5 A/0.5 C+/0.5 B/2.5 |
              C+/0.5 A/0.5 C+/0.5 B/2.5 |
              C+/0.5 A/0.5 C+/0.5 B/2 r/0.5 |
              A/4`,
  },
  {
    id: 'oye-sad-emotional-bgm',
    credits: { music: 'Yuvan Shankar Raja', film: 'Oye', year: 2009 }, // for the YouTube title and description (src/video/description.js)
    title: 'Oye Sad Emotional BGM (piano melody)',
    level: 'Decoded songs',
    bpm: 80,
    decoded: true,
    scale: 'C major',
    // beats where two eighths are beamed off the beat (src/songs/sheet.js): the 2nd and 3rd
    // notes of bar 3 (Sa' Ni) and bar 4 (Ni Da), after their 0.875-beat first notes
    beams: [8.875, 12.875],
    hint: "Your melody from the Record tab, in C major, all white keys on the normal layout: S D F (C D E, Sa Ri Ga), G H J K (F G A B, Ma Pa Da Ni), L ; (high C D, Sa' Ri'). Bars 1 and 2 leap F up to L (E to high C) and turn K L. Bars 5 to 8 are one line played twice: D H G G F D, then H and down to S. 80 BPM is gentle, so try full speed.",
    // From the user's Record tab sheet (2026-11-27), 4/4, q = 80, 8 bars (C4 to D5), with the
    // user's timing by ear (2026-11-27): bars 3 and 4 open 0.875 + 0.5 + 0.5 beats (the 2nd and
    // 3rd beamed), bars 5 and 7 open 0.75 + 0.5 + 0.5 and end on a 1-beat Ri, and the last Pa is
    // 1 beat with Sa held 2. Many other lengths were tried and reverted; this is the final feel.
    pattern: `E/0.5 C+/0.5 B/0.5 C+/2 r/0.5 |
              E/0.5 C+/0.5 B/0.5 C+/1 D+/1 r/0.5 |
              C+/0.875 C+/0.5 B/0.5 A/1 A/1 r/0.125 |
              A/0.875 B/0.5 A/0.5 G/2 r/0.125 |
              D/0.75 G/0.5 F/0.5 F/1 E/1 D/1 |
              G/1 C/2 r/0.5 |
              D/0.75 G/0.5 F/0.5 F/1 E/1 D/1 |
              G/1 C/2 r/0.5`,
  },
  {
    id: 'oye-piano-bgm',
    credits: { music: 'Yuvan Shankar Raja', film: 'Oye', year: 2009 }, // for the YouTube title and description (src/video/description.js)
    title: 'Oye Piano BGM (piano melody)',
    level: 'Decoded songs',
    bpm: 138,
    decoded: true,
    scale: 'D♯ major',
    hint: "Right-hand melody from your Songscription sheet, an octave lower, in E♭ major on the normal layout: R (E♭, ga), G H (F G, Ma Pa), I (B♭, ni), L ; [ (high C D E♭, Sa' Ri' ga'), and S (C, Sa) in bar 10. Bars 1 to 7 keep circling [ ; [ I (E♭ D E♭ B♭) with a long I. From bar 7 it rocks H G H G (G F G F) and ends on a long R. At 138 BPM, start at 50 to 75%.",
    // Right hand only, from the user's Songscription sheet "oye telugu movie piano bgm", E♭ major,
    // 4/4, q = 138, 12 bars. Where two or three notes are played together, only the lowest is kept
    // (the user, 2026-11-27). Written an octave lower than the sheet (C5 to E♭6, so C4 to E♭5).
    // Tied notes joined (into the bar they start in). Bar 10's G6, tied from the chord before,
    // is no new key, so the lowest note there, C, holds on through it.
    // Flats as sharps: E♭ = D#, B♭ = A#.
    pattern: `r/3 D#+/0.5 D+/0.5 |
              D#+/1 A#/2 G/0.5 C+/1 |
              A#/1.5 r/0.5 A#/0.5 D#+/0.5 D+/0.5 |
              D#+/1 A#/2 G/0.5 C+/1 |
              A#/2 r/0.5 D#+/0.5 D+/0.5 |
              D#+/1 A#/2 G/0.5 C+/1 |
              A#/1.5 r/1 G/0.5 F/0.5 |
              G/1.5 F/0.5 G/1.5 F/0.5 |
              G/1.5 F/0.5 G/0.5 F/0.5 D#/0.5 F/0.5 |
              G/1 C/2 C/0.5 G/1 |
              F/2 r/0.5 D#/0.5 D/0.5 |
              D#/2 r/2`,
  },
  {
    id: 'my-sweet-lord',
    credits: { artist: 'Troye Sivan' }, // for the YouTube title and description (src/video/description.js)
    title: 'My Sweet Lord (piano melody)',
    level: 'Decoded songs',
    bpm: 123,
    decoded: true,
    scale: 'B major',
    layout: -2, // D4 to A5: the melody reaches high F♯
    hint: "Right-hand melody from your Songscription sheet, in B major. It runs from D♯ up to high G♯, so the song moves the keyboard to the D-to-A layout: W (D♯), S (E), R T (F♯ G♯), H (B), I (C♯), K (D), O L (D♯ E), ; (F), [ ] (high F♯ G♯). The opening hook is ] [ L [ (G♯ F♯ E F♯) falling to a long I (C♯). Bar 6 slips off the scale to ; and K (F and D). 123 BPM is gentle, so try 75% and then full speed.",
    // Right hand only, from the user's Songscription sheet of Troye Sivan's "My Sweet Lord"
    // (Official Audio), B major, 4/4, q = 123, 15 bars. Tied notes joined (into the bar they
    // start in). Bar 6's E♯ is written F and its ♮D as D. Two low notes are moved up an octave
    // so the song fits one layout (D4 to A5): bar 11's B3 pickup, and bar 15's D♯4 C♯4, which
    // then repeats bar 13 exactly.
    // Chords: B | C♯m | E | C♯m | E | Fm(♭5) | F♯m | B | F♯m | B | F♯m | B | F♯m | B
    pattern: `r G#+ F#+/0.5 E+ F#+/1 |
              E+/0.5 C#+/3 |
              r G#+ F#+/0.5 E+ F#+/1 |
              E+/0.5 C#+/0.5 B/0.5 C#+/0.5 E+/0.5 C#+ |
              r G#+ F#+/0.5 E+ G#+/1 |
              F+ D+/1 B D+/0.5 |
              C#+/2.5 B/0.5 G#/0.5 F#/8.5 |
              r E+/0.5 D#+/0.5 B/0.5 F#/0.5 E/0.5 D#/0.5 |
              B/0.5 F#/3.5 |
              B/1.5 E+/0.5 D#+/0.5 B/0.5 D#+/0.5 E+/0.5 |
              D#+/0.5 C#+/3.5 |
              B D#+/0.5 E+/0.5 D#+/0.5 B/0.5 F#/0.5 E/0.5 |
              D#+/0.5 C#+/3.5`,
  },
  {
    id: 'jealous-guy',
    credits: { artist: 'The Weeknd' }, // for the YouTube title and description (src/video/description.js)
    title: 'Jealous Guy (piano melody)',
    level: 'Decoded songs',
    bpm: 87,
    decoded: true,
    scale: 'F♯ major',
    layout: -1, // C4 to G5: the melody runs from low C♯ to high F♯
    hint: "Right-hand melody from your two Songscription sheets, in F♯ major (six sharps), on the C-to-G layout: W E (C♯ D♯), F (E♯, played as F), T Y U (F♯ G♯ A♯), J (B), O P (C♯ D♯), ; (E, once in bar 13), ] (high F♯). Bars 1 and 3 run up and down around O (C♯) and settle on long Y and E (G♯, D♯). Bars 5 and 7 climb E F T Y, then U O quickly. Then it rocks U O U O (A♯ C♯), and the last line climbs W E T to a long T (F♯). 87 BPM is slow, so try full speed.",
    // Right hand only, from the user's Songscription sheet of The Weeknd's "Jealous Guy"
    // (Official Audio), F♯ major, 4/4, q = 87, two screenshots: bars 1 to 12, then 13 to 19.
    // The opening bar, all rest, is left out. E♯ is written F; bar 14's ♮E is E. The last F♯
    // is tied over three bars (bars 17 to 19), joined into one 10-beat note.
    // Bar 12 (r A♯ C♯ A♯ C♯/2) is left out: bar 13 repeats it (the user, 2026-11-30).
    pattern: `r C#+/0.5 D#+/0.5 F#+/0.5 D#+/0.5 C#+/0.5 A#/0.5 |
              G#/4 |
              r G#/0.5 A#/0.5 C#+/0.5 A#/0.5 G#/0.5 F#/0.5 |
              D#/4 |
              r D#/0.5 F/0.5 F#/0.5 G#/0.5 A#/0.75 C#+/0.25 |
              C#+/4 |
              r D#/0.5 F/0.5 F#/0.5 G#/0.5 A#/0.75 C#+/0.25 |
              D#+/4 |
              r/0.5 A#/0.5 C#+/0.5 A#/0.5 C#+/1.5 A#/0.5 |
              C#+/0.5 B/0.5 B/3 |
              r/0.5 A#/0.5 C#+/0.5 A#/0.5 C#+/1.5 A#/0.5 |
              C#+/0.5 D#+/0.5 E+/3 |
              r/0.5 A#/0.5 A#/0.5 A#/0.5 A#/1.5 A#/0.5 |
              A#/0.5 G#/0.5 F#/3 |
              r/0.5 C#/0.5 D#/0.5 F#/0.5 F#/10`,
  },
  {
    id: 'uppenantha',
    credits: { song: 'Uppenantha', music: 'Devi Sri Prasad', film: 'Aarya 2', year: 2009 }, // for the YouTube title and description (src/video/description.js)
    title: 'Uppenantha (piano melody)',
    level: 'Decoded songs',
    bpm: 90,
    decoded: true,
    scale: 'A♯ minor',
    hint: "The main phrase from your Songscription sheet, right hand only, in B♭ minor (five flats), on the normal layout: G (F, also the single note at the start), Y U I (G♭ A♭ B♭), L P (high C D♭), [ Enter (high E♭ F). Bars 1 and 3 go I I I P L, then step down; bar 2 is Y Y Y I U; bar 4 climbs [ [ Enter and lands on a long I (B♭). 90 BPM, so try 75% first.",
    // Right hand only, from the user's Songscription sheet of "Aarya-2 - Uppenantha"
    // (Devi Sri Prasad), B♭ minor, 4/4, q = 90. Only the first line (bars 1 to 4) is kept,
    // the main part (the user, 2026-12-01). Tied notes joined. Flats as sharps:
    // G♭ = F#, A♭ = G#, B♭ = A#, D♭ = C#, E♭ = D#.
    // A single F4 (1/2 beat) is added before bar 1 (the user, 2026-12-01).
    // Chords: B♭m | G♭ A♭ | B♭m | E♭m7 B♭m
    pattern: `F/0.5 |
              A#/0.5 A#/0.5 A#/0.5 C#+/0.25 C+/0.5 A#/0.5 G#/0.5 F#/0.5 F/0.25 |
              F#/0.5 F#/0.5 F#/0.5 A#/0.25 G#/1.75 F/0.5 |
              A#/0.5 A#/0.5 A#/0.5 C#+/0.25 C+/0.5 A#/0.5 G#/0.5 A#/0.5 C#+/0.25 |
              D#+/0.5 D#+/0.5 F+/0.5 C#+/0.25 A#/2.25`,
  },
  {
    id: 'less-than-zero-melody',
    credits: { artist: 'The Weeknd', album: 'Dawn FM', year: 2022 }, // for the YouTube title and description (src/video/description.js)
    title: 'Less Than Zero (piano melody)',
    level: 'Decoded songs',
    bpm: 143,
    decoded: true,
    scale: 'C major',
    layout: -2, // D4 to A5: the melody runs up to high A
    hint: "Right-hand melody from your Songscription sheet, in C major (all white keys), on the D-to-A layout: F (G), G H (A B), J K L (C D E), ; ' (high F G), Enter (high A). It runs up F G H J K L ; ' (G to high G) four times, then the whole song plays once more. The hook is K J K (D C D) then L J (E C). Over Am7 and Em7 it goes ' ' ' ' K K K (high G four times, then D), then K J J L. 143 BPM is quick, so start at 50–75%.",
    // Right hand only, from the user's Songscription sheet of The Weeknd's "Less Than Zero"
    // (Official Lyric Video), C major, 4/4, q = 143 (18 bars, 17 kept). Tied notes joined (into the bar
    // they start in). Layout D4 to A5 for the high G and A.
    // The Am7 and Em7 bars (G G A G G G C D ... in the first sheet) are replaced with the
    // user's second Songscription sheet of the same song (G G G G D D D | D C C E), and
    // the A before them is held through its bar as in that sheet (the user, 2026-12-02).
    // The opening bar (the G-to-high-G run) is left out (the user, 2026-12-02).
    // Everything up to the four runs plays twice, then the closing D C (the user, 2026-12-02).
    // Chords: G | C | | F | | C | | F | | Am7 | | Em7 | | G7 | | | | C
    pattern: `D+/1.5 C+/1.5 D+/1.5 |
              C+/1.5 E+ C+ |
              B/1.5 A/2.5 |
              A+/2 G+/2 |
              D+/1.5 C+/1.5 D+/1.5 |
              C+/1.5 E+ C+ |
              B/1.5 B/1 C+/0.5 A/5 |
              r/0.5 G+/0.5 G+/0.5 G+/0.5 G+/0.5 D+/0.5 D+/0.5 D+/0.5 |
              D+/0.5 C+/0.5 C+ E+/2 |
              r/0.5 G+/0.5 G+/0.5 G+/0.5 G+/0.5 D+/0.5 D+/0.5 D+/0.5 |
              D+/0.5 C+/0.5 C+ E+ D+/0.5 C+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              D+/1.5 C+/1.5 D+/1.5 |
              C+/1.5 E+ C+ |
              B/1.5 A/2.5 |
              A+/2 G+/2 |
              D+/1.5 C+/1.5 D+/1.5 |
              C+/1.5 E+ C+ |
              B/1.5 B/1 C+/0.5 A/5 |
              r/0.5 G+/0.5 G+/0.5 G+/0.5 G+/0.5 D+/0.5 D+/0.5 D+/0.5 |
              D+/0.5 C+/0.5 C+ E+/2 |
              r/0.5 G+/0.5 G+/0.5 G+/0.5 G+/0.5 D+/0.5 D+/0.5 D+/0.5 |
              D+/0.5 C+/0.5 C+ E+ D+/0.5 C+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              G/0.5 A/0.5 B/0.5 C+/0.5 D+/0.5 E+/0.5 F+/0.5 G+/0.5 |
              D+/1.5 C+/1.5 r`,
  },
  {
    id: 'dude-movie-bgm',
    credits: { music: 'Sai Abhyankar', film: 'Dude', year: 2025 }, // for the YouTube title and description (src/video/description.js)
    title: 'Dude Movie BGM (piano melody)', // named by the user (2026-12-03); the sheet's song is "Oorum Blood"
    level: 'Decoded songs',
    bpm: 110, // the sheet says 130; slowed down (the user, 2026-12-03)
    decoded: true,
    scale: 'A♯ minor',
    hint: "Right-hand melody from your Songscription sheet, in B♭ minor, on the normal keys: G (F), U (A♭), J (A, over F7), I (B♭), L (C), P (D♭), [ (E♭), Enter (high F). Most of the song is I then P P P L P P P (B♭ D♭ D♭ D♭ C D♭ D♭ D♭), answered by L P P L I L I U (C D♭ D♭ C B♭ C B♭ A♭). 110 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet of "Oorum Blood" (Dude, 2025,
    // music Sai Abhyankar), B♭ minor (5 flats), 4/4, q = 130, 17 bars. Tied notes joined into
    // the bar they start in. Fits the normal layout (F4 to F5). Of the opening bar (rest, F E♭ A
    // over F7) only the A is kept, as a pickup (the user, 2026-12-03); the closing half rest is left out.
    // It ends on the long high F: the sheet's last five bars (from the rest before D♭ C D♭) are
    // left out (the user, 2026-12-03). The last F is one note held to the end (it was F then F held).
    // The answering bar keeps the sheet's first C (D, D♭ and B were tried there, 2026-12-03); both
    // times it plays, its first two notes are swapped: so it goes C D♭ D♭ C B♭ C B♭ A♭ (the user, 2026-12-03).
    // In the bar of six D♭s, the sixth is a high F (the user, 2026-12-03; dotted fourth and fifth were tried).
    // Chords: F7 | B♭m | G♭maj7 | B♭m | G♭maj7 | B♭m | G♭maj7 A♭ | B♭m | G♭maj7 | B♭m E♭m |
    //         G♭maj7 F7 | B♭m E♭m | G♭maj7 F7 | B♭m E♭m | G♭maj7/D♭ F7 | B♭m E♭m | G♭maj7
    pattern: `A/0.5 |
              A#/0.5 C#+/0.5 C#+/0.5 C#+/0.5 C+/0.5 C#+/0.5 C#+/0.5 C#+/0.5 |
              C+/0.5 D#+/0.5 C#+/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 G#/0.5 |
              A#/0.5 C#+/0.5 C#+/0.5 C#+/0.5 C+/0.5 C#+/0.5 C#+/0.5 C#+/0.5 |
              C+/0.5 D#+/0.5 C#+/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 G#/0.5 |
              A#/0.5 C#+/0.5 C#+/0.5 C#+/0.5 C#+/0.5 C#+/0.5 F+/0.5 D#+/0.5 |
              C#+ C+/0.5 A#/0.5 C+ A#/0.5 G#/0.5 |
              G#/0.5 G#/0.5 C+ A#/0.5 G#/0.5 A#/0.5 A#/1 |
              G#/3.5 |
              A# C#+/0.5 D#+/0.25 C#+/0.25 A# C+/0.5 C#+/0.25 C+/0.25 |
              G# A#/0.5 C+/0.25 A#/0.25 F G#/0.5 A/0.5 |
              A# C#+/0.5 D#+/0.5 A#/0.5 C+/0.5 F+/3`,
  },  {
    id: 'po-ve-po',
    credits: { song: 'Po ve Po', music: 'Anirudh Ravichander', film: '3', year: 2012, tamil: { song: 'Po Nee Po', film: 'Moonu' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Po ve Po (piano melody)', // named by the user (2026-12-03); the sheets say "po nee po"
    level: 'Decoded songs',
    bpm: 150,
    decoded: true,
    scale: 'A minor',
    layout: -2, // D4 to A5: the second part reaches high A
    hint: "Right-hand melody from your two Songscription sheets, in A minor (all white keys but one F♯), on the D-to-A layout: F (G), G H (A B), J K L (C D E), ; ' (high F G), [ (high F♯), Enter (high A). The first part is J H J (the last C long) twice, then G J H (A C B) and G H F (A B G), all played twice. The second part climbs: L L Enter (E E high A), ' [ ' (G F♯ G), ; L ; (F E F), K ; L (D F E), twice, then J H J, G J H, J H J, G H F. It ends slower: long A, B C, long B, C D; long C, D E, long D; the same again, ending long C, B A, and a long B. 150 BPM is quick, so start at 50–75%.",
    // Right hand only, from the user's two Songscription sheets "po nee po song - piano notes"
    // (3, 2012, music Anirudh Ravichander), no sharps or flats, 4/4.
    // Sheet 1: q = 150, 18 bars. Sheet 2 continues it: q = 77, so its lengths are doubled here to
    // stay at 150. Its opening (pickup E, then A G F♯ G F E F D F E C B C) is sheet 1's bars 13½ to 17,
    // about 8.8 s heard twice (the user, 2026-12-03), so it is joined there: sheet 1's last bar
    // (A C, half rest) is sheet 2's A C B. From there the bar lines follow sheet 2, two beats
    // later than sheet 1's (the long G crosses a bar).
    // The two quick notes after the long C (E E on sheet 2) are D E, and sheet 2's closing whole A
    // is left out, so it ends on the long B (the user, 2026-12-03).
    // The quarter rests after C B C in bars 1, 2, 5 and 6 are filled: that C is a half note (the user, 2026-12-03).
    pattern: `C+ B C+/2 | C+ B C+/2 | A C+ B/2 | A B G/2 |
              C+ B C+/2 | C+ B C+/2 | A C+ B/2 | A B G/2 |
              E+ E+ A+/2 | G+ F#+ G+/2 | F+ E+ F+/2 | D+ F+ E+/2 |
              E+ E+ A+/2 | G+ F#+ G+/2 | F+ E+ F+/2 | D+ F+ E+/2 |
              C+ B C+/2 | A C+ B/2 | C+ B C+/2 | A B G/4 |
              A/3 B/0.5 C+/0.5 B/3 C+/0.5 D+/0.5 |
              C+/3 D+/0.5 E+/0.5 D+/4 |
              A/3 B/0.5 C+/0.5 B/3 C+/0.5 D+/0.5 |
              C+/3 B/0.5 A/0.5 B/4`,
  },
  {
    id: 'paruvapuvaana',
    credits: { song: 'Paruvapuvaana', music: 'Harris Jayaraj', film: 'Bheema', year: 2008 }, // for the YouTube title and description (src/video/description.js)
    title: 'Paruvapuvaana (piano melody)',
    level: 'Decoded songs',
    bpm: 114,
    decoded: true,
    scale: 'D♯ minor',
    hint: "Right-hand melody from your Songscription sheet, in E♭ minor (black keys mostly), on the normal keys: E (D♭), R (E♭), G (F), Y (G♭), U (A♭), I (B♭), L (C), P (high D♭). It opens with R I R I (E♭ B♭ E♭ B♭), then U I Y G (A♭ B♭ G♭ F) and a long I, twice. The middle part climbs E R Y U (D♭ E♭ G♭ A♭) to a long A♭, then U I U I U Y G R runs back down. 114 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "paruvapuvaana" (Bheema, 2008,
    // music Harris Jayaraj), E♭ minor (6 flats), 4/4, q = 114, a two-beat pickup and 14 bars.
    // Tied notes joined into the bar they start in. Bar 9's two chords (D♭ F A♭, B♭ E♭ G♭)
    // take their top notes, A♭ and G♭. The closing half rest is left out.
    // Fits the normal layout (D♭4 to D♭5).
    pattern: `D#/0.5 A#/0.5 D#/0.5 A#/0.5 |
              G#/0.5 A#/0.5 F#/0.5 F/0.5 A#/3 |
              D#/0.5 A#/0.5 D#/0.5 A#/0.5 D#/0.5 A#/0.5 |
              G#/0.5 A#/0.5 F#/0.5 F/0.5 A#/3 |
              D#/0.5 F#/0.5 F#/1.5 G#/0.5 |
              G#/1.5 A#/0.25 G#/0.25 F#/0.5 F/0.5 D#/0.5 C#/0.5 |
              C#/0.5 D#/0.5 F#/0.5 G#/2.5 |
              G#/0.5 A#/0.5 G#/0.5 A#/0.5 G#/0.5 F#/0.5 F/0.5 D#/0.5 |
              C#/0.5 D#/0.5 C#/0.5 D#/2.5 |
              G#/2 F#/2 |
              C#/0.5 D#/0.5 F#/0.5 G#/2.5 |
              G#/0.5 A#/0.5 G#/0.5 A#/0.5 G#/0.5 F#/0.5 F/0.5 D#/0.5 |
              C#/0.5 D#/0.5 D#/0.5 A#/0.5 D#/0.5 A#/0.5 D#/0.5 C+/0.5 |
              C#+/0.5 C+/0.5 G#/0.5 A#/2.5 |
              r D#/0.5 A#/0.5`,
  },
  {
    id: 'oosupodu',
    credits: { song: 'Oosupodu', music: 'Shakthikanth Karthick', film: 'Fidaa', year: 2017 }, // for the YouTube title and description (src/video/description.js)
    title: 'Oosupodu (piano melody)',
    level: 'Decoded songs',
    bpm: 75,
    decoded: true,
    scale: 'B major',
    layout: -2, // D4 to A5: the melody reaches high G♯
    hint: "Right-hand melody from your Songscription sheets, in B major, on the D-to-A layout: R (F♯), T (G♯), Y (A♯), H (B), I (C♯), O (D♯), L (E), [ (high F♯), ] (high G♯). Each bar plays a little figure twice: I O I H (C♯ D♯ C♯ B), then I O [ O (C♯ D♯ F♯ D♯), then L O I H and L O I H O, and a long I (C♯). All of that twice. The second part sways: O, O I O L (long), L O H I (long), I H I O, H Y H I, four times with long I (C♯) notes. Then it rises: O ] [ (D♯ high G♯ F♯) twice, a long [ with I H, I O I H; the same again with a long [ (high F♯); then O T H I H I and O T H Y R, ending on low F♯. 75 BPM is gentle, but the sixteenths are quick, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Oosupodu" (Fidaa, 2017,
    // music Shakthikanth Karthick), B major (5 sharps), 4/4, q = 75. Tied notes joined.
    // Sheet 1 gave 9 readable bars (the rest was blurred). Sheet 2 continues it at q = 150, so
    // its lengths are halved here to stay at 75. Its first bar (half rest, D♯ C♯ D♯ E) is sheet 1's
    // bar 9 with the D♯ held instead, so it is joined there and sheet 1's guessed last beat
    // (E D♯ B) became sheet 2's E D♯ B C♯. Sheet 2 has 19 bars, two to each bar here.
    // Sheet 2's bars 17 to 19 and sheet 3 were replaced by sheet 4, then by the user's clearer
    // sheet 5 (its bars 2 to 10, 2026-12-04), taken at 75 with its lengths as written. It starts
    // after the long C♯ and its rest. Bars 8 and 9 (dotted-eighth runs with ties) are read as
    // D♯ G♯ B D♯ at 0.75 each; the user (2026-12-04) then took out the D♯ after B in both:
    // D♯ G♯ B C♯ B C♯, D♯ G♯ B A♯ F♯, the B holding the D♯'s time. It ends on bar 9's low F♯: bar 10 (D♯ D♯ C♯ D♯ E) was taken out (the user, 2026-12-04).
    // The second C♯ after the first long C♯ of sheet 2 (its bars 7 to 8, 2.5 beats) is a 2-beat rest, and so is the
    // second C♯ after the next long C♯ (its bar 16) (the user, 2026-12-04).
    // Bars 3 and 7, second half: E ½, D♯ ¼, C♯ ½, B ½, D♯ ¼ (the E made ½ by the user, 2026-12-04).
    pattern: `C#+/0.5 D#+/0.25 C#+/0.5 B/0.75 C#+/0.5 D#+/0.25 C#+/0.5 B/0.75 |
              C#+/0.5 D#+/0.25 F#+/0.5 D#+/0.75 C#+/0.5 D#+/0.25 F#+/0.5 D#+/0.75 |
              E+/0.5 D#+/0.25 C#+/0.5 B/0.75 E+/0.5 D#+/0.25 C#+/0.5 B/0.5 D#+/0.25 |
              C#+/4 |
              C#+/0.5 D#+/0.25 C#+/0.5 B/0.75 C#+/0.5 D#+/0.25 C#+/0.5 B/0.75 |
              C#+/0.5 D#+/0.25 F#+/0.5 D#+/0.75 C#+/0.5 D#+/0.25 F#+/0.5 D#+/0.75 |
              E+/0.5 D#+/0.25 C#+/0.5 B/0.75 E+/0.5 D#+/0.25 C#+/0.5 B/0.5 D#+/0.25 |
              C#+/4 |
              D#+ D#+/0.25 C#+/0.25 D#+/0.25 E+/1.25 E+/0.25 D#+/0.25 B/0.25 C#+/1.25 |
              C#+/0.25 B/0.25 C#+/0.25 D#+/0.75 B/0.5 A#/0.25 B/0.25 C#+/0.5 |
              D#+ D#+/0.25 C#+/0.25 D#+/0.25 E+/1.25 E+/0.25 D#+/0.25 B/0.25 C#+/1.75 |
              r/2 |
              D#+ D#+/0.25 C#+/0.25 D#+/0.25 E+/1.25 E+/0.25 D#+/0.25 B/0.25 C#+/1.25 |
              C#+/0.25 B/0.25 C#+/0.25 D#+/0.75 B/0.5 A#/0.25 B/0.25 C#+/0.5 |
              D#+ D#+/0.25 C#+/0.25 D#+/0.25 E+/1.25 E+/0.25 D#+/0.25 B/0.25 C#+/2.25 |
              r/2 |
              D#+ G#+/0.75 F#+/0.25 D#+ G#+/0.75 F#+/0.25 |
              F#+/1.25 C#+/0.25 B/0.5 C#+/0.5 D#+/0.25 C#+/0.5 B/0.75 |
              D#+ G#+/0.75 F#+/0.25 D#+ G#+/0.75 F#+/0.25 |
              F#+/4 |
              D#+ G#+/0.75 F#+/0.25 D#+ G#+/0.75 F#+/0.25 |
              F#+/1.25 C#+/0.25 B/0.5 C#+/0.5 D#+/0.25 C#+/0.5 B/0.75 |
              D#+/0.75 G#/0.75 B/1 C#+/1 B/0.25 C#+/0.25 |
              D#+/0.75 G#/0.75 B/1 A#/0.5 F#/0.5`,
  },
  {
    id: 'enduko-emo',
    credits: { song: 'Enduko Emo', music: 'Harris Jayaraj', film: 'Rangam', year: 2011, tamil: { song: 'Ennamo Yeadho', film: 'Ko' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Enduko Emo (piano melody)',
    level: 'Decoded songs',
    bpm: 90,
    decoded: true,
    scale: 'G minor',
    hint: "Right-hand melody from your Songscription sheet, in G minor, on the normal keys: G (F), H (G), J (A), I (B♭), L (C), ; (D). The tune is I ; L I H (B♭ D C B♭ G, long G), then G H I L ; L (F G B♭ C D C) climbing up. Again, ending G H I H and a long L (C). That's played twice, and it ends on L (C). 90 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Rangam - Enduko Emo" (Rangam, 2011,
    // music Harris Jayaraj), 2 flats (G minor), 4/4, q = 90. Ends on bar 8's C: its B♭ B♭ C
    // and bars 9 to 12 (the repeated-note runs) were taken out (the user, 2026-12-04).
    // Fits the normal layout (F4 to D5).
    // Bars 1, 3, 5 and 7: A♯ C became a quarter-note A♯ (1 beat) with the C taken out (the user, 2026-12-04).
    pattern: `A#/1 D+/0.75 C+/0.25 A#/0.5 G/1.5 |
              F/0.5 G/0.5 A#/0.5 C+/0.5 D+ C+ |
              A#/1 D+/0.75 C+/0.25 A#/0.5 G/1.5 |
              F/0.5 G/0.5 A#/0.5 G/0.5 C+/2 |
              A#/1 D+/0.75 C+/0.25 A#/0.5 G/1.5 |
              F/0.5 G/0.5 A#/0.5 C+/0.5 D+ C+ |
              A#/1 D+/0.75 C+/0.25 A#/0.5 G/1.5 |
              F/0.5 G/0.5 A#/0.5 G/0.5 C+`,
  },
  {
    id: 'padana-theeyaga',
    credits: { song: 'Padana Theeyaga', music: 'Harris Jayaraj', film: 'Vasu', year: 2002 }, // for the YouTube title and description (src/video/description.js)
    title: 'Padana Theeyaga (piano melody)',
    level: 'Decoded songs',
    bpm: 91,
    decoded: true,
    scale: 'D minor',
    hint: "Right-hand melody from your Songscription sheet, in D minor, on the normal keys: D (D), F (E), G (F), H (G), J (A), I (B♭), K (B), L (C), ; (high D), ' (high E). It starts H L J (G C A, the A held) twice. Then J J I J G (A A B♭ A F), a long H (G), and the same figure again with A A B♭ A F. The middle part rises to a long ; (high D), L L ; ' ; then L K K L J (C B B C A), twice. It ends J H G F G (A G F E F) and G G, leading back with D F G. 91 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Padana Theeyaga" (Vasu, 2002,
    // music Harris Jayaraj), 1 flat,
    // D minor (B♮ in bars 7 and 9), 4/4, q = 91, 11 bars. Tied notes joined. The opening D and bar 2's half rest were taken out, and bar 2's two B♭s merged into one of ¼ beat, the A after it ½ beat, and its G F made one F of ½ beat; the same in bar 4 (the user, 2026-12-04).
    // Bar 7's last G has a courtesy natural only. It ends on bar 11's D E F lead-in, as the sheet stops there.
    // Fits the normal layout (D4 to E5).
    pattern: `G/0.5 C+/0.25 A/1.25 G/0.5 C+/0.25 A/1.25 |
              A/0.5 A/0.25 A#/0.25 A/0.5 F/0.5 |
              G/2 G/0.5 C+/0.25 A/1.25 |
              G/0.25 G/0.25 C+/0.25 A/1.25 A/0.5 A/0.25 A#/0.25 A/0.5 F/0.5 |
              G/2 r/0.5 F/0.5 G/0.5 A/0.5 |
              D+/2 C+/0.5 C+/0.25 D+/0.25 E+/0.5 D+/0.5 |
              C+/0.25 B/0.25 B/0.5 C+/0.5 A/0.5 r/0.5 F/0.5 G/0.5 A/0.5 |
              D+/2 C+/0.5 D+/0.5 D+/0.25 E+/0.25 D+/0.5 |
              C+/0.25 B/0.25 B/0.5 C+ r/0.5 D/0.5 E/0.5 F/0.5 |
              A G/0.5 F/0.25 E/0.25 F/2 |
              r/0.5 F/0.5 F r/0.5 D/0.5 E/0.5 F/0.5`,
  },
  {
    id: 'aawaara-love-bgm',
    credits: { music: 'Yuvan Shankar Raja', film: 'Aawaara', year: 2010, tamil: { film: 'Paiya' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Aawaara Movie Love BGM (piano melody)', // named by the user (2026-12-05)
    level: 'Decoded songs',
    bpm: 89,
    decoded: true,
    scale: 'E major',
    hint: "Right-hand melody from your Songscription sheet, in E major, on the normal keys: A (low B), E (C♯), R (D♯), F (E), Y (F♯), U (G♯), K (B). The tune is R F K Y (D♯ E B F♯, the F♯ held) then R F K, answered by Y R F and a long F (E). That's played twice, the second answer running on with F Y U (E F♯ G♯). Then Y E F (F♯ C♯ E) with F Y U again, and Y E F with a long F (E). It ends with F R E (E D♯ C♯) falling to A A (low B, short then long). Then it all plays again an octave up: press X when the falling note says so and play the same keys (Z after, to come back down). 89 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Awara love bgm" (Aawaara, 2010,
    // music Yuvan Shankar Raja), E major (4 sharps), 4/4, q = 89, 11 bars. It replaced an earlier
    // sheet of the same tune (the user, 2026-12-05). Tied notes joined into the bar they start in
    // (bar 7's B eighth tied into bar 8's whole B). Chords: E | | C♯m7 | | A | B | G♯m A | B | E | | C♯m7.
    // The B eighth tied into bar 8's whole B is played as two Bs, a short one then a long one (the user, 2026-12-05).
    // Then it all plays again an octave higher: press X at the "x" and play the same keys (the user, 2026-12-05).
    // It ends on bar 8's long low B: bars 9 to 11 (the opening again) were taken out (the user, 2026-12-05).
    // Fits the normal layout (B3 to B4).
    pattern: `D#/0.5 E/0.5 B/0.5 F#/1 D#/0.5 E/0.5 B/0.5 |
              F#/1 D#/0.5 E/2.5 |
              D#/0.5 E/0.5 B/0.5 F#/1 D#/0.5 E/0.5 B/0.5 |
              F#/1 D#/0.5 E/1.5 E/0.5 F#/0.25 G#/0.25 |
              F#/1 C#/0.5 E/1.5 E/0.5 F#/0.25 G#/0.25 |
              F#/1 C#/0.5 E/2.5 |
              E/1 D#/0.5 C#/2 B-/0.5 B-/4 |
              x |
              D#/0.5 E/0.5 B/0.5 F#/1 D#/0.5 E/0.5 B/0.5 |
              F#/1 D#/0.5 E/2.5 |
              D#/0.5 E/0.5 B/0.5 F#/1 D#/0.5 E/0.5 B/0.5 |
              F#/1 D#/0.5 E/1.5 E/0.5 F#/0.25 G#/0.25 |
              F#/1 C#/0.5 E/1.5 E/0.5 F#/0.25 G#/0.25 |
              F#/1 C#/0.5 E/2.5 |
              E/1 D#/0.5 C#/2 B-/0.5 B-/4`,
  },
  {
    id: '7g-rainbow-colony-theme',
    credits: { music: 'Yuvan Shankar Raja', film: '7/G Brundavan Colony', year: 2004, tamil: { film: '7G Rainbow Colony' } }, // for the YouTube title and description (src/video/description.js)
    title: '7/G Brundavan Colony BGM (piano melody)', // renamed by the user (2026-12-07; was 7G Rainbow Colony Theme)
    level: 'Decoded songs',
    bpm: 91,
    decoded: true,
    scale: 'D♯ major',
    hint: "Right-hand melody from your Songscription sheet, an octave lower, in E♭ major on the normal layout: S (C), D (D), R (E♭), G (F), H (G), U (A♭), I (B♭), L (high C), ; (high D), [ (high E♭). It opens R I (E♭ B♭) and a quick I L I (B♭ C B♭) turn, falling L I U H G (C B♭ A♭ G F). Then R R R D R H and three Gs (F), the last one long. That's played twice. The ending climbs H L ; to a long [ (high E♭), falls ; [ ; I H, then L I U I U H (C B♭ A♭ B♭ A♭ G). The second part sways G R G (F E♭ F) and climbs G H L ; back into the high run, twice, and ends G R D on a long S (low C). 91 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "7G Rainbow Colony them music yuvan hits"
    // (7G Rainbow Colony, 2004, music Yuvan Shankar Raja), E♭ major (3 flats), 4/4, q = 91: a
    // two-beat pickup and 11 bars, played an octave lower (written D5 to E♭6) to fit the normal
    // layout (D4 to E♭5). The pickup (B♭ B♭) was taken out (the user, 2026-12-07).
    // The B♭. C B♭ figure in bars 1 and 5 is written as a dotted eighth and two sixteenths, a
    // quarter beat over the bar, so it is played as an eighth and two sixteenths here.
    // Continued (the user, 2026-12-07) from a second Songscription sheet (q = 90, 11 bars, written at
    // the pitch played here). Its bars 1 to 4 overlap this sheet's last four (F F F, the G C D climb,
    // E♭. D E♭ D B♭ G, C B♭ A♭): the first sheet's bars are kept up to the climb, and bar 4 is the
    // second sheet's C B♭ A♭ B♭ A♭ G (the first sheet cut it off with a rest). Then its bars 5 to 11.
    // Its F. E♭ F.~F E♭ bars: the tied F is joined (1.75 beats). It ends on a whole low C.
    // Chords (first sheet): E♭ | A♭ B♭ Cm | B♭ A♭/C B♭ | E♭ | A♭/E♭ B♭ Cm/E♭ | B♭ A♭ B♭ | Cm B♭ | A♭ B♭ | Cm | B♭ A♭ | B♭ E♭
    pattern: `D# A# A#/0.5 C+/0.25 A#/0.25 G/0.5 A#/0.5 |
              C+ A#/0.5 G#/0.5 G F |
              D# D# D#/0.5 D/0.5 D#/0.5 G/0.5 |
              F F F/2 |
              D# A# A#/0.5 C+/0.25 A#/0.25 G/0.5 A#/0.5 |
              C+ A#/0.5 G#/0.5 G F |
              D# D# D#/0.5 D/0.5 D#/0.5 G/0.5 |
              F F F/2 |
              r/2.5 G/0.5 C+/0.5 D+/0.5 |
              D#+/1.5 D+/0.5 D#+/0.5 D+/0.5 A#/0.5 G/0.5 |
              C+ A#/0.5 G#/0.5 A# G#/0.5 G/0.5 |
              F/1.5 D#/0.5 F/1.75 D#/0.25 |
              F/0.75 G/0.25 F/0.5 D#/0.5 F/0.5 G/0.5 C+/0.5 D+/0.5 |
              D#+/1.5 D+/0.5 D#+/0.5 D+/0.5 A#/0.5 G/0.5 |
              C+ A#/0.5 G#/0.5 A# G#/0.5 G/0.5 |
              F/1.5 D#/0.5 F/1.75 D#/0.25 |
              F/0.75 G/0.25 F/0.5 D#/0.5 F D#/0.5 D/0.5 |
              C/4`,
  },
  {
    id: 'awara-bgm',
    credits: { music: 'Yuvan Shankar Raja', film: 'Aawaara', year: 2010, tamil: { film: 'Paiya' } }, // assumed the same film as "Aawaara Movie Love BGM" (for the YouTube title and description, src/video/description.js)
    title: 'Awara BGM (piano melody)', // the sheet's title
    level: 'Decoded songs',
    bpm: 88,
    decoded: true,
    scale: 'E minor',
    hint: "Right-hand melody from your Songscription sheet, an octave lower, in E minor (one sharp, F♯) on the normal keys: D (D), F (E), Y (F♯), H (G), J (A), K (B), L (high C). It opens F Y H, H J (E F♯ G, G A), then K L K J H Y F and a long D (B C B A G F♯ E, D). Then F Y H, H J (E F♯ G, G A) and K L K J to a long K (B). Again F Y H, H J and the same run down to D, then it ends D H J Y F D on a long F (D G A F♯ E D, E). 88 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Awara BGM", E minor (1 sharp), 4/4,
    // q = 88: an eighth-note pickup (G A) and 7 bars, played an octave lower (written D5 to C6)
    // to fit the normal layout (D4 to C5). Tied notes joined into the bar they start in (the D
    // eighth into the D quarter, 1.5 beats; the half B into the B quarter, 3 beats; the D eighth
    // into the D eighth, 1 beat).
    // The pickup (G A) is made a whole opening bar, E F♯ G G A like bar 2 (the user, 2026-12-08).
    // Chords: Em/G | Bm/D | Cmaj7 | G | Em | Bm/D | Am7 D | Em
    pattern: `E/0.5 F#/0.5 G G/0.5 A/0.5 |
              B/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 F#/0.5 E/0.5 D/1.5 |
              E/0.5 F#/0.5 G G/0.5 A/0.5 |
              B/0.5 C+/0.5 B/0.5 A/0.5 B/3 |
              E/0.5 F#/0.5 G G/0.5 A/0.5 |
              B/0.5 C+/0.5 B/0.5 A/0.5 G/0.5 F#/0.5 E/0.5 D/1 |
              G A/0.5 F# E/0.5 D/0.5 |
              E/4`,
  },
  {
    id: 'chiru-chiru',
    credits: { song: 'Chiru Chiru', music: 'Yuvan Shankar Raja', film: 'Aawaara', year: 2010, tamil: { song: 'Thuli Thuli', film: 'Paiya' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Chiru Chiru (piano melody)', // the sheet says "Awaara - Chiru Chiru Video | Yuvanshankar | Karthi"
    level: 'Decoded songs',
    bpm: 96,
    decoded: true,
    scale: 'B major',
    // played in octave 5, G♯4 to F♯5 (the user, 2026-12-08; it was written G♯3 to F♯4 with the keys slid down, layout 2).
    // High F♯ is past the normal layout's high F, so the keys slide up two places (row = D4…A5)
    layout: -2,
    hint: "Right-hand melody from your Songscription sheet, in B major (five sharps), in octave 5. The keys slide up two places for this song: T (G♯), Y (A♯), H (B), I (high C♯), O (high D♯), [ (high F♯). It opens T T, then T Y H I up to O (G♯ G♯, G♯ A♯ B C♯ D♯), answered by O O I, O O I, O [ I (D♯ D♯ C♯, D♯ D♯ C♯, D♯ F♯ C♯), twice. 96 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Awaara - Chiru Chiru Video |
    // Yuvanshankar | Karthi" (Aawaara, 2010, music Yuvan Shankar Raja; Tamil "Thuli Thuli", Paiya),
    // B major (5 sharps), 4/4, q = 96, G♯3 to F♯4. Only the first 4 of the sheet's 12 bars:
    // bars 5 to 12 (from the rest before B B B) were taken out (the user, 2026-12-08). They were:
    //   r/0.5 B/0.5 B/0.5 B/0.5 A#/0.25 B/0.25 A#/0.5 G#/0.25 A#/0.25 F#/0.5 | G#/0.5 C#+ B/0.5 B/0.75 A#/0.25 B |
    //   (bar 5 again) | G#/0.75 F#/0.25 G#/0.75 F#/0.25 G# r | F#/0.5 G#/0.5 r/0.25 B/0.5 A#/0.25 A#/0.75 F#/0.25 r |
    //   (bar 9 again) | F#/0.5 G#/0.5 r/0.25 B/0.5 C#+/0.25 C#+/0.75 C#+/0.25 r | B/0.5 C#+/0.5
    // The 4 bars played twice for a while; back to once (the user, 2026-12-08).
    // The F♯ eighth in each D♯ F♯ C♯ ending stays one note: splitting it into two F♯ sixteenths
    // was tried and reverted (the user, 2026-12-08).
    // Chords (bass): G♯ | C♯ F♯ | G♯ | C♯ F♯
    pattern: `G# G# G#/0.25 A#/0.25 B/0.25 C#+/0.25 D#+ |
              D#+/0.5 D#+/0.25 C#+/0.25 D#+/0.5 D#+/0.25 C#+/0.25 D#+/0.5 F#+/0.5 C#+ |
              G# G# G#/0.25 A#/0.25 B/0.25 C#+/0.25 D#+ |
              D#+/0.5 D#+/0.25 C#+/0.25 D#+/0.5 D#+/0.25 C#+/0.25 D#+/0.5 F#+/0.5 C#+`,
  },
  {
        // Bars 2 and 6 end with two E sixteenths and a D eighth, beamed, the D tied into the next bar's
    // eighth (the user, 2026-12-09; the sheet has an E eighth, E sixteenth, D sixteenth, which was
    // tried first). The arc from the dotted half is a slur, not a tie.
id: 'gira-gira',
    credits: { music: 'Justin Prabhakaran', film: 'Dear Comrade', year: 2019 }, // for the YouTube title and description (src/video/description.js); the tune is from the song "Gira Gira Gira"
    title: 'Dear Comrade BGM (piano melody)', // named by the user (2026-12-09; it was "Gira Gira"); the sheet says "Dear Comrade Telugu - Gira Gira Gira Audio Song | Vijay Deverakonda | Rashmika | Bharat Kamma"
    level: 'Decoded songs',
    bpm: 70,
    decoded: true,
    // Its | bars mark where each bar starts, but notes tied over a bar line are written once, so the
    // sheet draws its bars from barBeats (src/songs/sheet.js): a 3-beat pickup, then bars of 4,
    // with notes that cross a bar line tied over.
    barBeats: [3, 4],
    scale: 'C major',
    hint: "Right-hand melody from your Songscription sheet, in C major (no sharps or flats) on the normal keys: S (C), D (D), F (E), G (F), H (G), J (A), K (B), L (high C), ; (high D), ' (high E). It opens S G F S, S G F (C F E C, C F E), then ' ; (high E D) and a long ' (high E). Then ' ' ; and ' H J (high E E D, high E, G A), L ; ' ; L and a long ; (high C D E D C, a long high D). Then ' ; and the same again, ending L ; L K and a long L (high C, D C B, a long high C).",
    // Right hand only, from the user's Songscription sheet "Dear Comrade Telugu - Gira Gira Gira
    // Audio Song" (Dear Comrade, 2019, music Justin Prabhakaran), C major, 4/4, q = 70, C4 to E5.
    // Tied notes are joined into one (the G eighth into its dotted quarter, 2 beats). The arc from each long E is a slur.
    // Changed from the sheet by the user, 2026-12-09:
    // - the opening C F E C C F (3 beats) taken out, then its E too, so the song starts on E′ D′ as a half-beat pickup;
    // - after each long E: two E sixteenths and a D eighth (the sheet: E eighth, E and D sixteenths,
    //   the D tied over), then the E a plain quarter (an eighth rest, then a dotted quarter, were tried);
    // - the A after G no longer tied over its bar line: A for half a beat, then A again for a beat
    //   (the other way round was tried first);
    // - the long D at the end of that row split into two: D for half a beat, then D for 3.5, tied
    //   over the bar line (split at the bar line, 1 and 3, was tried first);
    // - the last C split into two: C for half a beat, then C for 2, tied over the bar line (1.5 and 1,
    //   split at the bar line, was tried first);
    // - the first long E ends the first bar, which opens with a half-beat rest (until then a half-beat
    //   pickup; a half-note E after a 1.5-beat rest was tried the same day);
    // - then the cut opening put back before it, after a 1-beat rest: r C F E C C F | E E′ D′ E′ (the two
    //   half-beat rests, one ending the opening bar and one starting the next, moved to the start);
    // - the closing D C B C made four even eighths (it was D eighth, C 16th, B dotted eighth, C eighth);
    // - and then the 1-beat rest at the start taken out, so the opening is a 3-beat pickup bar;
    // the bars were laid out again after that.
    pattern: `C/0.5 F/0.5 E/0.5 C/0.5 C/0.5 F/0.5 |
              E/0.5 E+/0.25 D+/0.25 E+/3 |
              E+/0.25 D+/0.25 D+/0.5 E+ G/2 |
              A/0.5 A |
              C+/0.5 D+/0.5 E+/0.5 D+/0.5 C+/0.5 D+/0.5 D+/3.5 |
              E+/0.25 D+/0.25 E+/3 |
              E+/0.25 D+/0.25 D+/0.5 |
              E+ G/2 A/0.5 A C+ |
              D+/0.5 C+/0.5 B/0.5 C+/0.5 C+/2`,
  },
  {
    id: 'naan-un-azhaginile-bgm',
    credits: { music: 'A. R. Rahman', film: '24', year: 2016, tamil: { song: 'Naan Un Azhaginile', film: '24' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Prema Swaramulalo (piano melody)',
    level: 'Decoded songs',
    bpm: 149,
    decoded: true,
    scale: 'A♯ major',
    barBeats: 3, // 3/4
    layout: 2, // C on F, so A S D are low G A B
    hint: "Right-hand melody from your Songscription sheet, in B♭ major. The keys slide two places for this song, so C is on F: A S E (low G, A, B♭), F G (C D), J K L (F G A), P (B♭), ' Enter (high C D). It is in 3/4: count 1-2-3. It starts with a low A E pickup (G B♭), then rocks on E F F (B♭ C C), then climbs G J J K J (D F F G F). At 149 BPM, try 75% first.",
    // Right hand only, from the user's Songscription sheet "Naan Un Azhaginile BGM - Love Theme
    // 24 Movie by AR Rahman", B♭ major (two flats), 3/4, q = 149, 24 bars. Tied notes joined.
    // Bars 20-24 (a bar's rest, then four B♭ A B♭ C A bars) taken out (user, 2026-12-10): it ends on bar 19.
    // Bars 1-6 (the B♭ C pickup, the long A G G and the bar 5-6 arpeggios) taken out too (user,
    // 2026-12-10): it starts on bar 7, so the octave note about bars 5-6 above no longer applies.
    // Then bar 6's last two notes, low G and B♭, put back as a pickup (user, 2026-12-10).
    // The sheet runs G3 to B♭5; layout 2 plays G3 to D5, so the high notes of bars 5-6
    // (B♭5, A5 in bar 5; G5, F5 in bar 6) are written an octave lower.
    // Chords (from bar 7): Gm | F | B♭ | | Gm | F | B♭ | | Gm | Dm | B♭ | | Gm
    pattern: `r/2 G-/0.5 A#-/0.5 |
              A#-/0.5 C/0.5 C/1.5 A#-/0.5 | C/0.5 D/0.5 D/1.5 C/0.5 |
              D/0.5 F/0.5 F G/0.5 F/0.5 | G/0.5 F/0.5 D/1.5 D/0.5 |
              D/0.5 A#/0.5 A# A/0.5 G/0.5 | G/0.5 F/2 C/0.5 |
              D/3 | D/0.25 C/0.75 A#- A- | G/2 F/0.5 G/0.5 | A/0.5 A# C+/0.5 D+ |
              A#/0.5 C+/2.5 | A G F | G/3`,
  },
  {
    id: 'jersey-nuvvadiginadhey-bgm',
    credits: { music: 'Anirudh Ravichander', film: 'Jersey', year: 2019 }, // for the YouTube title and description (src/video/description.js)
    title: 'Jersey Movie BGM (piano melody)',
    level: 'Decoded songs',
    bpm: 80,
    decoded: true,
    scale: 'F major',
    hint: "Right-hand melody from your Songscription sheet, in F major, on the normal layout: S (C, Sa), D F G (D E F, Ri Ga Ma), H J (G A, Pa Da), L (high C, Sa'). Almost all of it rocks H J H J (G A, Pa Da) in even eighths. Its first two bars each run from a low S (C) to a long H (G); bar 2 touches L (high C) just before it. Bars 3 and 4 go S H J H L (C G A G C′) and settle J H (A G). Then it sinks to G F G D (F E F D) and rocks G H G H (F G F G). It ends rising G H L (F G, high C). 80 BPM: try 75% first.",
    // Right hand only, from the user's Songscription sheet "Jersey - BGM | Nuvvadiginadhey | Nani &
    // Shraddha Srinath | Anirudh Ravichander | Gowtam Tinnanuri", F major (one flat), 4/4 with one
    // 2/4 bar (bar 4), q = 80, 11 bars, as written (C4 to F5), which fits the normal layout.
    // Tied notes joined (a note tied over a bar line sits in the bar it starts in).
    // The closing half rest is left out.
    // The first line's mixed 16ths and eighths made even eighths, like bar 7 (user, 2026-12-10), so
    // bars 1 to 3 run longer than the sheet's (bar 1's G A G~G A G A G A is four G A pairs);
    // then bar 5 the same way (five G A pairs, then one taken out, so four) and the opening C an eighth (user, 2026-12-10).
    // The A B♭ flicker, the leap to high F and the closing A (from the eighth rest in bar 9 to the end)
    // taken out (user, 2026-12-10): it ends on bar 8's long G.
    // The first bar runs on to the first long G, and the C G A after it starts the next bar (user, 2026-12-10);
    // the rest laid out the same way: four bars, each from a low C to a long G.
    // Then every bar made 8 beats (user, 2026-12-10): the first long G 2.5 beats (was 2), the last 2.5 (was 4).
    // Bars 5 to 10 from the user's next Songscription sheet, its continuation (q = 89, 4/4, a C G A
    // pickup and 11 bars, C4 to C5; user, 2026-12-10), notes and lengths as written, tied notes joined,
    // its closing half rest left out. Bars are laid out by phrase: 5 and 6 from each low C to its G
    // (8 beats), 7 the F E F D F G F G that follows (5.5), 8 from the next low C (8), 9 the two rising
    // F G C′ (8) and 10 the closing A B♭ A G C′ (6). The whole song plays at 80 BPM, not the sheet's 89.
    // Then (user, 2026-12-10) the first line (bars 1-2, which bars 3-4 repeat) taken out, and the end
    // after the first F G C′: the second F G C′ and the closing A B♭ A G C′. Eight bars are left.
    pattern: `C/0.5 G/0.5 A/0.5 G/0.5 A/0.5 G/0.5 A/0.5 G/0.5 A/0.5 G/0.5 A/0.5 G/2.5 |
              C/0.5 G/0.5 A/0.5 G/0.5 A/0.5 G/0.5 A/0.5 G/0.5 A/0.5 G/0.5 C+/0.5 G/2.5 |
              C/0.5 G/0.5 A/0.5 G/0.5 C+/0.5 A/1.5 G/0.5 A/0.5 C+/0.5 A G/1.5 |
              C/0.5 G/0.5 A/0.5 G/0.5 C+/0.5 A/1.5 G/0.5 A/0.5 C+/0.5 A G/1.5 |
              F/0.5 E/0.5 F/0.5 D F/1.5 G/0.5 F/0.5 G/0.5 |
              C E/1.5 F/0.5 E/0.5 F/0.5 D F/1.5 G/0.5 F/0.5 G/0.5 |
              F G/0.5 C+/2.5`,
  },
  {
    id: 'like-a-god',
    credits: { song: 'Like A God', artist: 'The Weeknd' }, // for the YouTube title and description (src/video/description.js)
    title: 'Like A God (piano melody)', // the sheet says "The Weeknd - Like A God (Official Audio)"
    level: 'Decoded songs',
    bpm: 91,
    decoded: true,
    scale: 'E minor',
    // the tune climbs to F♯5, so the keys slide two places for this song (row = D4…A5)
    layout: -2,
    hint: "Right-hand melody from your Songscription sheet, in E minor (one sharp, F♯). The keys slide two places for this song: A (D), S (E), R (F♯), F G H (G A B), K L (high D E), [ (high F♯). It opens S S R F G H K and a long L, then L L L (E E F♯ G A B D, a long high E and three more), then climbs again S R F G H K. L [ L K H K H (E F♯ E D B D B) leads into three lines of G F S A S (A G E D E), each ending on a long S. Then G H G F S A F S, and three calls up: H K L, K G H, H [ L (B D E, D A B, B F♯ E). 91 BPM: try 75% first.",
    // Right hand only, from the user's Songscription sheet "The Weeknd - Like A God (Official Audio)",
    // E minor (one sharp, F♯), 4/4, q = 91, 12 bars, as written (D4 to F♯5). Tied notes joined into
    // the bar they start in (bar 1's high E runs on through bar 2, bar 8's E into bar 9's half, and
    // the E, B, E that end bars 9 to 11 into the next bar's first note). The opening dotted-eighth
    // rest is kept, so the first E falls just before beat 2; the closing rests are left out.
    // Chords: Em | Am | Em | Am | C | Am | C | Am | Em | Am | Em | Am
    // Bar 2's whole E (tied from bar 1's 16th) is a half, without the tied 16th, and then three
    // quarter-note E's, with no quarter rest after them, 0.25 beat less than the sheet's (the user, 2026-12-15; a quarter-note triplet, three dotted eighths and three
    // dotted quarters were tried and dropped the same day).
    pattern: `r/0.75 E/0.25 E/0.5 F#/0.25 G/0.75 A/0.5 B/0.5 D+/0.25 E+/2 E+ E+ E+ |
              E/0.5 F#/0.25 G/0.75 A/0.25 B/0.75 D+/0.5 |
              E+/0.5 F#+/0.25 E+/0.75 D+/0.5 B/0.5 D+/0.5 B |
              A/0.5 G/0.5 E/0.5 D/0.25 E/2.25 |
              A/0.5 G/0.5 E/0.5 D/0.25 E/2.25 |
              A/0.5 G/0.5 E/0.5 D/0.25 E/2.25 |
              A/0.5 B/0.5 A/0.5 G/0.25 E/0.75 D/0.5 G/0.5 E/2.5 |
              r/0.5 B/0.5 D+/0.5 E+/2.5 |
              r/0.5 D+/0.5 A/0.5 B/2.5 |
              r/0.5 B/0.5 F#+/0.5 E+/1.5`,
  },
  {
    id: 'tum-hi-ho',
    credits: { song: 'Tum Hi Ho', music: 'Mithoon', film: 'Aashiqui 2', year: 2013 }, // for the YouTube title and description (src/video/description.js)
    title: 'Tum Hi Ho (piano melody)', // the sheet says "\"Tum Hi Ho\" Aashiqui 2 Full Song With Lyrics | Aditya Roy Kapur, Shraddha Kapoor"
    level: 'Decoded songs',
    bpm: 94,
    decoded: true,
    scale: 'F minor',
    layout: -2, // E♭4 to G5 since the chorus (bars 17 to 27) was added: the row runs D4 to A5
    hint: "Right-hand melody from your three Songscription sheets, in F minor (four flats). The keys slide two places for this song, so D is on A: W (E♭), D (F), F (G), T (A♭), Y (B♭), J (high C), I (high D♭), O (high E♭), L (high E, once), ; (high F), ' (high G). It opens J, then T Y and a long Y (C, A♭ B♭~), twice. Then F Y T and a long T, F D, and F W D D F T Y climbing back up. From bar 9 it rocks Y J Y J (B♭ C), then T Y T Y (A♭ B♭), each line slipping down at its end, and bar 16 holds D (F). Then the chorus: ; ; O into O and a long ; (F F E♭, E♭ F~), up to ' and down ' O O J; twice. Next it circles I J I (D♭ C D♭) around a long J, climbs D F F D F F up to I, and the last bars go J ; (C F) and L ; ; (E F F) down to T. 94 BPM: try 75% first.",
    // Right hand only, from the user's Songscription sheet ""Tum Hi Ho" Aashiqui 2 Full Song With
    // Lyrics | Aditya Roy Kapur, Shraddha Kapoor", F minor (four flats), 4/4, q = 94: an A♭ B♭
    // sixteenth pickup and 11 bars, as written (E♭4 to C5), which fits the normal layout.
    // Tied notes joined (the B♭ and A♭ tied into dotted quarters, the F eighths in bars 4 and 8,
    // bar 2's B♭ into its half).
    // The opening A♭ B♭ pickup taken out (user, 2026-12-11): it starts on bar 1's C.
    // Bars 12 to 19 from the user's next Songscription sheet, its continuation (q = 94, 4/4, 12 bars,
    // E♭4 to F5; user, 2026-12-11). Its bars 1 to 4 overlap bars 8 to 11 here (the E♭ F G A♭ B♭ climb,
    // then Fm | Cm7 | B♭m7 rocking B♭ C and A♭ B♭), so this sheet's versions are kept and the new
    // sheet joins at its bar 5 (G, a long F, then the B♭ C rocking again). Tied notes joined
    // (bar 17's F into its dotted half), its closing eighth rest left out.
    // Chords: Fm/A♭ | B♭m7 | E♭ | Cm7 D♭ | Fm | B♭m7 | E♭ | Cm7 D♭ | Fm | Cm7 | B♭m7 |
    //   Fm | | Cm7 | B♭m7 | Fm
    // The last bar's G made a quarter (1 beat, was a dotted eighth; 1.5 tried and reverted) and its F 3 beats, so the bar stays 4 (user, 2026-12-11).
    // Bars 13 and 14 end B♭ A♭ G (sixteenths) like bars 9 and 10, not the new sheet's B♭ A♭ eighths (user, 2026-12-11).
    // Then the last three bars (the high C F E♭ … ending, B♭m7/D♭ D♭maj7/A♭ | E♭sus4 E♭/B♭) taken
    // out (user, 2026-12-11): it ends on bar 16's long F.
    // Bars 17 to 27 from the user's third Songscription sheet (2026-12-14; q = 94, 4/4, a 1.5-beat
    // pickup F F E♭ and 11 bars, E♭4 to G5). It doesn't overlap the bars above (its chords, Fm | D♭ |
    // Cm | D♭ | Cm | B♭m | A♭ | B♭m | Fm | E♭ | A♭ | C, start a new part), so it follows bar 16:
    // its pickup takes the last 1.5 beats of bar 16's F (now 1.5 beats, was 3). Tied notes joined
    // (the F's in bars 17 and 19, bar 22's C, bar 23's E♭, bar 24's C). Bar 26 ends on an eighth
    // triplet (rest, C, F); bar 27's E is a natural (♮E, under a C chord). The sheet stops mid-phrase
    // on bar 27's A♭. G5 needs layout -2, so the whole song moved to it.
    pattern: `C+ G#/0.5 A#/2 G#/0.25 A#/0.25 | C+ G#/0.5 A#/2.5 |
              G A#/0.5 G#/2 G/0.25 F/0.25 | G D#/0.5 F G/0.5 G#/0.5 A#/0.5 |
              C+ G#/0.5 A#/2 G#/0.25 A#/0.25 | C+ G#/0.5 A#/2 G/0.25 G/0.25 |
              G A#/0.5 G#/2 G/0.25 F/0.25 | G D#/0.5 F G/0.5 G#/0.5 A#/0.5 |
              A#/0.5 C+ A#/0.5 C+ A#/0.5 G#/0.25 G/0.25 |
              A#/0.5 C+ A#/0.5 C+ A#/0.5 G#/0.25 G/0.25 |
              G#/0.5 A# G#/0.5 A# G#/0.5 G/0.25 F/0.25 |
              G/0.5 F/1.5 G/0.5 G#/0.5 A#/0.5 G#/0.5 |
              A#/0.5 C+ A#/0.5 C+ A#/0.5 G#/0.25 G/0.25 |
              A#/0.5 C+ A#/0.5 C+ A#/0.5 G#/0.25 G/0.25 |
              G#/0.5 A# G#/0.5 A# G#/0.5 G/0.25 F/0.25 |
              G F/1.5 F+/0.5 F+/0.5 D#+/0.5 |
              D#+/0.5 F+/2.5 F+/0.5 G+/0.5 |
              G+/0.5 D#+/0.5 D#+/0.5 C+/0.5 r/0.5 C+/0.5 C+/0.5 C#+/0.5 |
              C#+/0.5 F+/2.5 F+/0.5 G+/0.5 |
              G+/0.5 D#+/0.5 D#+/0.5 C+/0.5 r/0.5 C#+/0.5 C#+/0.5 C+/0.5 |
              C#+ C+/0.5 C#+/0.5 C#+/0.5 C+ G#/0.5 |
              G#/0.5 C+/0.25 C#+/0.25 C+/1.5 C#+/0.5 C#+/0.5 C+/0.5 |
              C#+ C#+/0.5 D#+/1 C+ A#/0.5 |
              A#/0.5 C+/0.25 C#+/0.25 C+/2 D#/0.5 F/0.5 |
              F/0.5 G/0.5 G/0.5 F/0.5 G G/0.5 C#+/0.5 |
              C#+/0.5 C+/0.5 C+/0.5 A#/0.5 C+ r/0.333 C+/0.333 F+/0.334 |
              E+/0.5 F+/0.5 F+/0.5 C+/0.5 C+/0.5 A#/0.5 A#/0.5 G#/0.5`,
  },
  {
    id: 'chilipiga-choosthavala',
    credits: { song: 'Chilipiga Choosthavala', music: 'Harris Jayaraj', film: 'Orange', year: 2010 }, // for the YouTube title and description (src/video/description.js)
    title: 'Chilipiga Choosthavala (piano melody)', // the sheet says "Chilipiga Choosthavala Video Song | Orange Video Songs 4K | Ram Charan | Genelia | Vega Music"
    level: 'Decoded songs',
    bpm: 94,
    decoded: true,
    scale: 'C major',
    // the tune runs C4 to G5, so the keys slide one place down for this song (C on A, row = C4…G5;
    // layout -2, D4…A5, until the low E C ending, user 2026-12-11)
    layout: -1,
    hint: "Right-hand melody from your Songscription sheet, in C major with one B♭. The keys slide one place for this song, so C is on A: D F (low E F), G H J (G A B), U (B♭), K (high C), L ; ' Enter (high D E F G). It opens with a quick K L ; ' run (C D E F), then ; K (E C) and G K (G C), over and over. Each line climbs G K K L to a long L (G C C D, a long D), then the quick K L ; ' run starts it again. The second time the long L falls to K, then K Enter and a long Enter (C G, a long high G). Then ' ' ' ' ' ' Enter (six F's and a G) and ; K (E C), then G H H U H and a long G (G A A B♭ A, a long G). The K Enter call and the F's come again, then ; K, G H K U H and a long G. It winds down K K L H and a long F (C C D A, a long low F), then F F F F F G (low F's and a G) and ends low, D A (E C). 94 BPM: try 75% first.",
    // Right hand only, from the user's Songscription sheet "Chilipiga Choosthavala Video Song | Orange
    // Video Songs 4K | Ram Charan | Genelia | Vega Music", C major, 4/4, q = 94: a C D E F sixteenth
    // pickup and 11 bars, as written (G4 to G5), which fits layout -2 (now -1, see above). Tied notes joined (the C in
    // bar 1, each D tied into its dotted half, bar 9's G into its dotted half). Read from a small
    // screenshot: bar 1's last beat as a C eighth tied over, then two E sixteenths.
    // Bar 17's D taken out and its length given to the C after it (C 0.75 beats; user, 2026-12-11).
    // Then its third C made an eighth, the A G one A eighth and the second C a quarter, so it is C/0.5 C C/0.5 A/0.5 F/1.5 (user, 2026-12-11).
    // Then that D split back out of the third C, and the D C made one D eighth (C/0.5 C D/0.5 A/0.5 F/1.5; user, 2026-12-11).
    // Bars 11 and 15 open with one E quarter, its E D eighths merged (user, 2026-12-11).
    // Bar 8's second D joined into the long D, a tie, not a new note (user, 2026-12-11).
    // Bars 11 to 18 from the user's next Songscription sheet, its continuation (q = 94, 4/4 with one
    // flat, a C pickup and 11 bars, C4 to G5; user, 2026-12-11). Its pickup and bars 1 and 2 (C, the
    // long high G, the six F's and a G) overlap bars 9 and 10 here, so this sheet's versions are kept,
    // and the new sheet joins at its bar 3 (E D C, G A A B♭), in place of the first sheet's last bar
    // (E C, where it was cut off). Tied notes joined (each B♭ into the next bar's eighth, the G
    // quarters, the C in bar 17). Bar 17's run read as C, C~C D, C A G, a long F. The closing E D C
    // (E4 D4 C4) was played an octave up, as layout -2 has no C4; the closing rest is left out.
    // Then (user, 2026-12-11) the ending put back down, E4 D4 C4 (the E D made one E eighth, split
    // again, then one E again), with the song moved to layout -1 so C4 has a key.
    // Chords: G | C | F | C | Gm | C | F | C | Gm | C F | | C
    pattern: `r/3 C+/0.25 D+/0.25 E+/0.25 F+/0.25 |
              E+ C+ G/0.5 C+ E+/0.25 E+/0.25 |
              E+ C+ G/0.5 C+/1.5 |
              C+ G G/0.5 C+/0.5 C+/0.5 D+/3.5 C+/0.25 D+/0.25 E+/0.25 F+/0.25 |
              E+ C+ G/0.5 C+ E+/0.5 |
              E+ C+ G/0.5 C+/1.5 |
              C+ G G/0.5 C+/0.5 C+/0.5 D+/4 C+/0.5 |
              C+/0.5 G+/3.5 |
              r/0.5 F+/0.5 F+/0.5 F+/0.5 F+/0.5 F+/0.5 F+/0.5 G+/0.5 |
              E+ C+ G/0.5 A/0.5 A/0.5 A#/1 A/0.5 G/2 r/0.5 C+/0.5 |
              C+/0.5 G+/3.5 |
              r/0.5 F+/0.5 F+/0.5 F+/0.5 F+/0.5 F+/0.5 F+/0.5 G+/0.5 |
              E+ C+ G/0.5 A/0.5 C+/0.5 A#/1 A/0.5 G/2 r/0.5 G/0.25 A/0.25 |
              C+/0.5 C+ D+/0.5 A/0.5 F/1.5 |
              r/0.5 F/0.5 F/0.5 F/0.5 F F/0.5 G/0.5 |
              E/0.5 C`,
  },
  {
    id: 'yuvaraju-guitar-bgm',
    credits: { music: 'Ramana Gogula', film: 'Yuvaraju', year: 2000 }, // for the YouTube title and description (src/video/description.js)
    title: 'Yuvaraju Movie BGM', // named by the user (2026-12-13); the sheet says "Yuvaraju guitar bgms || mahesh || yuvaraju"
    level: 'Decoded songs',
    bpm: 95,
    decoded: true,
    scale: 'A minor',
    layout: 2, // C on F, so E is low B♭ (B♭3 in the Gm bar)
    hint: "Right-hand melody from your Songscription sheet, in A minor, on the low layout (C on F): E (low B♭), F G H J K (C D E F G), L (A), ; (B), ' (high C). It opens with a quick H (E) into a long L then H L H (A, E A E), a long G then H L (D, E A), a long ; then L ' ; (B, A C B), and a long L, twice. Then F G H J (C D E F) runs up into K L K (G A, a long G) and H G F, the same over E (B♭), then H J H (E F E), and the opening comes back to end on a long L (A). 95 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Yuvaraju guitar bgms || mahesh ||
    // yuvaraju" (Yuvaraju, 2000), no sharps or flats, 4/4, q = 95, 12 bars, B♭3 to C5.
    // Tied notes joined. An E eighth pickup added at the start,
    // as before the repeat in bar 4 (the user, 2026-12-13). In the G and Gm bars the note after
    // the tied G (or B♭) is joined into it, one long note (the user, 2026-12-13).
    // The opening (pickup E, bars 1 to 3 and the long A) is played again at the end, in place of
    // the closing half rest (the user, 2026-12-13); an octave up was tried and dropped the same day.
    // Chords: Am | Dm | G | Am | Am | Dm | G | Am | G | Gm | G | Am
    pattern: `E/0.5 |
              A/2.5 E/0.5 A/0.5 E/0.5 |
              D/3 E/0.5 A/0.5 |
              B/2.5 A/0.5 C+/0.5 B/0.5 |
              A/3 r/0.5 E/0.5 |
              A/2.5 E/0.5 A/0.5 E/0.5 |
              D/3 E/0.5 A/0.5 |
              B/2.5 A/0.5 C+/0.5 B/0.5 |
              A/3 C/0.25 D/0.25 E/0.25 F/0.25 |
              G/0.5 A/0.25 G/2.25 E/0.25 D/0.25 C/0.5 |
              A#-/0.5 C/0.25 A#-/2.25 C/0.25 D/0.25 E/0.25 F/0.25 |
              G/0.5 A/0.25 G/2.25 r/0.5 C/0.5 |
              E/0.5 F/0.25 E/1.25 r/1.5 E/0.5 |
              A/2.5 E/0.5 A/0.5 E/0.5 |
              D/3 E/0.5 A/0.5 |
              B/2.5 A/0.5 C+/0.5 B/0.5 |
              A/3`,
  },
  {
    id: 'materani-chinnadani',
    credits: { song: 'Materani Chinnadani', music: 'Ilaiyaraaja', film: 'O Papa Lali', year: 1990, tamil: { song: 'Mannil Indha Kaadhal', film: 'Keladi Kanmani' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Materani Chinnadani (piano melody)', // the sheet says "Materani Chinnadani telugu song||#materanichinnadani||#SPBalasubramanyam||#Radhika||#opapalali||SPB"
    level: 'Decoded songs',
    bpm: 75,
    decoded: true,
    scale: 'C minor',
    hint: "Right-hand melody from your Songscription sheet, in C minor (three flats, with B natural). On the usual keys: R (E♭), G (F), H (G), U (A♭), I (B♭), K (B), L (high C), ; (D), [ (E♭). Each line opens after a short rest with a quick H G R H (G F E♭ G), then L K L ; (C B C D). Next comes L K and a quick L ; [ ; (C D E♭ D), L I (C B♭) and a long H (G). The second time it starts H R G H (G E♭ F G) and goes L K L ; as before. Then H H U H (G G A♭ G), G H H G H (F G G F G) and U H with a long H (A♭ G, a long G), twice, ending on that long G. Then the whole tune plays once more. 75 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Materani Chinnadani telugu
    // song||#materanichinnadani||#SPBalasubramanyam||#Radhika||#opapalali||SPB", three flats
    // (C minor: the B's are naturals next to C), 4/4, q = 75, 9 bars, E♭4 to E♭5, no ties.
    // Bar 9 (G E♭ F G, C B C, where the sheet is cut off) left out, so the song ends on bar 8's long G (user, 2026-12-14).
    // Then bars 1 to 8 played twice through (user, 2026-12-14).
    // Bar 3's C D E♭ run made C D eighths, as in bar 1, so bars 1 and 3 are the simple C D and bars 2
    // and 4 keep the quick C D E♭ D (user, 2026-12-14; bars 2 and 4 were made C D and put back the same day).
    // Bars 2 and 4 end on one G of 1 beat, the G F joined (user, 2026-12-14). Joining bars 5 to 8's
    // G G pairs was a misreading of that, tried and reverted the same day.
    pattern: `r/0.5 G/0.25 F/0.5 D#/0.5 G/0.25 C+/0.75 B/0.25 C+/0.5 D+/0.5 |
              C+/0.75 B/0.25 C+/0.25 D+/0.25 D#+/0.25 D+/0.25 C+/0.75 A#/0.25 G/1 |
              r/0.5 G/0.25 D#/0.5 F/0.5 G/0.25 C+/0.75 B/0.25 C+/0.5 D+/0.5 |
              C+/0.75 B/0.25 C+/0.25 D+/0.25 D#+/0.25 D+/0.25 C+/0.75 A#/0.25 G/1 |
              r/0.5 G/0.25 G/0.5 G#/0.5 G/0.25 F/0.25 G/0.25 G/0.75 F/0.5 G/0.25 |
              G#/0.75 G/0.25 G/3 |
              r/0.5 G/0.25 G/0.5 G#/0.5 G/0.25 F/0.25 G/0.25 G/0.75 F/0.5 G/0.25 |
              G#/0.75 G/0.25 G/3 |
              r/0.5 G/0.25 F/0.5 D#/0.5 G/0.25 C+/0.75 B/0.25 C+/0.5 D+/0.5 |
              C+/0.75 B/0.25 C+/0.25 D+/0.25 D#+/0.25 D+/0.25 C+/0.75 A#/0.25 G/1 |
              r/0.5 G/0.25 D#/0.5 F/0.5 G/0.25 C+/0.75 B/0.25 C+/0.5 D+/0.5 |
              C+/0.75 B/0.25 C+/0.25 D+/0.25 D#+/0.25 D+/0.25 C+/0.75 A#/0.25 G/1 |
              r/0.5 G/0.25 G/0.5 G#/0.5 G/0.25 F/0.25 G/0.25 G/0.75 F/0.5 G/0.25 |
              G#/0.75 G/0.25 G/3 |
              r/0.5 G/0.25 G/0.5 G#/0.5 G/0.25 F/0.25 G/0.25 G/0.75 F/0.5 G/0.25 |
              G#/0.75 G/0.25 G/3`,
  },
  {
    id: 'materani-chinnadani-2',
    credits: { song: 'Materani Chinnadani', music: 'Ilaiyaraaja', film: 'O Papa Lali', year: 1990, tamil: { song: 'Mannil Indha Kaadhal', film: 'Keladi Kanmani' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Materani Chinnadani (piano melody)', // "2" dropped by the user (2026-12-19); the sheet says "Materani Chinnadani telugu song||#materanichinnadani||#SPBalasubramanyam||#Radhika||#opapalali||SPB"
    level: 'Decoded songs',
    bpm: 150,
    decoded: true,
    chromatic: true, // its B naturals (and A naturals in bars 9 to 12) are about 11% of the notes
    barBeats: 4, // the closing F is tied over the bar line, so the sheet draws bars of 4 itself
    scale: 'C minor',
    hint: "Right-hand melody from your second Songscription sheet, in C minor (three flats, with B natural), on the usual keys: S (C), D (D), R (E♭), G (F), H (G), J (A), I (B♭), K (B), L (high C), ; (D), [ (E♭), Enter (F). All quick eighths. It opens H [ ; [, L K L ; (G E♭ D E♭, C B C D), then [ H L K, L [ ; [, twice. Then [ ; [ ;, L K L ; and [ H L K, L H G R (going down to E♭), twice. Then lower: S R D R, G I J (C E♭ D E♭, F B♭ A), and H I J I, H H (G B♭ A B♭, G G), twice. Then [ ; ; [ four times over two bars, S R D R G G G H, H K K K, L ; ; [, reaching [ and a long Enter (E♭, then F held for two whole notes and more). Then the sung tune from your first sheet goes on, at the same speed: H G R H, L K L ; (G F E♭ G, C B C D) and the rest, as in Materani Chinnadani, once through, ending on a long H (G). 150 BPM, so start at 50%.",
    // Right hand only, from the user's second Songscription sheet with the same title as
    // 'materani-chinnadani' (2026-12-19), three flats (C minor, B's natural, A natural in bars 9 to 12),
    // 4/4, q = 150, 17 bars, C4 to F5, no ties. It shares no bars with the first sheet, so it is a song of its own.
    // Bar 16's quarter B made two eighth B's (the user, 2026-12-19).
    // After it, the first sheet's tune ('materani-chinnadani', q = 75) goes on as its continuation,
    // lengths doubled for q = 150, so each of its bars is two bars here (the user, 2026-12-19). Its
    // opening half-beat rest (a beat here) is left out: the closing F's tied last beat fills it.
    // Only its first time through (bars 1 to 8); the repeat of them left out (the user, 2026-12-19).
    // The closing F (an eighth, then the sheet's rests) tied to two whole notes, 8.5 beats (the user, 2026-12-19; one whole note first).
    // Chords: Cm | | | | | | | | Cm B♭ | E♭ Fm/C | Cm B♭ | E♭ Fm/C | Cm | | | G/D Cm | Cm
    pattern: `G/0.5 D#+/0.5 D+/0.5 D#+/0.5 C+/0.5 B/0.5 C+/0.5 D+/0.5 |
              D#+/0.5 G/0.5 C+/0.5 B/0.5 C+/0.5 D#+/0.5 D+/0.5 D#+/0.5 |
              G/0.5 D#+/0.5 D+/0.5 D#+/0.5 C+/0.5 B/0.5 C+/0.5 D+/0.5 |
              D#+/0.5 G/0.5 C+/0.5 B/0.5 C+/0.5 D#+/0.5 D+/0.5 D#+/0.5 |
              D#+/0.5 D+/0.5 D#+/0.5 D+/0.5 C+/0.5 B/0.5 C+/0.5 D+/0.5 |
              D#+/0.5 G/0.5 C+/0.5 B/0.5 C+/0.5 G/0.5 F/0.5 D#/0.5 |
              D#+/0.5 D+/0.5 D#+/0.5 D+/0.5 C+/0.5 B/0.5 C+/0.5 D+/0.5 |
              D#+/0.5 G/0.5 C+/0.5 B/0.5 C+/0.5 G/0.5 F/0.5 D#/0.5 |
              C/0.5 D#/0.5 D/0.5 D#/0.5 F/0.5 A#/0.5 A |
              G/0.5 A#/0.5 A/0.5 A#/0.5 G G |
              C/0.5 D#/0.5 D/0.5 D#/0.5 F/0.5 A#/0.5 A |
              G/0.5 A#/0.5 A/0.5 A#/0.5 G G |
              D#+/0.5 D+/0.5 D+/0.5 D#+/0.5 D#+/0.5 D+/0.5 D+/0.5 D#+/0.5 |
              D#+/0.5 D+/0.5 D+/0.5 D#+/0.5 D#+/0.5 D+/0.5 D+/0.5 D#+/0.5 |
              C/0.5 D#/0.5 D/0.5 D#/0.5 F/0.5 F/0.5 F/0.5 G/0.5 |
              G/0.5 B/0.5 B/0.5 B/0.5 C+/0.5 D+/0.5 D+/0.5 D#+/0.5 |
              D#+/0.5 F+/8.5 |
              G/0.5 F D# G/0.5 C+/1.5 B/0.5 C+ D+ |
              C+/1.5 B/0.5 C+/0.5 D+/0.5 D#+/0.5 D+/0.5 C+/1.5 A#/0.5 G/2 |
              r G/0.5 D# F G/0.5 C+/1.5 B/0.5 C+ D+ |
              C+/1.5 B/0.5 C+/0.5 D+/0.5 D#+/0.5 D+/0.5 C+/1.5 A#/0.5 G/2 |
              r G/0.5 G G# G/0.5 F/0.5 G/0.5 G/1.5 F G/0.5 |
              G#/1.5 G/0.5 G/6 |
              r G/0.5 G G# G/0.5 F/0.5 G/0.5 G/1.5 F G/0.5 |
              G#/1.5 G/0.5 G/6`,
  },
  {
    id: 'nene-kani-nenai',
    credits: { song: 'Nene Kani Nenai Undaga', music: 'Yuvan Shankar Raja', film: 'Sikindar', year: 2014, tamil: { song: 'Kaadhal Aasai', film: 'Anjaan' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Nene Kani Nenai Undaga Interlude Piano Notes', // named by the user (2026-12-29); the sheet says "Sikindar - Nene Kani Nenai Undaga Telugu Song Video | Suriya, Samantha | Yuvan"
    level: 'Decoded songs',
    bpm: 81,
    decoded: true,
    // Its | bars mark where each bar starts, but notes tied over a bar line are written once, so the
    // sheet draws its bars from barBeats (src/songs/sheet.js): a 1-beat pickup, then bars of 4.
    barBeats: [1, 4],
    chromatic: true, // its C naturals (a raised Ma against Sa = G♭) are about 11% of the notes
    scale: 'F♯ major', // the sheet writes it G♭ major (six flats); the Scales tab spells it F♯
    // D♭4 to G♭5: only the one-step layout (C on A, row = C4…G5) holds both ends
    layout: -1,
    hint: "Right-hand melody from your Songscription sheet, in G♭ major (six flats; the app calls it F♯ major), on keys moved one place: A is C, W (D♭4), E (E♭4), F (F), T (G♭), Y (A♭), U (B♭), J (C♭, the B), K (C), O (high D♭), P (high E♭), ' (high F), ] (high G♭). It opens on T, then long ' and P (F, E♭) with quick ] and O after them. Next K O, U O, Y K (C D♭, B♭ D♭, A♭ C) into a long T (G♭). The busy middle is K O O K over and over, rising to ] P and J O (G♭ E♭, C♭ D♭), then U O, Y U, T Y down to E (E♭). Then O O ] P O falls to J J U U J U and back up to O, twice, and O keeps coming back over a line that steps down: U O U O, Y O Y O, T O T O, F O F O (B♭, A♭, G♭, F). The O O ] P O line returns to finish. 81 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Sikindar - Nene Kani Nenai Undaga
    // Telugu Song Video | Suriya, Samantha | Yuvan" (Sikindar, 2014, music Yuvan Shankar Raja;
    // Tamil Anjaan), G♭ major (6 flats), 4/4, q = 81, a 1-beat pickup and 10 bars, D♭4 to G♭5.
    // Tied notes are joined into one (bar 1's F and E♭ quarters into their dotted eighths, 1.75
    // beats; bar 2's G♭ into bar 3's eighth, 1.25; bar 3's B♭ eighths, 1; the D♭ into bar 4, 1;
    // bar 9's D♭ into bar 10, 1). The naturals: C in bars 2, 5, 7 and 10; ♭C (= B) at the end of
    // bars 5 and 7, and the plain C's of bar 9 are C♭ (= B) by the key.
    // The continuation (bar 9 on) is from the user's Songscription MIDI file "Sikindar - Nene Kani
    // Nenai Undaga ... (as played).mid" (2026-12-29; tools/midi-to-pattern.py), which starts a little
    // before the sheet and runs 4 bars past it. Bars 9 and 10, in both, follow the file: its
    // B♭ B♭ C♭ B♭ turn comes all three times. Bars 1 to 8 stay as the sheet has them: the file's
    // version of them was tried and reverted the same day (the user: "previous one was only nice"),
    // except the end of bar 6, which is the file's B♭ G♭ A♭ E♭ (the user, the same day; the sheet
    // has quick pairs there, B♭ A♭ G♭, A♭ G♭ E♭), and bar 8's B♭, a full 0.25 as in the file (the
    // sheet has a quick B♭ A♭ pair); the rest of bar 8 stays the sheet's.
    // The rest after bar 12 is given to the D♭ before it, and the last D♭ is held to the end of its
    // bar, where the file starts a next phrase and stops (one short C♭, left out).
    // Chords (the sheet's bars): G♭ | E♭m7 | A♭7 | D♭ | B♭m7 | G♭ A♭m7 | D♭sus4 | G♭ A♭m7 | D♭sus4 D♭ | G♭ | G♭
    pattern: `F# |
              F+/1.75 F#+/0.25 D#+/1.75 C#+/0.25 |
              C+/0.75 C#+/0.25 A#/0.75 C#+/0.25 G#/0.75 C+/0.25 G#/0.25 F#/1.25 |
              F#/0.25 G#/0.25 G#/0.25 A#/0.25 A#/1 G#/0.25 A#/0.25 A#/0.25 C#+/0.25 C#+/1 |
              A#/0.25 C#+/0.25 C#+/0.25 D#+/0.25 D#+/0.25 F+/0.25 F+/0.25 F#+/0.25 F#+/0.25 F+/0.25 F+/0.25 D#+/0.25 D#+/0.25 C#+/0.25 |
              C+/0.25 C#+/0.25 C#+/0.25 C+/0.25 C#+/0.25 C#+/0.25 C+/0.25 C#+/0.25 C+/0.25 C#+/0.25 F#+/0.25 D#+/0.25 B/0.75 C#+/0.25 |
              A#/0.75 C#+/0.25 G#/0.75 A#/0.25 F#/0.75 G#/0.25 D# |
              C+/0.25 C#+/0.25 C#+/0.25 C+/0.25 C#+/0.25 C#+/0.25 C+/0.25 C#+/0.25 C+/0.25 C#+/0.25 F#+/0.25 D#+/0.25 B/0.75 C#+/0.25 |
              A#/0.75 C#+/0.25 G#/0.75 A#/0.25 F#/0.25 G#/0.25 F#/0.25 G#/0.25 D#/0.25 F/0.25 C# |
              r/0.75`,
  },
  {
    id: 'undiporaadhey',
    credits: { song: 'Undiporaadhey', music: 'Radhan', film: 'Hushaaru', year: 2018 }, // for the YouTube title and description (src/video/description.js)
    title: 'Undiporaadhey (piano melody)', // the sheet says "Undiporaadhey Full Video Song || Hushaaru Songs || Radhan || Sree Harsha Konuganti | Telugu Songs"
    level: 'Decoded songs',
    bpm: 89,
    decoded: true,
    // Notes tied over a bar line are written once, so the sheet draws its bars from barBeats
    // (src/songs/sheet.js): a 1-beat pickup, then bars of 4.
    barBeats: [1, 4],
    scale: 'A♯ minor',
    layout: -2, // B♭4 to A♭5: the row runs D4 to A5
    hint: "Right-hand melody from your Songscription sheet, in B♭ minor (five flats). The keys slide two places for this song, so D is on A: T (A♭), Y (B♭), I (high D♭), O (high E♭), ; (high F), ] (high A♭). It opens Y I into a long O and a long ; (B♭ D♭, E♭ F). Then the run ; I O O ; O I settles on a long I (D♭). Bar 4 jumps up to ] (A♭) and holds O; bar 6 rests on a long Y, and the end climbs Y I I O to a long ; (F). 89 BPM, so try 75% first.",
    // Right hand only, from the user's Songscription sheet "Undiporaadhey Full Video Song ||
    // Hushaaru Songs || Radhan || Sree Harsha Konuganti | Telugu Songs", B♭ minor (5 flats), 4/4,
    // q = 89, a 1-beat pickup and 8 bars, B♭4 to A♭5. Grace notes (the E♭ before F in bars 2
    // and 5) left out. Tied notes are joined into the bar they start in (bar 1's F's, 2 and 1.5
    // beats; bar 2's D♭ into bar 3, 3.25; bar 4's E♭ into bar 5, 3; bar 7's F into bar 8, 5).
    // Flats as sharps: A♭ = G#, B♭ = A#, D♭ = C#, E♭ = D#.
    // Chords: (pickup) | B♭m7 Fm7 B♭m7 | | Fm7/A♭ B♭m7 | | Fm7/A♭ B♭m7 | Fm7/A♭ B♭m7 | Fm7/A♭ G♭maj7 |
    pattern: `A#/0.5 C#+/0.5 |
              D#+/1.5 F+/2 F+/1.5 |
              F+/0.5 C#+/0.5 D#+/0.5 D#+/0.5 F+/0.5 D#+/0.25 C#+/3.25 |
              A#/0.5 C#+/0.5 |
              D#+/0.5 D#+/0.5 G#+/0.5 F+/0.25 D#+/0.25 D#+/3 |
              F+/0.5 C#+/0.5 D#+/0.5 D#+/0.5 F+/0.5 D#+/0.25 C#+/0.25 |
              A#/3 A#/0.5 G#/0.5 |
              A#/0.5 C#+/1 C#+/0.5 D#+/1 F+/5`,
  },
  {
    id: 'kaadhal-rojave',
    credits: { song: 'Kaadhal Rojave', music: 'A. R. Rahman', film: 'Roja', year: 1992, lyrics: 'Vairamuthu', telugu: { song: 'Naa Cheli Rojave', film: 'Roja' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Kaadhal Rojave (piano melody)', // the sheet says "Kaadhal Rojave Audio Song | Roja Tamil | Arvindswamy, Madhubala | A R Rahman | Vairamuthu"
    level: 'Decoded songs',
    bpm: 91,
    decoded: true,
    barBeats: [1, 4], // a 1-beat pickup (a rest), then bars of 4
    chromatic: true, // its G♯s (over the E and A chords) are about 12% of the notes
    scale: 'E minor',
    // D♯4 to F♯5: the closing high F♯ is past the normal layout's high F, so the keys slide two places (row = D4…A5)
    layout: -2,
    hint: "Right-hand melody from your two Songscription sheets, in E minor (one sharp). The keys slide two places for this song, so D is on A: W (D♯), S (E), R (F♯), F (G), T (G♯), G (A), H (B), J (C), I (C♯), K (D), [ (high F♯). It opens S F, then the quick R S R down to W, twice (Ga Pa, Ma♯ Ga Ma♯ ri). Next S T and the quick S G G K run, H G, landing on F and a long R (F♯). All that comes twice. Then T T G, F R, over and over, some with a quick G K H G or G I H G. Then quick S R F triplets, R, G H J triplets, H G and a long high [ (F♯). The third part is in E major: R G H O into a long L (E), H O L [, then K (D) I H and R G H O, twice. Then G T, R F R R S W, a long S, twice,, ending on a whole S. 91 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Kaadhal Rojave Audio Song | Roja Tamil |
    // Arvindswamy, Madhubala | A R Rahman | Vairamuthu" (Roja, 1992, music A. R. Rahman, lyrics
    // Vairamuthu), one sharp (E minor), 4/4, q = 91, a quarter-rest pickup and 11 bars, E4 to D5, no ties.
    // Bars 12 to 14 are from the second sheet (same title), whose first three bars repeat bars 9 to 11
    // two beats later (its bar 1 starts G♯ G♯ A then a half rest). It goes on from its bar 4's second
    // half: G♯ G♯ A C♯ B A (the first sheet's bar 10 had D for that C♯) and a G F♯ whose F♯ is tied
    // (1.25 beats), Am/E's eighth triplet E F♯ G and F♯, B's triplet A B C, B A, then the B chord's top
    // note, high F♯, a half and then an eighth.
    // Bars 15 to 22 are from the third sheet (same title), in E major (four sharps), 4/4, q = 91, which
    // shares no bars with the second: it goes on after its end, its 1-beat pickup (F♯ A B D♯) taking
    // bar 14's last beat. Its naturals: D in bars 16 and 18 (then D♯ again at bar 16's end), G in
    // bars 19 and 21. Bars 19 and 21's tied F♯ (a 16th into an eighth) is one F♯ of 0.75 beats.
    // Its last three bars (r G♯ G♯ G♯ G♯ F♯ A G♯, three times) were left out (the user, 2026-12-15).
    // The G♯s are written in bars 3, 7 and 9 to 11 (carried through each bar); the ♮G's after them are plain G.
    // Bars 1, 2, 5 and 6 end on D♯, not the sheet's E (the user, 2026-12-15).
    // Bars 4 and 8's quick F♯ is tied into the long F♯ after it, one F♯ of 3.25 beats (the user, 2026-12-15).
    // Chords: Em | | | E A/E | B | Em | | E A/E | B | E A Em B | E A Em B | E A Em | E A Em E | Am/E B | B E | E | | | | A B | E | A B | E
    pattern: `r |
              E G F#/0.5 E/0.25 F#/0.25 D# |
              E G F#/0.5 E/0.25 F#/0.25 D# |
              E G# E/0.25 A/0.25 A/0.25 D+/0.25 B/0.75 A/0.25 |
              G/0.75 F#/3.25 |
              E G F#/0.5 E/0.25 F#/0.25 D# |
              E G F#/0.5 E/0.25 F#/0.25 D# |
              E G# E/0.25 A/0.25 A/0.25 D+/0.25 B/0.75 A/0.25 |
              G/0.75 F#/3.25 |
              G#/0.5 G#/0.5 A G/0.75 F#/0.25 r |
              G#/0.5 G#/0.5 A/0.25 D+/0.25 B/0.25 A/0.25 G/0.75 F#/0.25 r |
              G#/0.5 G#/0.5 A G/0.75 F#/0.25 r |
              G#/0.5 G#/0.5 A/0.25 C#+/0.25 B/0.25 A/0.25 G/0.75 F#/1.25 |
              E/0.333 F#/0.333 G/0.334 F# A/0.333 B/0.333 C+/0.334 B/0.5 A/0.5 |
              F#+/2 F#+/0.5 r/0.5 F#/0.25 A/0.25 B/0.25 D#+/0.25 |
              E+/3 B/0.25 D#+/0.25 E+/0.25 F#+/0.25 |
              D+/1.5 C#+/0.5 B F#/0.25 A/0.25 B/0.25 D#+/0.25 |
              E+/3 B/0.25 D#+/0.25 E+/0.25 F#+/0.25 |
              D+/1.5 C#+/0.5 B F#/0.25 A/0.25 B/0.25 C#+/0.25 |
              A/1.75 G#/0.25 F#/0.5 G/0.25 F#/0.75 E/0.25 D#/0.25 |
              E/3 F#/0.25 A/0.25 B/0.25 C#+/0.25 |
              A/1.75 G#/0.25 F#/0.5 G/0.25 F#/0.75 E/0.25 D#/0.25 |
              E/4`,
  },
  {
    id: 'maate-manthramu',
    credits: { song: 'Maate Manthramu', music: 'Ilaiyaraaja', film: 'Seethakoka Chilaka', year: 1981, tamil: { song: 'Kaadhal Oviyam', film: 'Alaigal Oivathillai' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Maate Manthramu (piano melody)', // the sheet says "SeethaKokka Chilakka Telugu movie songs | Maate Manthramu | Phoenix music"
    level: 'Decoded songs',
    bpm: 79,
    decoded: true,
    scale: 'D major',
    hint: "Right-hand melody from your Songscription sheet, in D major (two sharps), all in the normal layout: E (C♯), D (D), F (E), Y (F♯), J (A), I (B♭). It opens F F, Y Y Y and a rest (Ga Ga, Ma♯ Ma♯ Ma♯), then F Y J, Y Y Y. Next F F F Y twice, and F F D D, E E down to C♯ (Ga Ga Ri Ri ri ri). Then J J I, J J J I and Y Y, I (B♭), Y F F. It all comes again, ending on I and Y F F. 79 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "SeethaKokka Chilakka Telugu movie songs |
    // Maate Manthramu | Phoenix music" (Seethakoka Chilaka, 1981, music Ilaiyaraaja), two sharps
    // (D major), 4/4, q = 79, 10 bars, C♯4 to B♭4. The B♭s (bars 5 and 6, over Gm and F♯) are A#;
    // bar 6's B♭ quarter tied to the next is one B♭ of 2 beats.
    // Bars 2 and 8 open with quick E F♯ and an eighth A, not the sheet's E and quick F♯ A, and bars 6
    // and 12 open with a dotted-eighth and a sixteenth F♯, not the sheet's three F♯s, and
    // their B♭ is a dotted quarter, not the sheet's tied 2 beats, and they end with one more eighth E (the user, 2026-12-15).
    // Bars 7 to 10 repeat bars 1 to 4, so the sheet's repeat is completed (the user, 2026-12-15): bar 10
    // ends with bar 4's D F♯ in place of its rest, and bars 11 and 12 are bars 5 and 6 again.
    // Chords: A D | A D | A D A D | E A D | Gm | F♯ Bm | A D | A D | A D A D | E A A7/C♯ | Gm | F♯ Bm
    pattern: `E/0.5 E/0.5 F#/0.75 F#/0.25 F# r |
              E/0.25 F#/0.25 A/0.5 F#/0.75 F#/0.25 F# r |
              E/0.5 E/0.25 E/0.25 F# E/0.5 E/0.25 E/0.25 F# |
              E/0.5 E/0.25 D/0.25 D/0.75 C#/0.25 C# r/0.5 D/0.25 F#/0.25 |
              A/0.5 A/0.5 A# A/0.25 A/0.25 A/0.5 A# |
              F#/0.75 F#/0.25 A#/1.5 F#/0.5 E/0.5 E/0.5 |
              E/0.5 E/0.5 F#/0.75 F#/0.25 F# r |
              E/0.25 F#/0.25 A/0.5 F#/0.75 F#/0.25 F# r |
              E/0.5 E/0.25 E/0.25 F# E/0.5 E/0.25 E/0.25 F# |
              E/0.5 E/0.25 D/0.25 D/0.75 C#/0.25 C# r/0.5 D/0.25 F#/0.25 |
              A/0.5 A/0.5 A# A/0.25 A/0.25 A/0.5 A# |
              F#/0.75 F#/0.25 A#/1.5 F#/0.5 E/0.5 E/0.5`,
  },
  {
    id: 'manmadhudu-bgm',
    credits: { music: 'Devi Sri Prasad', film: 'Manmadhudu', year: 2002 }, // for the YouTube title and description (src/video/description.js)
    title: 'Manmadhudu BGM (piano melody)', // the sheet says "Manmadhudu Bgm Music | Devi Sri Prasad"
    level: 'Decoded songs',
    bpm: 102,
    decoded: true,
    // Bar 4's last E♭ is tied into bar 5 and written once, so the sheet draws its bars from barBeats
    // (src/songs/sheet.js): bars of 4.
    barBeats: [4],
    scale: 'D♯ major',
    // F4 to G5: high G is past the normal layout's high F, so the keys slide up two places (row = D4…A5)
    layout: -2,
    hint: "Right-hand melody from your Songscription sheet, in E♭ major (three flats). The keys slide two places for this song, so D is on A: D (F), F (G), Y (B♭), J (C), K (D), O (high E♭), ; (high F), ' (high G). It opens on a long O (E♭) and Y, then a long Y; then a long J (C), a long F and F again. Next D F, D F, then a long D before O again (ga ni, Sa Pa, Ma Pa). All that twice. The end climbs: a long ' (G) and ;, quick ; O; a long ; and ', then J; O ;, O ; and a last K (D). 102 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Manmadhudu Bgm Music | Devi Sri Prasad"
    // (Manmadhudu, 2002, music Devi Sri Prasad), three flats (E♭ major), 4/4, q = 102, 12 bars,
    // F4 to G5. Bar 4's eighth E♭ tied to bar 5's dotted quarter is one E♭ of 2 beats. Bar 11's last F
    // has a natural sign, which changes nothing in E♭ major (it follows the G♭m(♭5) chord's G♭).
    // Flats as sharps: E♭ = D#, B♭ = A#.
    // Every rest is filled by the note before it, held on, and bars 2 and 6's quick F G is one
    // eighth G (the user, 2026-12-15).
    // Chords: E♭ | Gm Cm | B♭ E♭ | B♭ E♭ | | Gm Cm | B♭ E♭ | B♭ E♭ | | G Cm | F7 G♭m(♭5) | Gm
    pattern: `D#+/1.5 A#/2 A#/0.5 |
              C+/1.5 G/2 G/0.5 |
              F/1.5 G/0.5 F/1.5 G/0.5 |
              F/3.5 D#+/2 |
              A#/2 A#/0.5 |
              C+/1.5 G/2 G/0.5 |
              F/1.5 G/0.5 F/1.5 G/0.5 |
              F/1.5 G/0.5 F/2 |
              G+/1.5 F+/2 F+/0.25 D#+/0.25 |
              F+/1.5 G+/2 C+/0.5 |
              D#+/1.5 F+/0.5 D#+/1.5 F+/0.5 |
              D+/4`,
  },
  {
    id: 'ninthali-nillalaare',
    credits: { song: 'Ninthali Nillalaare', music: 'S. Thaman', film: 'Chakravyuha', year: 2016 }, // for the YouTube title and description (src/video/description.js)
    title: 'Ninthali Nillalaare (piano melody)', // the sheet says "Chakravyuha | Ninthali Nillalaare | Dr.Puneeth Rajkumar | Rachitha Ram | S.S.Thaman musical"
    level: 'Decoded songs',
    bpm: 90,
    decoded: true,
    scale: 'F♯ minor',
    hint: "Right-hand melody from your Songscription sheet, in F♯ minor (three sharps), all in the normal layout: E (C♯), D (D), F (E), Y (F♯), U (G♯), J (A), K (B), P (high C♯). Each bar opens on Y (F♯), then a quick Y U J U Y F turn (Ma♯ da Da da Ma♯ Ga, six in one beat). Then Y and the turn again; or Y K U; or Y F D E going down. That goes eight bars. The end is mostly J (A) in a skipping triplet beat, J U J, J J J J, dipping to Y, or rising to P P K. 90 BPM, and the turns are fast, so start at 50%.",
    // Right hand only, from the user's Songscription sheet "Chakravyuha | Ninthali Nillalaare |
    // Dr.Puneeth Rajkumar | Rachitha Ram | S.S.Thaman musical" (Chakravyuha, 2016, Kannada, music
    // S. Thaman), three sharps (F♯ minor), 4/4, q = 90, 12 bars, C♯4 to C♯5, no ties.
    // The turns are 16th triplets, six notes a beat (1/6 each, as 0.167 0.167 0.166). Bars 9 to 12
    // are triplet eighth + 16th pairs (1/3 + 1/6 beat) between plain eighths.
    // Chords: F♯m E | D C♯m/E | F♯m E | D E | F♯m C♯m7/E | F♯m C♯m7/E | F♯m C♯m7/E | D Bm |
    //         F♯m E | F♯m E | F♯m E | D/F♯
    pattern: `F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 |
              F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F#/0.5 B/0.5 G# |
              F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 |
              F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F#/0.5 E/0.5 D/0.5 C#/0.5 |
              F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 |
              F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F#/0.5 B/0.5 G# |
              F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 |
              F# F#/0.167 G#/0.167 A/0.166 G#/0.167 F#/0.167 E/0.166 F#/0.5 E/0.5 D/0.5 C#/0.5 |
              A/0.333 G#/0.167 A/0.5 A/0.333 A/0.167 A/0.333 A/0.167 A/0.5 A/0.333 F#/0.167 F# |
              A/0.333 G#/0.167 A/0.5 A/0.333 A/0.167 A/0.333 A/0.167 A/0.5 A/0.333 C#+/0.167 C#+/0.5 B/0.5 |
              A/0.333 G#/0.167 A/0.5 A/0.333 A/0.167 A/0.333 A/0.167 A/0.5 A/0.333 F#/0.167 F# |
              A/0.333 G#/0.167 r/3.5`,
  },
  {
    id: 'tarali-raada-tane-vasantham',
    credits: { song: 'Tarali Raada Tane Vasantham', music: 'Ilaiyaraaja', film: 'Rudraveena', year: 1988 }, // for the YouTube title and description (src/video/description.js)
    title: 'Tarali Raada Tane Vasantham (piano melody)', // the sheet says "Tarali Raada Tane Vasantham Full Video Song HD TV | Rudraveena Songs | Chiranjeevi | Ilaiyaraaja"
    level: 'Decoded songs',
    bpm: 143,
    decoded: true,
    scale: 'C major',
    // 6/8 (two groups of three eighths, 3 beats) for 32 bars, then the 4/4 continuation (4 beats a bar)
    barBeats: [...Array(32).fill(3), ...Array(24).fill(4), 3],
    hint: "Right-hand melody from your two Songscription sheets, in C major, all in the normal layout: D (low D), F (low E), H (G), J (A), K (B), L (high C), ; (high D), ' (high E). The first part is in 6/8 (count 1-2-3 4-5-6): L L L ; L, then ; L ; L (Ri' Sa' Ri' Sa', da-DUM da-DUM) into a long K (Ni), and K K; again, landing on a very long L. All that twice. Then L L, a long ' and ; L, K K; H K, a long ; and L, K K, twice, and the opening part once more. Then a 4/4 part (count 1-2-3-4): L L H H into a long K, L and a long L; ; ' and a long ;. Later quick H J H (Pa Da Pa) dips down to F D (low Ga Ri). Then a 3/4 part (count 1-2-3), from low B on A: A A K, K K K, and the opening part to end. 143 BPM, so start at 50%.",
    // Right hand only, from the user's Songscription sheet "Tarali Raada Tane Vasantham Full Video
    // Song HD TV | Rudraveena Songs | Chiranjeevi | Ilaiyaraaja" (Rudraveena, 1988, music Ilaiyaraaja),
    // C major (no sharps or flats), 6/8 (3 beats a bar, a beat = a quarter), q = 143, 23 bars, G4 to E5.
    // Tied notes joined: bar 3's dotted-quarter B into bar 4 (3 beats), the dotted-half C in bars 7 to 8
    // and 15 to 16 (6 beats), and bar 19's eighth D into the quarter D (1.5). Bars 9 to 14 repeat bars 1
    // to 6, bars 21 and 22 repeat 17 and 18.
    // Bars 2 and 10 changed to D (eighth) C (quarter) D C, and bars 3 and 11's C B C into one long B
    // with the tied B after it (4.5 beats) (the user, 2026-12-16; the sheet has D D C D D C | C B C B.).
    // Bars 6 and 14 (before the long C) got the same D C D C rhythm (the user, 2026-12-16).
    // Bars 17 to 18 and 21 to 22 (the user, 2026-12-16): C C, a dotted-quarter E, then D and C as two
    // eighths over the bar line, and a long B to the end of the bar (the sheet: C C E D E D | C B B G;
    // a quarter E and a quarter D before that). Then that C made a dotted quarter, the B 1.5 beats.
    // Bar 20's C B B G made a dotted-quarter B and a dotted-quarter G (the user, 2026-12-16).
    // The last line made the same as the one before (the user, 2026-12-16): bar 23's G B goes on
    // D C as bar 19, and bar 24 (B G, as bar 20) is added, instead of the sheet's closing rests.
    // Then bar 20's G made a second dotted-quarter B (B B), and bar 24's the same (the user, 2026-12-16).
    // Bars 1 to 8 (as changed above) repeated at the end, bars 25 to 32, ending on the long C (the user, 2026-12-16).
    // Bars 33 to 38 (as changed below) played twice (the user, 2026-12-16): the 4/4 part is now 24 bars, and
    // bar numbers after 38 in these notes are from before that (6 more now).
    // Bars 33 to 50: the continuation from the user's second Songscription sheet of the song (2026-12-16),
    // C major, 4/4, q = 142 (kept at 143), 18 bars, D4 to E5, as written. Tied notes joined: the B's
    // over bars 33-34 and 36-37 (1.5), the C's in 34 and 37 and the D in 35 (2), the long B over
    // 39-40 and 42-43 (3.5), the G's in 41 and 44 (1.5), the D's in 47 and 50 (2 and 1). Bar 50's
    // closing rests left out.
    // Bars 33-34 (the user, 2026-12-16): after the rest, a quarter C, B G as eighths, a dotted-quarter B
    // and a dotted-quarter C (the sheet: C C G G, B tied, C and a half C); a 1-beat rest keeps B C on its beat.
    // Then that B C (eighths) made one quarter B (the user, 2026-12-16).
    // And back to B C eighths (the user, 2026-12-16).
    // Bars 36-37: the tied B and the C eighth after it made one B to the beat (B/1.5 C/0.5 into B/2) (the user, 2026-12-16).
    // Then bar 37's quarter of that B made a dotted eighth (B/1.75), the C coming a sixteenth sooner (C/2.25) (the user, 2026-12-16, trying it).
    // Then that dotted eighth made an eighth (B/1.5), the C an eighth sooner (C/2.5) (the user, 2026-12-16).
    // Bars 39-40 and 42-43: the long B (3.5) played again at the bar line, B/1 B/2.5, no tie between them (the user, 2026-12-16).
    // Then made two dotted-quarter B's (B/1.5 B/1.5), the rest after them a beat to keep E G on its beat (the user, 2026-12-16).
    // Bars 45 and 48: D E D C C D made D (eighth) E (quarter) D (eighth) C (quarter) D (quarter), before the half D (the user, 2026-12-16).
    // Bars 47 and 50: after D D E, G A G E D made a quarter G and the D (the user, 2026-12-16); the rest in 47 a beat.
    // Bars 51 to 71: the continuation from the user's third Songscription sheet (2026-12-16), G major
    // (no F's, so still all white keys), 3/4, q = 143, 24 bars, B3 to E5. Its bars 1 to 3 (r D'/2 | D D E
    // G A G | E D) overlap bars 49 to 50, kept as the user changed them, with bar 50's D made a half and a
    // rest to fill the 4/4 bar, as bar 47. Added from its bar 4, as written; tied D's joined (D/0.75
    // D/0.75); its last bar cut off after C C C E (the sheet's window ends there).
    // Then its bars 4 to 7 (D' D' C' B C' | D' D' | D D E G A G | E D) taken out (the user, 2026-12-16):
    // the 3/4 part starts on the low B's.
    // Its bar 14's D. D D (low) made a quarter D and D E eighths, before the quarter D' (the user, 2026-12-16).
    // Its bar 10's D. D (low) made the same, a quarter D and D E eighths, before B D' (the user, 2026-12-16).
    // Then its bar 14 made the same as bar 10, with B D' eighths in place of the quarter D' (the user, 2026-12-16).
    // Then in both, B D' back to one quarter D' (the user, 2026-12-16).
    // Its bars 20 to 24 (C' C' C' E' D' C' on) taken out (the user, 2026-12-16): the song ends on bar 19's B D' C' B G D.
    // In their place the opening (bars 1 to 7, ending on the long C') played again (the user, 2026-12-16).
    // Chords (its bars 16 to 24): C G | C G C/G | | G | C | | G | | C
    // Chords (33-50): C | G | | C | G | C /D | Em | C | C/D | Em | C | | G | | C G | | | Bar 23's closing rests (an eighth and a dotted quarter) left out.
    // Chords: C | | G | | C/G | | G | | C | | G | | C | | | | | G | | | C | G |
    pattern: `C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              B/4.5 |
              r/0.5 B/0.5 B/0.5 |
              C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              C+/6 |
              C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              B/4.5 |
              r/0.5 B/0.5 B/0.5 |
              C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              C+/6 |
              C+/0.5 C+/0.5 E+/1.5 D+/0.5 |
              C+/1.5 B/1.5 |
              G/0.5 B/0.5 D+/1.5 C+/0.5 |
              B/1.5 B/1.5 |
              C+/0.5 C+/0.5 E+/1.5 D+/0.5 |
              C+/1.5 B/1.5 |
              G/0.5 B/0.5 D+/1.5 C+/0.5 |
              B/1.5 B/1.5 |
              C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              B/4.5 |
              r/0.5 B/0.5 B/0.5 |
              C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              C+/6 |
              r/1 C+/1 B/0.5 G/0.5 B/1.5 |
              C+/1.5 r/1 B/0.5 C+/0.5 |
              D+/0.5 E+/0.5 D+/2 C+/0.5 B/0.5 |
              G/1 C+/0.5 C+/0.5 G/0.5 G/0.5 B/1.5 |
              C+/2.5 B/0.5 C+/0.5 |
              D+/0.5 C+/0.5 C+/3 |
              r/1 C+/1 B/0.5 G/0.5 B/1.5 |
              C+/1.5 r/1 B/0.5 C+/0.5 |
              D+/0.5 E+/0.5 D+/2 C+/0.5 B/0.5 |
              G/1 C+/0.5 C+/0.5 G/0.5 G/0.5 B/1.5 |
              C+/2.5 B/0.5 C+/0.5 |
              D+/0.5 C+/0.5 C+/3 |
              r/1 C+/1 D+/0.5 E+/0.5 B/1.5 B/1.5 |
              r/1 E/0.5 G/0.5 |
              B/0.5 C+/0.5 G/1.5 E/1.5 |
              r/1 C+/1 D+/0.5 E+/0.5 B/1.5 B/1.5 |
              r/1 E/0.5 G/0.5 |
              B/0.5 C+/0.5 G/1.5 E/1.5 |
              D+/0.5 E+/1 D+/0.5 C+/1 D+/1 |
              D+/2 D/0.5 D/1 E/0.5 |
              G/1 D/2 r/1 |
              D+/0.5 E+/1 D+/0.5 C+/1 D+/1 |
              D+/2 D/0.5 D/1 E/0.5 |
              G/1 D/2 r/1 |
              B-/1 B-/1 B/1 |
              B/1 B/1 B/1 |
              D/1 D/0.5 E/0.5 D+/1 |
              D+/1 D+/2 |
              B-/1 B-/1 B/1 |
              B/1 B/1 B/1 |
              D/1 D/0.5 E/0.5 D+/1 |
              D+/1 D+/2 |
              C/0.5 C/0.5 C/0.5 E/0.5 D/0.5 E/0.5 |
              E/0.5 G/0.5 G/0.5 B/0.5 B/0.5 C+/0.5 |
              B/0.5 C+/0.5 D+/0.5 E+/0.5 D+/0.5 C+/0.5 |
              B/0.5 D+/0.5 C+/0.5 B/0.5 G/0.5 D/0.5 |
              C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              B/4.5 |
              r/0.5 B/0.5 B/0.5 |
              C+/0.5 C+/0.5 C+/0.5 D+/1 C+/0.5 |
              D+/0.5 C+/1 D+/0.5 C+/1 |
              C+/6`,
  },
  {
    id: 'allantha-doorala',
    credits: { song: 'Allantha Doorala', music: 'Yuvan Shankar Raja', film: 'Aadavari Matalaku Arthale Verule', year: 2007 }, // for the YouTube title and description (src/video/description.js)
    title: 'Allantha Doorala (piano melody)', // the sheet says "Allantha Doorala Video Song | Aadavari Matalaku Arthale Verule Movie | Venkatesh | Trisha Krishnan"
    level: 'Decoded songs',
    bpm: 120,
    decoded: true,
    scale: 'E minor',
    chromatic: true, // its D♯ and C♯ (E melodic minor, over the B chord) are outside the plain E minor scale
    barBeats: 4, // 4/4; bar 7's last E is held into bar 8
    hint: "Right-hand melody from your Songscription sheet, in E minor (one sharp, F♯) with D♯ and C♯ added, all in the normal layout: A (low B), E (C♯), R (D♯), F (E), Y (F♯), H (G). It opens with six F's (Ga), then R Y Y Y (ga Ma♯ Ma♯ Ma♯), and both again. Then F H Y, F R E (Ga Pa Ma♯, Ga ga ri) down to A, and A E R (low Ni, then Ni ri ga) climbing back. F H Y and a long F (Ga Pa Ma♯, Ga for 3 beats), A E R again, and it ends F H Y F (Ga Pa Ma♯ Ga). 120 BPM, so start at 50%.",
    // Right hand only, from the user's Songscription sheet "Allantha Doorala Video Song | Aadavari
    // Matalaku Arthale Verule Movie | Venkatesh | Trisha Krishnan" (2007, music Yuvan Shankar Raja),
    // E minor (one sharp), 4/4, q = 120, 15 bars (9 kept), B3 to G4, as written. Tied notes joined: each bar's
    // 16th into the eighth after it (0.75), and bar 7's D♯ into bar 8's quarter (1.5). Bars 3 and 4
    // repeat bars 1 and 2.
    // Bars 11 to 15 (r B B A B G F♯ | D♯ F♯ F♯ F♯, twice, and a last E) taken out (the user, 2026-12-17), and
    // with them the silent bar 10 and bar 9's closing rest: it ends on bar 9's E.
    // Bar 7's D♯, held into bar 8 (1.5 beats), made part of the E before it: one E of 3 beats (the user, 2026-12-17).
    // The user's second sheet (2026-12-17, 15 bars, from the part taken out above) was joined on as bars 10
    // to 20 and taken out again the same day.
    // Chords: Em | B | Em | B | Em Am | B | Em Am | B | Em Am
    pattern: `E/0.75 E/0.75 E/0.5 E/0.75 E/0.75 E/0.5 |
              D#/0.75 F#/0.75 F#/0.5 F#/1 r/1 |
              E/0.75 E/0.75 E/0.5 E/0.75 E/0.75 E/0.5 |
              D#/0.75 F#/0.75 F#/0.5 F#/1 r/1 |
              E/0.75 G/0.75 F#/0.5 E/0.75 D#/0.75 C#/0.5 |
              B-/1 r/0.5 B-/0.5 C#/1 D#/1 |
              E/0.75 G/0.75 F#/0.5 E/3 |
              r/0.5 B-/0.5 C#/1 D#/1 |
              E/0.75 G/0.75 F#/0.5 E/1`,
  },
  {
    id: 'oye-birthday-bgm',
    credits: { music: 'Yuvan Shankar Raja', film: 'Oye', year: 2009 }, // for the YouTube title and description (src/video/description.js)
    title: 'Oye 12 Gifts Scene BGM (piano melody)', // the sheet says "Oye Movie Siddharth Wishing Shamili Scene | Siddharth, Shamili | Sri Balaji Video"
    level: 'Decoded songs',
    bpm: 143,
    decoded: true,
    scale: 'C minor',
    barBeats: [...Array(10).fill(6), 3, 3, 6, 3, 3, 6, 6, 6, 6, 3, 3, 3], // 12/8 (four groups of three eighths) for 10 bars, then 3/4, with bars 10 to 12 played again, then bars 1 to 4 again in 12/8, and a 3/4 ending
    layout: -2, // the row runs D4 to A5, for the high G
    hint: "Right-hand melody from your Songscription sheets, in C minor (three flats). The keys slide two places for this song, so D is on A: W (low E♭), D (F), F (G), Y (B♭), J (C), K (D), O (E♭), ; (F), ' (high G). It starts in 12/8: count four groups of three. Each line opens J O K J, a quick turn (Sa ga Ri Sa), then a long Y (low ni). The turn comes again and climbs to a long ; (Ma), or rocks J Y J Y J Y (Sa ni Sa ni Sa ni). Then slow, long notes: Y, a very long J, K (ni, Sa, Ri), and O ' K ' (ga Pa Ri Pa). Then Y J K again, and four very long notes: O K, J K (ga Ri, Sa Ri). It ends lower, with D (F) and F (G): F D F, D F Y, J and a long Y (Pa Ma Pa, Ma Pa ni, Sa ni), then F D F D F D (Pa Ma, three times) and W D (E♭ F: ga Ma). These last two bars are in 3/4 (count 1-2-3), landing on a long D (Ma). Then F D F, D F Y, J and the long Y to the end come once more, landing on that long D. Then the opening four bars (12/8 again) come back to end: the J O K J turns to a long Y and a long ;, and J Y J Y J Y, twice. It ends in 3/4: J Y O K J Y, O K J Y J Y (Sa ni ga Ri Sa ni, ga Ri Sa ni Sa ni) going down to a long J (Sa). 143 BPM, so start at 50%.",
    // Right hand only, from the user's Songscription sheet "Oye Movie Siddharth Wishing Shamili Scene |
    // Siddharth, Shamili | Sri Balaji Video" (Oye, 2009), C minor (three flats), 12/8 (6 beats a bar,
    // a beat = a quarter), q = 143, 22 bars (bars 11, 12, 14, 15 and 20 to 22 in 3/4), E♭4 to G5, as written. Bars 3 and 4 repeat 1 and 2, bar 7 repeats 5.
    // Bars 7 to 11 are from the user's second sheet (2026-12-18), which goes straight on from bar 6.
    // Tied notes joined: the E♭ and D of bar 8 and the C and D of bar 9 (3 beats each), bar 10's B♭ (2).
    // Bars 11 to 30 are from the user's third sheet (2026-12-18), in 3/4 (3 beats a bar), q = 141. Its first
    // bars overlap ours: its bars 1 and 2 (r | G F G B♭ | C B♭) are our bar 10, which keeps the second sheet's
    // version (with the G F before), and its bar 3 (G F G F G F) is our bar 11, of which the second sheet had
    // only the first G F before its closing rests. Our bars 11 to 30 were its bars 3 to 22.
    // Its octaves (G F G B♭, C B♭, E♭ F, G F…) are played on their lower notes, where the second sheet has
    // them; its bars 20 to 22 (our 28 to 30), a G5 F5 run over a held B♭4 and E♭5 F5 over A♭4, take the top
    // notes. Its two silent bars (18, 19) are kept; the closing rests after the last F are left out.
    // Bars 13 to 30 (the J O K J turns in 3/4 to the end) taken out (the user, 2026-12-18): it ends on bar 12's long F.
    // Bars 10 to 12 played again at the end, bars 13 to 15 (the user, 2026-12-18).
    // Then the third sheet's bars 5 to 15 (the J O K J turns, as taken out above) added back at the end as
    // bars 16 to 26, ending on the long C, and taken out again the same day (the user, 2026-12-18).
    // Bars 1 to 4 played again at the end, bars 16 to 19 (the user, 2026-12-18).
    // Then the third sheet's bars 13 to 15 (3/4) added as the ending, bars 20 to 22 (the user, 2026-12-18):
    // C B♭ E♭ D C B♭ | E♭ D C B♭ C B♭ | a long C.
    // Chords: Cm | | | | Gm A♭ B♭ | Cm B♭ | Gm A♭ B♭ | Cm B♭ | A♭ B♭ | E♭ Gm | Cm |
    // (bar 11, 3/4) Cm | B♭ | A♭maj7 | B♭ | Gm7 | Cm | A♭maj7 | B♭ | Gm | Cm | | | | | Gm | | | Gm7 | Fm7 | (bars 13 to 30 since taken out)
    pattern: `C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 D#+/0.25 D+/0.25 C+/0.5 F+/1.5 |
              C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 |
              C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 D#+/0.25 D+/0.25 C+/0.5 F+/1.5 |
              C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 |
              A#/1.5 C+/3 D+/1.5 |
              D#+/1.5 G+/1.5 D+/1.5 G+/1.5 |
              A#/1.5 C+/3 D+/1.5 |
              D#+/3 D+/3 |
              C+/3 D+/3 |
              G/0.5 F/0.5 G/0.5 F/0.5 G/0.5 A#/0.5 C+/1 A#/2 |
              G/0.5 F/0.5 G/0.5 F/0.5 G/0.5 F/0.5 |
              D#/1 F/2 |
              G/0.5 F/0.5 G/0.5 F/0.5 G/0.5 A#/0.5 C+/1 A#/2 |
              G/0.5 F/0.5 G/0.5 F/0.5 G/0.5 F/0.5 |
              D#/1 F/2 |
              C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 D#+/0.25 D+/0.25 C+/0.5 F+/1.5 |
              C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 |
              C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 D#+/0.25 D+/0.25 C+/0.5 F+/1.5 |
              C+/0.5 D#+/0.25 D+/0.25 C+/0.5 A#/1.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 |
              C+/0.5 A#/0.5 D#+/0.5 D+/0.5 C+/0.5 A#/0.5 |
              D#+/0.5 D+/0.5 C+/0.5 A#/0.5 C+/0.5 A#/0.5 |
              C+/3`,
  },
  {
    id: 'kadanna-preme',
    credits: { song: 'Kadanna Preme', music: 'Yuvan Shankar Raja', film: 'Manmadha', year: 2004 }, // for the YouTube title and description (src/video/description.js)
    title: 'Kadanna Preme (piano melody)', // the sheet says "Manmadha Movie - Kadanna Preme Full Video Song | Simbu, Jyothika, Sindhu Tolani | Yuvan Shankar Raja"
    level: 'Decoded songs',
    bpm: 129,
    decoded: true,
    scale: 'C♯ minor',
    barBeats: 4, // 4/4
    hint: "Right-hand melody from your two Songscription sheets, in C♯ minor (four sharps), all in the normal layout: A (low B), E (C♯), R (D♯), F (E), Y (F♯), U (G♯), K (B), P (high C♯), [ (high D♯), ' (high E). It opens E F E A E, U Y (ri Ga ri Ni ri, da Ma♯), then F Y U Y Y Y U Y F R with quick turns (Ga Ma♯ da Ma♯…), and A R R R R F Y F R (Ni ga ga ga ga Ga Ma♯ Ga ga), landing on A E F E E (Ni ri Ga ri ri). The same again, with A E R R R F F R. Then it jumps high with P [ (ri' ga'): ' ' ' ' [ P (Ga' four times, ga' ri') with little rests between, [ P P K (ga' ri' ri' Ni), a quick K K P, ' P, P K and U (da), and the high part once more, with K P ' [ P P K (Ni ri' Ga' ga' ri' ri' Ni) in full. Then K K P, ' ' P and a long P (Ni Ni ri', Ga' Ga' ri', ri'). Now press X (the octave key) and play the same keys an octave up: E U U U E U F (ri da da da ri da Ga) and F Y U Y Y Y U Y F R (Ga Ma♯ da Ma♯…), back and forth, and it ends on a long E (ri). Press Z after, to bring the keys back down. 129 BPM, so start at 50%.",
    // Right hand only, from the user's two Songscription sheets "Manmadha Movie - Kadanna Preme Full Video
    // Song | Simbu, Jyothika, Sindhu Tolani | Yuvan Shankar Raja" (Manmadha, 2004, music Yuvan Shankar Raja),
    // C♯ minor (four sharps), 4/4, q = 129, 25 bars (2 to 26), B3 to G♯5. The second sheet
    // (2026-12-18) starts at bar 7; its bars 7 to 9 are the same as the first's, and bars 10 to 16 are from it.
    // The pickup and bar 1 (E G♯ C♯ D♯ | B C♯ F♯ G♯ F♯, its F♯3 G♯3 F♯3 written an octave up) taken out
    // (the user, 2026-12-18): it starts at bar 2. Bar numbers here are the sheet's.
    // Bars 16 to 28 are from the user's third sheet (2026-12-18, q = 128, its bars 4 to 16), which overlaps:
    // its pickup C♯ B and bars 1 to 3 are our bars 12 (end) to 15, where ours are kept (it has a quarter C♯
    // where ours have an eighth C♯ and an eighth rest), and its bar 4 is the whole of our bar 16, of which
    // the second sheet had only the first beats before its closing rest.
    // Its chords (G♯ and C♯, A♯ and E…) are played on their top notes. Bars 18 to 27 reach B5, so they are
    // played an octave up on the octave key: press X at the "x" (written an octave lower, B3 to B4) and Z
    // at the "z" for the last bar. Bar 28's closing quarter rest is left out.
    // Bar 26's B G♯ and bars 27 and 28 taken out (the user, 2026-12-18): it ends on bar 26's long C♯, still
    // on the octave key (so no "z" now).
    // Chords: (bar 2) C♯m | … (bar 16) C♯m | F♯/C♯ | C♯m | F♯ | C♯m | F♯ | C♯m | F♯ | C♯m | F♯ | C♯m | | |
    pattern: `C#/0.5 E/0.5 C#/0.5 B-/0.5 C#/0.5 G#/1 F#/0.5 |
              E/0.5 F#/0.25 G#/0.25 F#/0.5 F#/0.5 F#/0.5 G#/0.25 F#/0.25 E/0.5 D#/0.5 |
              B-/0.5 D#/0.5 D#/0.5 D#/0.5 D#/0.5 E/0.25 F#/0.25 E/0.5 D#/0.5 |
              B-/0.5 C#/0.5 E/0.5 C#/0.5 C#/1 r/1 |
              C#/0.5 E/0.5 C#/0.5 C#/0.5 G#/1 F#/0.5 E/0.5 |
              E/0.5 F#/0.25 G#/0.25 F#/0.5 F#/0.5 F#/0.5 G#/0.25 F#/0.25 E/0.5 D#/0.5 |
              B-/0.5 C#/0.5 D#/0.5 D#/0.5 D#/0.5 E/0.5 E/0.5 D#/0.5 |
              B-/0.5 C#/0.5 E/0.5 C#/0.5 C#/1 C#+/0.5 D#+/0.5 |
              E+/0.5 E+/0.5 E+/0.5 E+/0.5 D#+/0.5 C#+/0.5 r/0.5 E+/0.5 |
              D#+/0.5 C#+/0.5 r/0.5 E+/0.5 D#+/0.5 C#+/0.5 C#+/0.5 B/0.5 |
              r/0.5 B/0.5 C#+/0.5 E+/0.5 D#+/0.5 C#+/0.5 C#+/0.5 B/0.5 |
              B/0.25 B/0.25 C#+/0.5 E+/0.5 C#+/0.5 C#+/0.75 B/0.25 G#/1 |
              r/0.5 E+/0.5 E+/0.5 E+/0.5 D#+/0.5 C#+/0.5 r/0.5 E+/0.5 |
              D#+/0.5 C#+/0.5 r/0.5 E+/0.5 D#+/0.5 C#+/0.5 C#+/0.5 B/0.5 |
              r/0.5 B/0.5 C#+/0.5 E+/0.5 D#+/0.5 C#+/0.5 C#+/0.5 B/0.5 |
              B/0.25 B/0.25 C#+/0.5 E+/0.25 E+/0.25 C#+/0.5 C#+/2 |
              x C#/0.5 G#/0.5 G#/0.5 G#/0.5 C#/0.5 G#/1 E/0.5 |
              E/0.5 F#/0.25 G#/0.25 F#/0.5 F#/0.5 F#/0.5 G#/0.25 F#/0.25 E/0.5 D#/0.5 |
              C#/0.5 G#/0.5 G#/0.5 G#/0.5 C#/0.5 G#/1 E/0.5 |
              E/0.5 F#/0.25 G#/0.25 F#/0.5 F#/0.5 F#/2 |
              C#/0.5 G#/0.5 G#/0.5 G#/0.5 C#/0.5 G#/1 E/0.5 |
              E/0.5 F#/0.25 G#/0.25 F#/0.5 F#/0.5 F#/0.5 G#/0.25 F#/0.25 E/0.5 D#/0.5 |
              C#/0.5 G#/0.5 G#/0.5 G#/0.5 C#/0.5 G#/1 E/0.5 |
              E/0.5 G#/0.5 F#/0.5 F#/0.5 F#/0.5 G#/0.25 F#/0.25 E/0.5 D#/0.5 |
              C#/3`,
  },
  {
    id: 'naan-pogiren',
    credits: { song: 'Naan Pogiren', music: 'James Vasanthan', film: 'Naanayam', year: 2010 }, // for the YouTube title and description (src/video/description.js)
    title: 'Naan Pogiren (piano melody)', // the sheet says "Naanayam - Naan Pogiren Video | Prasanna, Sibi Raj | James Vasanthan"
    level: 'Decoded songs',
    bpm: 94,
    decoded: true,
    scale: 'A♯ major',
    hint: "Right-hand melody from your Songscription sheet, in B♭ major (two flats), on the normal layout: H (G, Pa), J (A, Da), I (B♭, ni), L (high C, Sa'), ; (D, Ri'), [ (E♭, ga'), Enter (F, Ma'). Each bar starts I . I I I J (B♭, quick B♭ B♭ A) and answers I L L I J (B♭ C C B♭ A), H J J H (G A A G) or I L L J (B♭ C C A). Bars 1 to 4 come twice. Then a long I, and the new line climbs from a rest: ; Enter [ ; (D F E♭ D), ; [ ; L, ; L I, I J I L. Then rest ; ; Enter [ [ ; L, and that line comes back with a long L (C). Then bars 1 to 3 and a long I (B♭), and bars 1 to 3 again ending on a half-note I. 94 BPM: try 75% first.",
    // Right hand only, from the user's two Songscription sheets "Naanayam - Naan Pogiren Video | Prasanna,
    // Sibi Raj | James Vasanthan", B♭ major (two flats), 4/4, q = 94. The first sheet has the pickup and bars
    // 1 to 7; the second (2026-12-18) repeats bars 5 to 7 (the same notes) and goes on to bar 11, so they
    // are merged at bar 8. Each bar's sixteenth B♭ tied to the next sixteenth B♭ is one eighth B♭.
    // The 2-beat B♭ pickup taken out (the user, 2026-12-18): it starts on bar 1.
    // Bars 12 to 21 are from the user's third sheet (2026-12-18, its bars 3 to 12): its bars 1 and 2 are
    // our bars 10 and 11, where ours are kept. Its ties joined (A G⌒G, B♭ C⌒C, B♭⌒B♭); its closing
    // half rest left out. Bars 18 to 20 played twice, followed first by a whole-note B♭, then by the closing half-note B♭ (the user, 2026-12-18).
    // Flats as sharps: B♭ = A#, E♭ = D#.
    // Chords: B♭ F/A | Gm F | E♭ F | B♭ | B♭ F/A | Gm F | E♭ F | B♭ | B♭ F/A | Gm F | B♭ F/A |
    //         Gm7 E♭ | B♭ F/A | Gm7 F | B♭ F/A | Gm7 E♭ | F | B♭ F/A | Gm F | E♭ F | B♭
    pattern: `A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 C+/0.5 A#/0.25 A/0.25 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 G/0.5 A/0.5 A/0.5 G/0.5 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 C+/0.5 A/0.5 |
              A#/4 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 C+/0.5 A#/0.25 A/0.25 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 G/0.5 A/0.5 A/0.5 G/0.5 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 C+/0.5 A/0.5 |
              A#/4 |
              r/0.75 D+/0.25 F+/0.25 D#+/0.25 D+/0.5 D+/0.5 D#+/0.5 D+/0.5 C+/0.5 |
              D+/0.25 C+/0.25 A#/0.5 A#/0.75 A/0.25 A#/0.5 C+/1.5 |
              r/0.5 D+/0.25 D+/0.25 F+/0.5 D#+/0.5 D#+/0.5 D+/1 C+/0.5 |
              C+/0.5 A#/0.5 A#/0.75 A/0.25 A/0.75 G/1.25 |
              r/0.5 D+/0.5 F+/0.25 D#+/0.25 D+/0.5 D+/0.5 D#+/0.5 D+/0.5 C+/0.5 |
              C+/0.5 A#/0.5 A#/0.75 A/0.25 A#/0.75 C+/1.25 |
              r/0.5 D+/0.5 F+/0.5 D#+/0.5 D#+/0.5 D+/0.5 D+/0.5 C+/0.5 |
              C+/0.5 A#/0.5 A#/2 A#/0.5 A/0.5 |
              C+/4 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 C+/0.5 A/0.5 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 G/0.5 A/0.5 A/0.5 G/0.5 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 A#/0.5 A/0.5 |
              A#/4 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 C+/0.5 A/0.5 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 G/0.5 A/0.5 A/0.5 G/0.5 |
              A#/0.75 A#/0.5 A#/0.25 A/0.5 A#/0.5 C+/0.5 A#/0.5 A/0.5 |
              A#/2`,
  },
  {
    id: 'hyre-hyre-hai-rabba-interlude',
    credits: { song: 'Hyre Hyre Hai Rabba', music: 'A. R. Rahman', film: 'Jeans', year: 1998 }, // for the YouTube title and description (src/video/description.js)
    title: 'Hyre Hyre Hai Rabba Interlude (piano melody)', // named by the user (2026-12-20); the sheet says "YouTube video"
    level: 'Decoded songs',
    bpm: 88,
    decoded: true,
    // Notes tied over a bar line are written once, so the sheet draws its bars from barBeats (bars of 4).
    barBeats: 4,
    scale: 'A minor',
    hint: "Right-hand melody from your Songscription sheet, the interlude of Hyre Hyre Hai Rabba (Jeans), in A minor, on the usual keys: S (C), D (D), F (E), H (G), J (A), L (high C). It opens F J H and a long J (E A G A), then the quick run J H J H, J H J L, J H H and F (A G A G, A G A C, A G G, E), twice. Then a rest and the quick C D, F D F D, F H F, F S D (E D E D, E G E, E C D). Then F J H, J H, F D, D S (E A G, A G, E D, D C), the quick climb again, and F J H, J H, F D, D S once more, S D and a long F (C D, a long E). The last part runs down quickly from a rest: ; L K J K L (D C B A B C), H, the same run, then G and the run, and F G T K (E F G♯ B). Then J and the run, H and the run, G and the run, ending F G T K (E F G♯ B) and a long J (A). 88 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "YouTube video" (named by the user: the
    // interlude of "Hyre Hyre Hai Rabba" from Jeans), no sharps or flats (A minor), 4/4, q = 88,
    // 10 bars, C5 to C6, written an octave lower (C4 to C5) so it fits the normal layout (its C6 is
    // past every layout's top). Tied notes joined into the bar they start in (bars 1 and 3's A,
    // 2.25 beats; bars 5 and 7's E, 1; bars 6 and 8's C, 1).
    // Bars 10 to 14 are from the user's second sheet (2026-12-20, same arrangement, 11 bars): its
    // 1-beat A pickup and bars 1 to 6 are our bars 3 to 9, where ours are kept (its bar 1 ends
    // G F♯ F♯ F E where ours has G G E; its bars 3 and 5 end D. C with a rest after, not a tied C).
    // Its bar 7, a whole C E A chord, left out (the user, 2026-12-20; it was a whole A): its bars 8 to 11 (E4 to D5, with quick D C turns) are at the sheet's pitch,
    // not an octave down, since an octave down is past the low end. The closing quarter rest left out.
    // The last bar ends E F G♯ B, as bar 12 does, and a half-note A follows (the user, 2026-12-20).
    // Their 32nd D C turns written as 16ths, the dotted eighth before each made an eighth, so the
    // reel's falling notes are long enough for their key letters (src/video/layout.test.js).
    // Chords: Am | | | | Fmaj7 | | | | Am7 | Am | Fmaj7 E7 | Am | Fmaj7 E7
    pattern: `E/0.75 A/0.25 G A/2.25 |
              G/0.25 A/0.25 G/0.25 A/0.25 G/0.25 A/0.25 C+/0.25 A/0.25 G/0.25 G/0.5 E |
              E/0.75 A/0.25 G A/2.25 |
              G/0.25 A/0.25 G/0.25 A/0.25 G/0.25 A/0.25 C+/0.25 A/0.25 G/0.25 G/0.5 E |
              r/0.5 C/0.25 D/0.25 E/0.25 D/0.25 E/0.25 D/0.25 E/0.25 G/0.25 E C/0.25 D/0.25 |
              E/0.25 A/0.25 G/0.5 A/0.75 G/0.25 E/0.75 D/0.25 D/0.5 C |
              C/0.25 D/0.25 E/0.25 D/0.25 E/0.25 D/0.25 E/0.25 G/0.25 E C/0.25 D/0.25 |
              E/0.25 A/0.25 G/0.5 A/0.75 G/0.25 E/0.75 D/0.25 D/0.5 C |
              D/0.5 E/3 |
              r/0.5 D+/0.25 C+/0.25 B/0.25 A/0.25 B/0.25 C+/0.25 G/0.5 D+/0.25 C+/0.25 B/0.25 A/0.25 B/0.25 C+/0.25 |
              F/0.5 D+/0.25 C+/0.25 B/0.25 A/0.25 B/0.25 C+/0.25 E/0.5 F/0.5 G#/0.5 B/0.5 |
              A/0.5 D+/0.25 C+/0.25 B/0.25 A/0.25 B/0.25 C+/0.25 G/0.5 D+/0.25 C+/0.25 B/0.25 A/0.25 B/0.25 C+/0.25 |
              F/0.5 D+/0.25 C+/0.25 B/0.25 A/0.25 B/0.25 C+/0.25 E/0.5 F/0.5 G#/0.5 B/0.5 |
              A/2`,
  },
  {
    id: 'punnagai-mannan-theme',
    credits: { song: 'Punnagai Mannan Theme Music', music: 'Ilaiyaraaja', film: 'Punnagai Mannan', year: 1986 }, // for the YouTube title and description (src/video/description.js)
    title: 'Punnagai Mannan Theme (piano melody)', // the sheet says "Punnagai Mannan Theme Music | Tamil Movie | Ilaiyaraaja | Kamal Haasan | Revathi"
    level: 'Decoded songs',
    bpm: 126,
    decoded: true,
    // Notes tied over a bar line are written once, so the sheet draws its bars of 4 itself.
    barBeats: 4,
    scale: 'E major',
    // C#4 to F#5: only the layout one place down holds both (row = C4…G5)
    layout: -1,
    hint: "Right-hand melody from your two Songscription sheets, in E major (four sharps). The keys slide one place for this song: A (C), W (C♯), E (D♯), D (E), T (F♯), Y (G♯), H (A), U (A♯), J (B), K (high C), O (high C♯), P (high D♯), ; (high E), ] (high F♯). It swings: most beats are a long note and a short one (a triplet). It opens with a quick W E W, then E D, T swinging up to a long Y, Y T (ri ga ri, ga Ga, Ma♯ da). It comes down D T D E D E to a long W, all twice, the second time ending W W E D Y. Then a long J, U and a long H, Y; T Y T Y and a long H, U; again a long J, U, a long H, Y; T Y T Y H O P. Then high: a quick ; P ; into a long ;, then ; ]; P O P into a long P, O P; ; ] ; into a long ;, ; ]; and a long P (high D♯). 126 BPM, so start at 60%.",
    // Right hand only, from the user's two Songscription sheets "Punnagai Mannan Theme Music | Tamil
    // Movie | Ilaiyaraaja | Kamal Haasan | Revathi", four sharps (E major), q = 126, C#4 to F#5.
    // The first sheet is 4/4 in triplets, 15 bars; the second (12/8, the same swing) starts on the
    // G# F# pickup at the end of bar 6, so its bars 1 and 2 are bars 7 and 8 here, and the rest
    // follows. Where they overlap (bars 9 to 15), the second sheet's version is kept: a single
    // melody line with rests, where the first had chords with long tied top notes. Chords and two
    // voices: only the top note kept. Quarter + eighth triplets (12/8's quarter + eighth) are
    // 0.667 + 0.333, eighth triplets 0.333 0.333 0.334; bars 1 and 5's triplets are D# E and F# G#,
    // its G# tied on through bar 2 (the user, 2026-12-21). Tied notes joined into the bar they start in.
    // The user cut the sheet after bar 16's first note (its G#7 arpeggio and the 6 bars after), and
    // had the half rests after bars 13 to 15's quick triplets, and bar 16's rest, filled by the note
    // before held on (2026-12-21); the same for bars 9 to 11's quarter rests after B and A.
    // Chords: | | | | | | | | C#m7 F#m | Dmaj7 D#m7b5 | E A | F#m | C#m | B | A | G# |
    // C#m B Bbm7b5 Amaj7 | G# | C#m F#/C# G# C7 | C#m | B B7 | B
    pattern: `C#/0.333 D#/0.333 C#/0.334 D#/0.667 E/0.333 F#/0.667 G#/4.333 G#/0.667 F#/0.333 |
              E F#/0.667 E/0.333 D# E/0.667 D#/0.333 | C#/4 |
              C#/0.333 D#/0.333 C#/0.334 D#/0.667 E/0.333 F#/0.667 G#/4.333 G#/0.667 F#/0.333 |
              E F#/0.667 E/0.333 D# E/0.667 D#/0.333 | C#/2 C#/0.667 D#/0.333 E/0.667 G#/0.333 |
              B/1.667 A#/0.333 A/1.667 G#/0.333 | F#/0.667 G#/0.333 F#/0.667 G#/0.333 A/1.667 A#/0.333 |
              B/1.667 A#/0.333 A/1.667 G#/0.333 | F#/0.667 G#/0.333 F#/0.667 G#/0.333 A C#+/0.667 D#+/0.333 |
              E+/0.333 D#+/0.333 E+/2.334 E+/0.667 F#+/0.333 |
              D#+/0.333 C#+/0.333 D#+/2.334 C#+/0.667 D#+/0.333 |
              E+/0.333 F#+/0.333 E+/2.334 E+/0.667 F#+/0.333 |
              D#+/3`,
  },
  {
    id: 'magale',
    credits: { song: 'Chellame Magale', music: 'Sai Abhyankkar', film: 'Baththa' }, // for the YouTube title and description (src/video/description.js)
    title: 'Chellame Magale (piano melody)', // the sheet says "Magale Audio Song | Baththa | Vijay Sethupathi | @SaiAbhyankkar | Balaji Tharaneetharan"
    level: 'Decoded songs',
    bpm: 144,
    decoded: true,
    barBeats: 3, // 3/4; bars 7 and 15's G is tied over the bar line and written once
    scale: 'G major',
    hint: "Right-hand melody from your three Songscription sheets, in G major (one sharp), in 3/4: count 1-2-3. Keys: D (D), F (E), Y (F♯), H (G), U (G♯), J (A), K (B), L (high C), ; (high D), ' (high E). It opens H J K, a long K, then J H and a long K (Pa Da Ni, Da Pa Ni), twice. Then J L K, J H and a long J, and H H into a very long H. All of that twice. Then K L K, K K and a long K, twice, then K L K and U J K (G♯ A B), and K L K, U J. The new part climbs higher: L ; L K, J K and a long L, twice (Sa Ri Sa Ni, Da Ni Sa). Then K K K, J H H H, a long K and J, K J H Y; then H J H H, J K L K, J H H F, Y F D F D, a long H, then the opening again. The last part (from a third sheet) starts low: F F F F, F J H Y H (Ga Ga Ga Ga, Ga Da Pa Ma♯ Pa), a long Y; it climbs to high ' (E) with J K ' J K and ' ; ; ', ends K L, then H J K, J H K again and down to a long H. 144 BPM, so start at 60%.",
    // Right hand only, from the user's Songscription sheet "Magale Audio Song | Baththa | Vijay
    // Sethupathi | @SaiAbhyankkar | Balaji Tharaneetharan", one sharp (G major), 3/4, q = 144,
    // 24 bars, G4 to C5 (D4 to D5 with the second sheet). Bars 7-8 and 15-16: the G dotted quarter tied into a dotted half (4.5 beats).
    // The G♯s are in bars 22 and 24, over F♯dim7 and E7.
    // Bars 25-37 are from the second sheet (same title, q = 145, the first sheet's 144 kept), merged
    // (2026-12-22): its bars 5-12 are bars 17-24 here, note for note. Its bars 1-4 cover bars 13-16
    // with another reading (r C B B | A G B A G | G G G G~ | G.); the first sheet's is kept. From its
    // bar 13 on: chords and two voices, only the top note kept (bar 19's half is G with B over it,
    // so B). Ties joined (bar 20's F♯ eighth into a quarter, 1.5; bar 23's G eighths, 1.5).
    // After that, the third sheet (same title, 6/8, q = 144, 24 bars, 2026-12-22): no bars in common
    // with the second sheet's end, so it follows the repeat. A 6/8 bar (six eighths) is 3 beats, so
    // barBeats 3 still draws it. Ties joined (bars 3 and 7's F♯, 2 beats; bar 9's A, 2.5; bars 10 and
    // 14's high E eighths, 1; bars 19 and 21's B, 2). Its C natural in bar 16 is over F7.
    // Its chords: Am7 | Em | Bm7 | Am7 | D7 | Em | Bm7 | Am7 | D7 | Em | Bm7 | Am7 | D7 | Em | Bm7 | F7 |
    // B7 | Gmaj7 | | Em7 | | C | D7 | Gmaj7
    // Its opening 8 bars are played again at the end (the user, 2026-12-22), after a dotted-half G with no rest (the user, 2026-12-22).
    // Chords: G | | Em | | C | D | G | | G | | Em | | C | D | G | | G | | B/F♯ | | F♯dim7 | | E7 | |
    // Am | E/G♯ | C/G | F♯m7♭5 | Em | Bm7 | Em | Bm7 | G | D/F♯ | C/E | D/F♯ | G
    pattern: `G A/0.5 B/1.5 | A/0.5 G/0.5 B/2 | G A/0.5 B/1.5 | A/0.5 G/0.5 B/2 |
              A C+/0.5 B/1.5 | A/0.5 G/0.5 A/2 | G G/0.5 G/4.5 |
              G A/0.5 B/1.5 | A/0.5 G/0.5 B/2 | G A/0.5 B/1.5 | A/0.5 G/0.5 B/2 |
              A C+/0.5 B/1.5 | A/0.5 G/0.5 A/2 | G G/0.5 G/4.5 |
              B/1.5 C+/0.5 B | B/0.5 B/0.5 B/2 | B/1.5 C+/0.5 B | B/0.5 B/0.5 B/2 |
              B/1.5 C+/0.5 B | G# A B | B/1.5 C+/0.5 B | G# A/2 |
              C+/1.5 D+/0.5 C+ | A/0.5 B/0.5 C+/2 | C+/1.5 D+/0.5 C+ | A/0.5 B/0.5 C+/2 |
              B B B | A G A | B/2 A | G F#/2 |
              G A G | A B C+ | B/2 A | G/3 |
              G A/0.5 B/1.5 | A/0.5 G/0.5 B/2 | G A/0.5 B/1.5 | A/0.5 G/0.5 B/2 |
              A C+/0.5 B/1.5 | A/0.5 G/0.5 A/2 | G G/0.5 G/4.5 |
              E/0.5 E/0.5 E/0.5 E/0.5 | E/0.5 A/0.5 G/0.5 A/0.5 G/0.5 F#/0.5 | F#/2 E/0.5 E/0.5 | E/0.5 B C+/0.5 A/0.5 G/0.5 |
              F#/0.5 A/0.5 G/0.5 F#/0.5 E/0.5 D/0.5 | E/0.5 A/0.5 G/0.5 A/0.5 F#/0.5 G/0.5 | F#/2 F#/0.5 G/0.5 |
              B/0.5 D+/0.5 C+/0.5 A A/0.5 | A/3 | A/0.5 B/0.5 E+ A/0.5 B/0.5 |
              E+ D+/0.5 D+ E+/0.5 | A/0.5 B/0.5 E+/0.5 D+/0.5 C+/0.5 D+/0.5 | B/1.5 C+/1.5 |
              A/0.5 B/0.5 E+ A/0.5 B/0.5 | E+ D+/0.5 D+ D+/0.5 | D+ C+/0.5 B/0.5 A/0.5 C+/0.5 |
              B/3 | G A/0.5 B/1.5 | A/0.5 G/0.5 B/2 | G A/0.5 B C+/0.25 B/0.25 | A/0.5 G/0.5 B/2 |
              A B/0.5 C+/0.5 E+/0.5 D+/0.5 | C+/0.5 B/0.5 A/0.5 B/0.5 A/0.5 G/0.5 | G/2 | G G/1.5 r/2`,
  },
  {
    id: 'arabic-kuthu',
    credits: { song: 'Arabic Kuthu', music: 'Anirudh Ravichander', film: 'Beast', year: 2022, telugu: { song: 'Halamithi Habibo', film: 'Beast' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Arabic Kuthu (piano melody)', // the sheet says "Arabic Kuthu - Video Song | Beast | Thalapathy Vijay | Pooja Hegde | Sun Pictures | Nelson | Anirudh"
    level: 'Decoded songs',
    bpm: 187,
    decoded: true,
    scale: 'D minor',
    barBeats: [4, ...Array(8).fill(6)], // 12/8 (four groups of three eighths), after a short first bar of 4 beats
    layout: -2, // the row runs D4 to A5, for the high G
    hint: "Right-hand melody from your Songscription sheet, in D minor (one flat, never played here), in 12/8: count four groups of three. The keys slide two places for this song, and it needs only five of them, side by side: J (C), K (D), L (E), ; (F), ' (high G), so Sa Ri Ga Ma Pa. It opens on L, six times (Ga). The main line is a long K, a rest, K K K K, L ; (Ri, climbing to Ma), answered from the top by ' ; L L L, L L, J L (Pa Ma Ga…, Sa Ga); the second answer stays on L instead of J. The last time, K K K K goes to J L (Sa Ga), then K L ; twice, and L K J (Ga Ri Sa) to end. 187 BPM, so start at 50%.",
    // Right hand only, from the user's Songscription sheet "Arabic Kuthu - Video Song | Beast |
    // Thalapathy Vijay | Pooja Hegde | Sun Pictures | Nelson | Anirudh" (2026-12-23), one flat
    // (D minor), 12/8 (6 beats a bar, a beat = a quarter), q = 187, 16 bars, C5 to G5, as written.
    // Bars 5 and 7 repeat bar 3, bar 8 repeats 4, bar 14 repeats 13, bar 15 repeats 12. The rests
    // after bar 16's last note are left out.
    // The user then cut bar 1, bar 2's long D and everything after bar 10's C, and had the rest at the
    // start taken out (2026-12-23): it starts on bar 2's E's, a lead-in of 4 beats.
    // Chords: Bb C | Am | Dm Bb | Am Gsus4 | Dm Bb | Am Gsus4 | Dm Bb | Am Gsus4 | Dm Bb | Am | Dm Bb |
    // Am Gsus4 | Dm Bb | Am Gsus4 | Dm Bb | Am Gsus4
    pattern: `E+/0.5 E+/0.5 E+/0.5 E+ E+/0.5 E+ |
              D+/1.5 r/0.5 D+/0.5 D+/0.5 D+/0.5 D+ E+/0.5 F+ |
              G+/0.5 F+ E+/0.5 E+/0.5 E+/0.5 E+/0.5 E+ C+/0.5 E+ |
              D+/1.5 r/0.5 D+/0.5 D+/0.5 D+/0.5 D+ E+/0.5 F+ |
              G+ F+/0.5 E+/0.5 E+/0.5 E+/0.5 E+/0.5 E+ E+/0.5 E+ |
              D+/1.5 r/0.5 D+/0.5 D+/0.5 D+/0.5 D+ E+/0.5 F+ |
              G+/0.5 F+ E+/0.5 E+/0.5 E+/0.5 E+/0.5 E+ C+/0.5 E+ |
              D+/1.5 r/0.5 D+/0.5 D+/0.5 D+/0.5 D+ C+/0.5 E+ |
              D+/0.5 E+/0.5 F+/0.5 D+/0.5 E+/0.5 F+/0.5 E+/0.5 D+/0.5 C+/2 r/0.5 r/0.5 `,
  },
  {
    id: 'kaththi-theme',
    credits: { song: 'Kaththi Theme', music: 'Anirudh Ravichander', film: 'Kaththi', year: 2014 }, // for the YouTube title and description (src/video/description.js)
    title: 'Kaththi Theme (piano melody)', // the sheet says "Kaththi Theme - The Sword of Destiny | Audio Song | Vijay | Anirudh Ravichander"
    level: 'Decoded songs',
    bpm: 139,
    decoded: true,
    barBeats: 4, // bar 16's last F is tied over the bar line and written once
    scale: 'F minor',
    chromatic: true, // leans on F♯ and A on purpose
    hint: "Right-hand melody from your Songscription sheet, in F minor (four flats), in the normal layout. Keys: R (D♯), G (F), Y (F♯), H (G), U (G♯), J (A), I (A♯), L (high C). It swings: long short, long short (a triplet). The first line is G Y, G R, G Y, U (Ma Ma♯, Ma ga, Ma Ma♯, da), then Y U, J U, Y G, R (Ma♯ da, Da da, Ma♯ Ma, ga). The next time it ends sooner: Y U, J Y and a long G (Ma). All of that twice. Then quick even threes: G, G H U, G, G H U (Ma, Ma Pa da), then G, G H U, G H U, H U I, climbing to ni; again G, G H U, G, G H U, up to L U H, G, R G H, G (Sa da Pa, Ma, ga Ma Pa, Ma). That comes twice too, ending on a held G (Ma). 139 BPM, so start at 60%.",
    // Right hand only, from the user's Songscription sheet "Kaththi Theme - The Sword of Destiny |
    // Audio Song | Vijay | Anirudh Ravichander" (2026-12-23), four flats (F minor), 4/4, q = 139,
    // 18 bars, C4 to C5, as written. Bars 3, 5 and 7 repeat bar 1, bar 6 repeats 2, bar 8 repeats 4,
    // bars 13 to 16 repeat 9 to 12. Quarter + eighth triplets are 0.667 + 0.333, eighth triplets
    // 0.333 0.333 0.334. Tied notes joined: bar 16's last F (2 beats). Bars 12 and 16's low E is
    // written flat (D♯ here), though the chord above it says Em(♭5). The user cut the
    // ending after that F (F C G♯ A♯ B, high C; 2026-12-23).
    // Chords: Fm Ab | Fm | Ab | Fm | Ab | Fm | Ab | Fm/Ab | Ab | Bb | Db | Eb Em(b5) Fm |
    // Ab | Bb | Db | Eb Em(b5) | Fm |
    pattern: `F/0.667 F#/0.333 F/0.667 D#/0.333 F/0.667 F#/0.333 G# |
              F#/0.667 G#/0.333 A/0.667 G#/0.333 F#/0.667 F/0.333 D# |
              F/0.667 F#/0.333 F/0.667 D#/0.333 F/0.667 F#/0.333 G# |
              F#/0.667 G#/0.333 A/0.667 F#/0.333 F/2 |
              F/0.667 F#/0.333 F/0.667 D#/0.333 F/0.667 F#/0.333 G# |
              F#/0.667 G#/0.333 A/0.667 G#/0.333 F#/0.667 F/0.333 D# |
              F/0.667 F#/0.333 F/0.667 D#/0.333 F/0.667 F#/0.333 G# |
              F#/0.667 G#/0.333 A/0.667 F#/0.333 F/2 |
              F F/0.333 G/0.333 G#/0.334 F F/0.333 G/0.333 G#/0.334 |
              F F/0.333 G/0.333 G#/0.334 F/0.333 G/0.333 G#/0.334 G/0.333 G#/0.333 A#/0.334 |
              F F/0.333 G/0.333 G#/0.334 F F/0.333 G/0.333 G#/0.334 |
              C+/0.333 G#/0.333 G/0.334 F D#/0.333 F/0.333 G/0.334 F |
              F F/0.333 G/0.333 G#/0.334 F F/0.333 G/0.333 G#/0.334 |
              F F/0.333 G/0.333 G#/0.334 F/0.333 G/0.333 G#/0.334 G/0.333 G#/0.333 A#/0.334 |
              F F/0.333 G/0.333 G#/0.334 F F/0.333 G/0.333 G#/0.334 |
              C+/0.333 G#/0.333 G/0.334 F D#/0.333 F/0.333 G/0.334 F/2`,
  },
  {
    id: 'jd-intro',
    credits: { song: 'Master BGM', music: 'Anirudh Ravichander', film: 'Master', year: 2021 }, // for the YouTube title and description (src/video/description.js)
    title: 'Master BGM (piano melody)', // renamed by the user (2026-12-24; was JD Intro, so the id stays jd-intro); the first sheet says "JD Intro (Background Score)"
    level: 'Decoded songs',
    bpm: 102,
    decoded: true,
    barBeats: [...Array(19).fill(4), 4.25, 4], // the last E has a bar to itself; the ending's long B is tied over the bar line and written once
    scale: 'E minor',
    hint: "Right-hand melody from your four Songscription sheets, in E minor (one sharp, F♯), in the normal layout. Keys: D (D), F (E), Y (F♯), H (G), J (A), K (B), L (high C), ; (high D), ' (high E). The opening is slow: F F and a long F (Ga), then Y H Y D F Y (Ma♯ Pa Ma♯ Ri Ga Ma♯) and F F F again, all played twice. Then the quick tune, twice, F F F J H Y J H Y J H (Ga Ga Ga Da Pa Ma♯ Da Pa Ma♯ Da Pa), each time answered by a held Y (Ma♯) and a run down to D (Ri). Next it walks up in even notes, F Y H J K (Ga Ma♯ Pa Da Ni), then Y H J (Ma♯ Pa Da), and comes down H J H F, Y H Y D (Pa Da Pa Ga, Ma♯ Pa Ma♯ Ri). The second part goes on with the same tune: F F F J H (Ga Ga Ga Da Pa), Y J H (Ma♯ Da Pa), Y H Y (Ma♯ Pa Ma♯), three times. The fourth time it turns down instead: F F F J H, Y H Y, then D F Y (Ri Ga Ma♯). The ending climbs J K L ; ' (Da Ni Sa Ri Ga) and drops to a long K (Ni), held for four beats. Straight after, it goes up and back, J K L K J (Da Ni Sa Ni Da), and falls H F (Pa, low Ga), the last F held for four beats. 102 BPM, so start at 75%.",
    // The opening is from a fourth sheet, "When Anirudh cooked!!" (2026-12-24), E minor, 4/4, q = 100
    // (played at 102 here), 19 bars, as written, put at the start (the user). Tied notes joined, so the
    // long E's of bars 1, 3, 5 and 7 run through the next bar; the last E is held through the closing
    // rest. (The "Master interval Bgm" sheet was there first, for a moment.)
    // Chords: Em | (Em) D | Em | Em, twice | then Em | Em D, twice | Em | C D | Em | C/E D, twice | Em
    // Right hand only, from the user's Songscription sheet "JD Intro (Background Score)"
    // (2026-12-23), no sharps or flats (A minor), 4/4, q = 102, 5 bars. Written an octave higher:
    // the sheet runs E3 to E4, below the lowest key. Tied notes joined: bar 1's C (0.75), bar 3's
    // last A into bar 4 (0.5), bar 4's low E (1). The rest after the last note is left out.
    // The user then cut bar 1's E and the ending with the words (bar 4's E D C and bar 5), and had
    // the B held on through the empty bar after it (5 beats, tied; then cut to 3), and the rests that began
    // each of the two lines taken out (2026-12-23).
    // Chords: Am/E | E | C (beat 3) | G Am | G (beat 2)
    // Second part from a second sheet (2026-12-23), one sharp (E minor), 4/4, q = 101 (played at 102
    // here): 4 bars and a last E, as written, in octaves there and only the lower note here (the
    // user). Its opening rests (1.5 beats, under left-hand notes) are left out. Bars 2 and 3 repeat bar 1. No overlap with the first sheet.
    // The first part has no F at all, so E minor fits the whole song.
    // Chords: Em | Esus4 G/B A Em | (E) G/B A Em | (E) G/B A C | (C) Em/G |
    // Third part from a third sheet (2026-12-23), E minor, 4/4, q = 100 (played at 102 here), 5 bars,
    // as written: the second part's four bars again with quicker E's and held left-hand chords, then
    // a bar with the words "Ana a bana a". It overlaps the second sheet by one note: that sheet's last E
    // falls on this one's opening 16th rest, so it fills it (four even E's, as in its bar 3). The user
    // then cut the bar with the words (2026-12-23).
    // Chords: Em F#m7(b5)/E Am/E | (the same) | (the same) | C Bm | Em F#m7(b5)/E
    // The user then cut the opening's last seven bars, and had the first sheet's part (A B C D E, the long
    // B, and A B C B A G E) moved from between the opening and the second part to the very end, where
    // its closing rest is left out (2026-12-24).
    // The third part (from the third sheet) was cut by the user (2026-12-24).
    // Bars 13 and 14 of that sheet (the even notes) were then put back after its quick tune (the user, 2026-12-24).
    // The user then made the ending's long B 4 beats, and had the last E held through its bar (2026-12-24).
    pattern: `E/0.5 E/0.5 E/5 |
              F#/0.5 G/0.25 F#/0.25 D/0.5 E/0.25 F#/0.25 |
              E/0.5 E/0.5 E/7 |
              E/0.5 E/0.5 E/5 |
              F#/0.5 G/0.25 F#/0.25 D/0.5 E/0.25 F#/0.25 |
              E/0.5 E/0.5 E/7 |
              E/0.5 E/0.5 E/0.5 A/0.25 G/0.25 F#/0.5 A/0.25 G/0.25 F#/0.5 A/0.25 G/0.25 |
              F#/1.5 G/0.25 F#/0.25 E/0.25 F#/0.25 G/0.5 F#/0.25 E/0.25 D/0.5 |
              E/0.5 E/0.5 E/0.5 A/0.25 G/0.25 F#/0.5 A/0.25 G/0.25 F#/0.5 A/0.25 G/0.25 |
              F#/1.5 G/0.25 F#/0.25 E/0.25 F#/0.25 G/0.25 A/0.25 G/0.25 F#/0.25 E/0.25 D/0.25 |
              E/0.5 F#/0.5 G/0.5 A/0.5 B/0.5 F#/0.5 G/0.5 A/0.5 |
              G/0.5 A/0.5 G/0.5 E/0.5 F#/0.5 G/0.5 F#/0.5 D/0.5 |
              E/0.5 E/0.5 E/0.5 A/0.25 G/0.25 F#/0.5 A/0.25 G/0.25 F#/0.5 G/0.25 F#/0.25 |
              E/0.5 E/0.5 E/0.5 A/0.25 G/0.25 F#/0.5 A/0.25 G/0.25 F#/0.5 G/0.25 F#/0.25 |
              E/0.5 E/0.5 E/0.5 A/0.25 G/0.25 F#/0.5 A/0.25 G/0.25 F#/0.5 G/0.25 F#/0.25 |
              E/0.5 E/0.5 E/0.5 A/0.25 G/0.25 F#/0.5 G/0.25 F#/0.25 D/0.5 E/0.25 F#/0.25 |
              A/0.25 B/0.25 C+/0.75 D+/0.5 E+/0.25 B/4 |
              A/0.25 B/0.25 C+/0.5 B/0.25 A/0.5 G/0.5 E/4`,
  },
  {
    id: 'pela-pela',
    credits: { song: 'Pela Pela', music: 'Harris Jayaraj', film: 'Veedokkade', year: 2009, tamil: { song: 'Pala Pala', film: 'Ayan' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Pela Pela (piano melody)', // the file says "Pela Pela - Video Song - Veedokkade - Telugu - Suriya - Tamannaah - 4K UHD"
    level: 'Decoded songs',
    bpm: 131,
    decoded: true,
    barBeats: [2.5, 4], // a short first bar; notes tied over a bar line are written once
    scale: 'D minor',
    layout: -1, // C4 to G5: the opening reached high G (the user has since cut it)
    hint: "Right-hand melody from your Songscription MIDI file, in D minor, with A♯. The keys slide one place for this song: A (C), S (D), D (E), F (F), G (G), H (A), U (A♯), K (high C), L (high D). It opens with the main line, which sits on H: H H H U U K H (Da Da Da ni ni Sa Da), twice, then falls H H H H G G H F, D D G D F D S (down to Ri). The second part stays on F: F F F G F A F (Ma Ma Ma Pa Ma Sa Ma). The third jumps up, H L L K K U U H (Da Ri Ri Sa Sa ni ni Da). At the end the main line comes back, as at the start. It is a long song: learn one part at a time. 131 BPM, so start at 50%.",
    // Right hand only, from the user's Songscription MIDI file "Pela Pela - Video Song - Veedokkade -
    // Telugu - Suriya - Tamannaah - 4K UHD.mid" (2026-12-24; tools/midi-to-pattern.py), D minor by its
    // notes, 4/4, q = 131, C4 to G5, as written. The rest before the first note is left out, and so
    // are four bars with no melody after the high D that ends bar 41 (left hand only there).
    // The user then cut the opening before the first main line and everything after bar 60, and had the
    // main line from the start put at the end instead, now its first four bars (2026-12-24).
    // Then every rest after a note was given to that note, held on through it (the user, 2026-12-24),
    // so a note that runs into the next bar is written once, in the bar where it starts.
    pattern: `r/0.5 A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.25 C+/0.25 A/1.5 |
              A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.25 C+/0.25 A/1.5 |
              A/0.25 A/0.25 A/0.5 A/0.5 G/0.5 G/0.25 A/0.25 F |
              E/0.5 E/0.25 G/0.25 E/0.5 F/0.25 E/0.25 D/2.5 |
              A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.25 C+/0.25 A/1.5 |
              A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.25 C+/0.25 A/1.5 |
              A/0.25 A/0.25 A/0.5 A/0.5 G/0.5 G/0.25 A/0.25 F |
              E/0.5 E/0.25 G/0.25 E/0.5 F/0.25 E/0.25 D/2.5 |
              F/0.5 F/0.5 F/0.5 G/0.5 F/0.5 C/0.5 F |
              F/0.5 F/0.5 F/0.5 G/0.5 F/0.5 C/0.5 F |
              F/0.5 F/0.5 F/0.5 F/0.5 F/0.5 E/0.5 E/0.5 |
              D/0.5 E/0.5 D/0.5 C/0.5 E/2.5 |
              F/0.5 F/0.5 F/0.5 G/0.5 F/0.5 D/0.5 F |
              F/0.5 F/0.5 F/0.5 G/0.5 F/0.5 D/0.5 F |
              F/0.5 F/0.5 F/0.5 F/0.5 G/0.5 G/0.5 G/0.5 |
              F/0.5 G/0.5 A/0.5 A/0.5 G/2 |
              A/0.75 D+/0.25 D+/0.5 C+/0.5 C+/0.5 A#/0.5 A#/0.5 A/0.5 |
              G/0.5 A/0.5 A#/0.5 C+/0.5 A/1.5 G/0.5 |
              F/0.5 G/0.5 A/0.5 A/0.5 G G/0.5 G/0.5 |
              E/0.5 G/0.5 F/0.5 E/0.5 D/2 |
              A/0.75 D+/0.25 D+/0.5 C+/0.5 C+/0.5 A#/0.5 A#/0.5 A/0.5 |
              G/0.5 A/0.5 A#/0.5 C+/0.5 A A/0.5 G/0.5 |
              F/0.5 G/0.5 A/0.5 A/0.5 G G/0.5 F/0.5 |
              E/0.5 F/0.5 F/0.5 G/0.5 A/0.5 A#/0.5 C#+/0.5 D+ |
              A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.5 A/1.5 |
              A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.5 A/1.5 |
              A/0.5 A/0.5 A/0.5 G/0.5 G/0.5 F/0.5 G/0.5 |
              E/0.5 F/0.5 E/0.5 F/0.5 D/2.5 |
              A/0.5 A/0.5 A/0.5 D+/0.5 D+/0.5 A/1.5 |
              A/0.5 A/0.5 A/0.5 D+/0.5 D+/0.5 A/1.5 |
              A/0.5 A/0.5 A/0.5 G/0.5 G/0.5 F/0.5 G/0.5 |
              E/0.5 F/0.5 E/0.5 F/0.5 D/2.5 |
              A/0.5 G#/0.5 A/0.5 A#/0.75 A/1.75 |
              A/0.5 G/0.5 A/0.5 A#/0.75 A/1.75 |
              A/0.5 D+/0.5 A/0.5 G/0.75 F/0.75 F/0.5 |
              E/0.5 E/0.5 F/0.5 G/0.5 A/2.5 |
              A/0.5 G#/0.5 A/0.5 A#/0.75 A/1.75 |
              A/0.5 G/0.5 A/0.5 A#/0.75 A/1.75 |
              A/0.5 D+/0.5 A/0.5 G/0.75 F/0.75 F/0.5 |
              E/0.5 E/0.5 F/0.5 E/0.5 D D+ |
              C/0.5 D/0.5 E/0.5 F/0.5 F/0.5 F/0.5 F/0.5 F/0.5 |
              F/3 F/0.5 F/0.5 |
              E/0.5 G/0.5 F/0.5 E/0.5 D/0.5 C/0.5 C/0.5 D/0.5 |
              D/0.5 E/3.5 |
              C/0.5 D/0.5 E/0.5 F/0.5 F/0.5 F/0.5 F/0.5 F/0.5 |
              A/0.5 G/2.5 F/0.5 F/0.5 |
              E/0.5 G/0.5 F/0.5 E/0.5 D/0.5 C/0.5 C/0.5 D |
              E/3.5 |
              F/0.5 G/0.5 A/0.5 C+/0.5 C+/0.5 C+/0.5 C+/0.5 C+/0.5 |
              C+/3 C+/0.5 C+/0.5 |
              A#/0.5 D+/0.5 C+/0.5 A#/0.5 A/0.5 A/0.5 F/0.5 F/0.5 |
              G/4 |
              F/0.5 G/0.5 A/0.5 C+/0.5 C+/0.5 C+/0.5 C+/0.5 C+/0.5 |
              C+/3 C+/0.5 C+/0.5 |
              E+/0.5 D+/0.5 C+/0.5 A#/0.5 A/0.5 A/0.5 F/0.5 F/0.5 |
              G/4 |
              A/0.5 A/0.25 A/0.25 A#/0.5 A/0.5 G/0.5 A/1.5 |
              A/0.5 A/0.25 A/0.25 C#+/0.5 A/0.5 A#/0.5 A A/0.25 A/0.25 |
              A/0.5 A/0.5 A#/0.5 A/0.5 G/0.5 A A/0.25 A/0.25 |
              A/0.5 D+/0.5 C#+/0.5 A#/0.5 A/0.5 G/0.5 F/0.5 E |
              A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.25 C+/0.25 A/1.5 |
              A/0.5 A/0.5 A/0.5 A#/0.5 A#/0.25 C+/0.25 A/1.5 |
              A/0.25 A/0.25 A/0.5 A/0.5 G/0.5 G/0.25 A/0.25 F |
              E/0.5 E/0.25 G/0.25 E/0.5 F/0.25 E/0.25 D/2.5`,
  },
  {
    id: 'prema-ane-pariksha-raasi',
    credits: { song: 'Prema Ane Pariksha Raasi', music: 'A. R. Rahman', film: 'Premikula Roju', year: 1999, tamil: { song: 'Kaadhalenum Thervezhudhi', film: 'Kaadhalar Dhinam' } }, // for the YouTube title and description (src/video/description.js)
    title: 'Prema Ane Pariksha Raasi (piano melody)', // the file says "Prema Ane Pariksha Raasi Full Video Song 4K - Premikula Roju Telugu Songs - A.R.Rahman"
    level: 'Decoded songs',
    bpm: 100,
    decoded: true,
    scale: 'D♯ minor',
    layout: 2, // G3 to D5 (C on F): the opening is played on the octave key, on A♯3 to A♯4
    hint: "Right-hand melody from your Songscription MIDI file, in D♯ minor, mostly black keys. The keys slide two places for this song: E (low A♯), D (low B), Y (D♯), J (F), I (F♯), O (G♯), P (A♯). Press X (the octave key) first and play the opening tune, which rocks E I E I E (ni Ma♯ ni Ma♯ ni), up to a high P (A♯). Press Z to come back down for the singing: Y I O P (ga Ma♯ da ni), O O K O (da da Pa da), I I J I (Ma♯ Ma♯ Ma Ma♯), J J Y J (Ma Ma ga Ma), twice. Then come quick notes on J and I, and the same four lines again with little runs in between. It ends rocking on J and I. 100 BPM, so start at 50 to 75%.",
    // Right hand only, from the user's Songscription MIDI file "Prema Ane Pariksha Raasi Full Video
    // Song 4K - Premikula Roju Telugu Songs - A.R.Rahman.mid" (2026-12-24; tools/midi-to-pattern.py),
    // D♯ minor by its notes, 4/4, q = 100 (102 for the first two bars), as written. Three bars with no
    // melody after the opening are left out. D4 to A♯5 is a semitone more than any layout holds, so the
    // opening (bars 1 to 8) is on the octave key, written an octave lower: X at the "x", Z at the "z".
    // The user then cut the quick run down before the opening (a 1.75-beat first bar).
    // Then every rest was given to the note before it, held on through it (the user, 2026-12-24).
    pattern: `x A#-/0.5 F#/0.25 A#-/0.5 F#/0.25 A#-/0.5 B- G#/0.5 B-/0.5 |
              A#-/0.5 F#/0.25 A#-/0.5 F#/0.25 A#-/0.5 D D#/0.5 F/0.5 |
              A#-/0.5 F#/0.25 A#-/0.5 F#/0.25 A#-/0.5 B-/0.5 A#/0.5 G#/0.5 F#/0.5 |
              F/0.5 D#/0.5 D/0.5 F/0.5 D#/2 |
              A#-/0.5 F#/0.25 A#-/0.5 F#/0.25 A#-/0.5 B- G#/0.5 B-/0.5 |
              A#-/0.5 F#/0.25 A#-/0.5 F#/0.25 A#-/0.5 F/0.5 D#/0.5 D/0.5 F/0.5 |
              A#-/0.5 F#/0.25 A#-/0.5 F#/0.25 A#-/0.5 B- A#/0.5 G#/0.5 |
              F#/0.5 F/0.5 D/0.5 F/0.5 D#/2 |
              z D#/0.5 F#/0.5 G#/0.5 A#/2.5 |
              G#/0.25 G#/0.5 G#/0.25 G/0.5 G#/2.5 |
              F#/0.75 F#/0.25 F/0.5 F#/2 G#/0.25 F#/0.25 |
              F/0.5 F/0.5 D#/0.5 F/2.5 |
              D#/0.5 F#/0.5 G#/0.5 A#/2.5 |
              G#/0.25 G#/0.5 G#/0.25 G/0.5 G#/2.5 |
              F#/0.75 F#/0.25 F/0.5 F#/2 G#/0.25 F#/0.25 |
              F/0.5 F/0.5 D#/0.5 F/2.5`,
  },
  {
    id: 'we-wish-you-a-merry-christmas',
    credits: { song: 'We Wish You a Merry Christmas', music: 'Traditional' }, // for the YouTube title and description (src/video/description.js)
    title: 'We Wish You a Merry Christmas (piano melody)',
    level: 'Decoded songs',
    bpm: 128,
    decoded: true,
    scale: 'C major',
    layout: -1, // G4 to F5 (C on A), so the first note, G, is on the G key
    hint: 'The traditional English carol, in C major, 3 beats to a bar, all on white keys. The keys slide one place for this song, so G is on the G key: G (G), H (A), J (B), K (high C), L (high D), ; (high E), \' (high F). "We wish you a merry Christmas" starts G K K L K J (Pa Sa Sa Ri Sa Ni) and comes three times, each time a step higher. Then the whole tune plays once more.',
    // Public domain, not from a transcriber: written out by Claude from memory (the user asked
    // for it here, 2026-12-25). 3/4 with a 1-beat pickup. The user cut it to
    // the verse, the main hook, and asked for that twice, then moved it from F to C major,
    // and then up an octave to open on G, on the G key (2026-12-25).
    // Tried and reverted the same day: the first time in F (starting on C), the second in C.
    pattern: `G | C+ C+/0.5 D+/0.5 C+/0.5 B/0.5 | A A A | D+ D+/0.5 E+/0.5 D+/0.5 C+/0.5 | B G G |
              E+ E+/0.5 F+/0.5 E+/0.5 D+/0.5 | C+ A G/0.5 G/0.5 | A D+ B | C+/2 G |
              C+ C+/0.5 D+/0.5 C+/0.5 B/0.5 | A A A | D+ D+/0.5 E+/0.5 D+/0.5 C+/0.5 | B G G |
              E+ E+/0.5 F+/0.5 E+/0.5 D+/0.5 | C+ A G/0.5 G/0.5 | A D+ B | C+/2`,
  },
  {
    id: 'the-wild-theme',
    credits: { song: 'OM Movie BGM', music: 'Sai Abhyankkar', film: 'OM' }, // from the user (2026-12-28); for the YouTube title and description (src/video/description.js)
    title: 'OM Movie BGM Piano Notes', // named by the user (2026-12-28; was The Wild Theme, so the id stays the-wild-theme); the file says "The Wild Theme"
    level: 'Decoded songs',
    bpm: 127,
    decoded: true,
    scale: 'D minor',
    tieTriplets: true, // the held E's come out of a triplet
    hint: "Right-hand melody from your Songscription MIDI file, in D minor, only five notes, all white keys in the normal layout: D (D), F (E), G (F), H (G), J (A). It opens D F F (Ri Ga Ga) three times with a triplet swing, then a quick run up and down, D F G H G F (Ri Ga Ma Pa Ma Ga). All that comes twice. Then slow notes: H, a long J, H G (Pa Da, Pa Ma) and H G D H (Pa Ma Ri Pa), then a long J, H G again with the end changed (H G D G H). It finishes rocking quickly on G and F and rests on D. 127 BPM with three notes to a beat in the runs, so start at 50%.",
    // Right hand only, from the user's Songscription MIDI file "The Wild Theme.mid" (2026-12-27;
    // tools/midi-to-pattern.py), 4/4 with a 2-beat first bar, q = 127. D minor by its left hand
    // (D, F, A♯ and A in the bass). Every rest is given to the note before it, held on through it.
    // The file's last A, the start of a next phrase, was cut by the user (2026-12-28).
    // Bar 9 opens with an extra 1-beat G, so it has 5 beats (the user, 2026-12-28; not in the file).
    // Tried and removed the same day: a second part from a Songscription sheet with Tamil words ("All time ...").
    pattern: `D/0.667 E/0.667 E D/0.666 E/0.667 E/0.333 |
              D/0.667 E/0.667 E D/0.666 E/0.667 E/0.333 |
              D/0.667 E/0.667 E D/0.666 E/0.667 E/0.333 |
              D/0.333 E/0.333 F/0.334 G/0.333 F/0.333 E/0.334 D/0.333 E/0.333 F/0.334 G/0.333 F/0.333 E/0.334 |
              D/0.667 E/0.667 E D/0.666 E/0.667 E/0.333 |
              D/0.667 E/0.667 E D/0.666 E/0.667 E/0.333 |
              D/0.667 E/0.667 E D/0.666 E/0.667 E/0.333 |
              D/0.333 E/0.333 F/0.334 G/0.333 F/0.333 E/0.334 D/0.333 E/0.333 F/0.334 |
              G A/2 G F |
              G F D G |
              A/2 G F |
              G F D/0.75 F/0.75 G/0.5 |
              A G/0.5 F/0.5 G F/0.5 E/0.5 |
              F/0.333 E/0.333 F/0.334 E/0.333 D/0.333 E/0.334 F/0.333 E/0.333 F/0.334 E/0.333 F/0.333 G/0.334 |
              F/0.333 E/0.333 D/2.834`,
  },
  {
    id: 'pavazha-malli',
    credits: { song: 'Pavazha Malli', music: 'Sai Abhyankkar' }, // an independent single, no film; for the YouTube title and description (src/video/description.js)
    title: 'Pavazha Malli (piano melody)', // the file says "SaiAbhyankkar - Pavazha Malli -Music Video- - Kayadu - Shruti Haasan - Vivek - Thejo - Think Indie (as played)"
    level: 'Decoded songs',
    bpm: 206,
    decoded: true,
    barBeats: [3, 6], // a half first bar; notes tied over a bar line are written once
    barsPerRow: 1, // up to 12 notes in a bar
    scale: 'F♯ minor',
    layout: 2, // G3 to D5 (C on F): the melody runs A3 to B4
    hint: "Right-hand melody from your Songscription MIDI file, an octave lower, in F♯ minor. The keys slide two places for this song: S (low A), D (low B), T (C♯), G (D), Y (D♯), H (E), I (F♯), O (G♯), L (A), ; (B). F♯ (I) is home: keep a finger there, as many lines just repeat it. It opens H I H H T T (Ga Ma♯ Ga Ga ri ri), then dips T H T D S (ri Ga ri Ni Da) to the low A. The middle stays on I, with O (G♯) and a long L (A) above it. Then comes the quick turn H L O L O I I I O (Ga Da da Da da Ma♯ Ma♯ Ma♯ da), four times. The last part steps down O, I, H, Y, G (da Ma♯ Ga ga Ri), twice. The pulse is in threes: count three quick notes to each foot tap. 206 BPM, so start at 50%.",
    // Right hand only, from the user's Songscription MIDI file "SaiAbhyankkar - Pavazha Malli -Music
    // Video- ... (as played).mid" (2026-12-29; tools/midi-to-pattern.py), F♯ minor by its notes and its
    // bass, q = 206 (203 to 216, as played). Its bars are 6 beats, felt as four dotted quarters (12/8).
    // Written an octave lower: the file runs A4 to B5, above the top key. Its timing is as played, so
    // every note is moved to the nearest half beat (0.06 at most). Every rest is given to the note
    // before it, held on through it.
    pattern: `F#/0.5 F#/0.5 E |
              E/0.5 A/0.5 G#/0.5 A/0.5 G#/0.5 F#/0.5 F#/0.5 F# G#/1.5 |
              F#/0.5 F# G#/1.5 F#/0.5 F# G#/1.5 |
              E/0.5 A/0.5 G#/0.5 A/0.5 G#/0.5 F#/0.5 F#/0.5 F# G#/1.5 |
              F#/0.5 F# G#/2.5 F#/0.5 F#/0.5 E |
              E/0.5 A/0.5 G#/0.5 A/0.5 G#/0.5 F#/0.5 F#/0.5 F# G#/1.5 |
              F#/0.5 F# G#/1.5 F#/0.5 F# G#/1.5 |
              E/0.5 A/0.5 G#/0.5 A/0.5 G#/0.5 F#/0.5 F#/0.5 F# G#/1.5 |
              F#/0.5 F#/0.5 G#/0.5 E/0.5 F#/3 E/0.5 E/0.5 |
              E/0.5 G# G# G#/0.5 G# F# F#/0.5 F#/0.5 |
              F#/0.5 E E E/0.5 E D# D#/0.5 D#/0.5 |
              D#/0.5 D D/0.5 D D/0.5 E/0.5 F#/0.5 E/0.5 D/0.5 C#/0.5 |
              C# D E E/0.5 F#/1.5 E/0.5 E/0.5 |
              E/0.5 G# G# G#/0.5 G# F# F#/0.5 F#/0.5 |
              F#/0.5 E E E/0.5 E D# D#/0.5 D#/0.5 |
              D#/0.5 D D D/0.5 D/0.5 E/0.5 F#/0.5 E/0.5 D/0.5 C#/0.5 |
              C# D E E/0.5 F#/2.5`,
  },
];

const CHORD_NAMES = { '0,4,7': 'C', '5,9,0': 'F', '9,0,4': 'Am', '4,7,11': 'Em', '7,11,2': 'G' };

export const SONG_LIBRARY = RAW.map(s => {
  const { events, totalBeats } = parseSong(s.pattern);
  for (const e of events) {
    if (e.notes.length > 1) e.label = CHORD_NAMES[e.notes.map(n => n.semitone).join(',')] ?? null;
  }
  return { ...s, events, totalBeats };
});
export const songFromLibrary = Object.fromEntries(SONG_LIBRARY.map(s => [s.id, s]));
