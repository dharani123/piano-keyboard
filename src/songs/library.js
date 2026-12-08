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
    bpm: 120,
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
    credits: { music: 'Anirudh Ravichander', film: '3', year: 2012 }, // for the YouTube title and description (src/video/description.js)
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
    credits: { music: 'Anirudh Ravichander', film: '3', year: 2012 }, // for the YouTube title and description (src/video/description.js)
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
    scale: 'E♭ major',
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
    scale: 'B♭ minor',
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
    scale: 'B♭ minor',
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
    scale: 'E♭ minor',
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
    credits: { song: 'Enduko Emo', music: 'Harris Jayaraj', film: 'Rangam', year: 2011 }, // for the YouTube title and description (src/video/description.js)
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
    credits: { music: 'Yuvan Shankar Raja', film: 'Aawaara', year: 2010 }, // for the YouTube title and description (src/video/description.js)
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
    credits: { music: 'Yuvan Shankar Raja', film: '7/G Brundavan Colony', year: 2004 }, // for the YouTube title and description (src/video/description.js)
    title: '7/G Brundavan Colony BGM (piano melody)', // renamed by the user (2026-12-07; was 7G Rainbow Colony Theme)
    level: 'Decoded songs',
    bpm: 91,
    decoded: true,
    scale: 'E♭ major',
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
    id: 'ninne',
    credits: { song: 'Ninne', artist: 'Siddharth' }, // from the sheet's title "Ninne Video Song _ Siddharth" (for the YouTube title and description, src/video/description.js)
    title: 'Ninne (piano melody)',
    level: 'Decoded songs',
    bpm: 95,
    decoded: true,
    scale: 'F major',
    layout: -2, // the row runs D4 to A5: the tune goes up to G5
    hint: "Right-hand melody from your Songscription sheet, in F major (one flat), on the D layout (the row starts on D and runs to high A): A (D), S D F (E F G), T (A♭, once), G Y (A B♭), J K L ; ' (high C D E F G). It opens D, S D F (F, E F G) and a quick D F G Y J Y (F G A B♭ C B♭) run to G (A). Bars 3 to 9 swing G G ; ; L L ; ; (A A, high F F E E F F) and fall L L K J (E E D C), with Y Y G D F (B♭ B♭ A F G) in bar 6. Bar 10 runs down Y J Y G T F D (B♭ C B♭ A A♭ G F), then A and G (low D, A). It ends G J G F F on a long G (A C A G G, A), then the same to a long D (F). 95 BPM, so start at 75%.",
    // Right hand only, from the user's Songscription sheet "Ninne Video Song _ Siddharth", F major
    // (1 flat), 4/4, q = 95, 12 bars, at the pitch written (D4 to G5). Tied notes joined (bars 11
    // and 12: the eighth tied into the half, 2.5 beats). Bar 10 has an A♭ (G#) in a falling
    // sixteenth run, then a D and A♮ in quarters. Bars 7 and 8 are bars 3 and 4 again, without
    // bar 4's G F sixteenths; bar 9 is bar 5 starting on A.
    // Chords (left hand): rest | rest | Dm | Dm | Am | B♭ C | Dm | Dm | Am | B♭ F D | Dm | Dm
    pattern: `r F r/0.5 E/0.25 F/0.25 G |
              r/0.5 F/0.25 G/0.25 A/0.25 A#/0.25 C+/0.25 A#/0.25 A r |
              A/0.5 A/0.5 F+/0.5 F+/0.5 E+/0.5 E+/0.5 F+/0.5 F+/0.5 |
              E+/0.5 E+/0.5 F+/0.5 G+/0.25 F+/0.25 E+/0.5 E+/0.5 D+/0.5 C+/0.5 |
              C+/0.5 C+/0.25 E+/0.25 E+/0.5 F+/0.25 E+/0.25 D+/0.5 D+/0.5 C+/0.5 C+/0.5 |
              A#/0.5 A#/0.5 A/0.5 F/0.5 G/2 |
              A/0.5 A/0.5 F+/0.5 F+/0.5 E+/0.5 E+/0.5 F+/0.5 F+/0.5 |
              E+/0.5 E+/0.5 F+/0.5 F+/0.5 E+/0.5 E+/0.5 D+/0.5 C+/0.5 |
              A/0.5 C+/0.25 E+/0.25 E+/0.5 F+/0.25 E+/0.25 D+/0.5 D+/0.5 C+/0.5 C+/0.5 |
              A#/0.5 C+/0.25 A#/0.25 A/0.25 G#/0.25 G/0.25 F/0.25 D A |
              A/0.25 C+/0.25 A/0.25 G/0.25 G/0.5 A/2.5 |
              A/0.25 C+/0.25 A/0.25 G/0.25 G/0.5 F/2.5`,
  },
  {
    id: 'awara-bgm',
    credits: { music: 'Yuvan Shankar Raja', film: 'Aawaara', year: 2010 }, // assumed the same film as "Aawaara Movie Love BGM" (for the YouTube title and description, src/video/description.js)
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
