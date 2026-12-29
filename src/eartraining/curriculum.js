import { parseNotes } from '../data/songs.js';
import { KEYS } from '../data/keymap.js';
import { buildFlow, ROUNDS } from './flow.js';
import { melodies } from './melody.js';
import { scaleTunes, noteName } from './scaleTune.js';
import { songTunes } from './songTune.js';
import { spanRhythm } from './rhythm.js';
import { KINDS, qaPatterns } from './questionAnswer.js';
import { answerStaff } from './staff.js';
import { relativeRounds } from './relative.js';

// The Ear Training tab: basic swara patterns (Sa = C). Each unit has seven fixed patterns
// that fall like Relax (exercise type 'flow', see flow.js), then practice lessons (3 to 6
// swaras) where the app plays melodious or random swaras and you play them back (type 'playback').
// The Identify lessons (type 'choice') are kept below but not in the list.
// Same lesson format as lessons/curriculum.js.

// C+ = upper Sa, an octave above Sa
// black keys: small ri ga da ni and Ma♯ (All Twelve Keys; the user, 2026-12-07)
const SWARA_OF = { C: 'Sa', 'C#': 'ri', D: 'Ri', 'D#': 'ga', E: 'Ga', F: 'Ma', 'F#': 'Ma♯', G: 'Pa', 'G#': 'da', A: 'Da', 'A#': 'ni', B: 'Ni', 'C+': 'Sa' };
const KEY_OF = { C: 'S', 'C#': 'E', D: 'D', 'D#': 'R', E: 'F', F: 'G', 'F#': 'Y', G: 'H', 'G#': 'U', A: 'J', 'A#': 'I', B: 'K', 'C+': 'L',
  'C#+': 'P', 'D+': ';', 'D#+': '[', 'E+': "'" }; // upper ri Ri ga Ga (Sa to Upper Ga, the user, 2026-12-14)
// a swara's name from a note name in any octave ('D+' is Ri, 'B-' Ni)
const swaraOf = x => SWARA_OF[x] ?? SWARA_OF[x.replace(/[+-]+$/, '')];
const pitchOf = n => n.semitone + 12 * n.oct;
// Notes are spaced like Identify Notes (ListenTiming.jsx): each lesson opens with a random
// Gap around 0.5 s, every gap varied, and the last note ringing around 1 s
const QUESTIONS = 10; // Identify (not in the list now)
const PLAYBACK_QUESTIONS = 10; // Play it back (the user, 2026-11-23; was 15 from 2026-11-19)

// `count` patterns of `n` notes from `pool`. Three or more notes are never all one swara
// (one or two may be: Sa Sa is a fair question). Never the same pattern twice running,
// except single notes, which stay truly random (with two swaras that rule would just alternate).
const allowsSame = n => n <= 2;
export const possiblePatterns = (pool, n) => pool.length ** n - (allowsSame(n) ? 0 : pool.length);
export function patternRounds(pool, n, count, random = Math.random) {
  const rounds = [];
  while (rounds.length < count) {
    const p = Array.from({ length: n }, () => pool[Math.floor(random() * pool.length)]);
    if ((!allowsSame(n) && new Set(p).size < 2) || (n > 1 && rounds.at(-1)?.join() === p.join())) continue;
    rounds.push(p);
  }
  return rounds;
}

// Swara letters for pattern text: 'SSRR' = Sa Sa Ri Ri; small s = upper Sa
const NOTE_OF = { S: 'C', R: 'D', G: 'E', M: 'F', P: 'G', D: 'A', N: 'B', s: 'C+' };
const fromLetters = text => [...text.replace(/\s/g, '')].map(c => NOTE_OF[c]);

const list = names => names.map(x => `**${x.endsWith('+') ? `upper ${swaraOf(x)}` : SWARA_OF[x]}**`).join(names.length > 2 ? ', ' : ' and ')
  .replace(/, (?=[^,]*$)/, ' and ');
const keyPicture = pool => ({
  keys: { mark: pool, labels: Object.fromEntries(pool.map(x => [x, `${swaraOf(x)} ${KEY_OF[x]}`])) },
  caption: pool.includes('C+') && pool.includes('C') ? 'Sa is C, the `S` key. Upper Sa is the high C, the `L` key.'
    : pool.includes('C+') ? 'Upper Sa is the high C, the `L` key.'
    : pool.includes('C') ? 'Sa is C, the `S` key.' : 'Pa is G, the `H` key (Sa is C).',
});

// A fixed pattern as falling notes, like Relax. The lesson starts at its own pattern and
// flows on through the rest of the unit (see eartraining/flow.js).
function patternLesson(id, num, pool, patterns) {
  return {
    id,
    title: `Pattern ${num}`,
    unscored: true, // no stars anywhere in Ear Training
    theory: [
      `The swaras of each pattern fall onto the keys: play each one as it reaches the piano. Pattern ${num} plays twice, then the next pattern starts by itself, on to the last one.`,
      keyPicture(pool),
      { sheet: buildFlow([patterns[num - 1]]).song, caption: `All notes in order · ${patterns[num - 1].names.length} swaras, played ${ROUNDS} times` },
      { list: [
        'Wrong keys just sound, nothing turns red.',
        '**Back**, **Again** and **Skip** move between patterns; a left `Shift` tap stops and starts.',
        'Pick a speed: 75% is the relaxed one.',
      ] },
      { tip: 'Hum the swara names softly as you play them.' },
    ],
    exercise: { type: 'flow', patterns, from: num - 1 },
  };
}

// Practice: hear n swaras (1 to 5) from the unit's swaras, then pick the matching picture,
// like the Identify Notes tab: up to four line graphs, each a different pattern, swara names
// beside each dot (labelsNearDots, the user 2026-11-17, to tie the names to the ups and downs) (fewer when there aren't four patterns: one note from Sa, Ri has just two).
// Notes are spaced by the player's Gap / Last note sliders (ListenTiming.jsx).
export function patternQuestions(pool, n, count, random = Math.random) {
  const size = Math.min(4, possiblePatterns(pool, n));
  return patternRounds(pool, n, count, random).map(names => {
    const answer = names.join(' ');
    const options = new Set([answer]);
    while (options.size < size) options.add(patternRounds(pool, n, 1, random)[0].join(' '));
    const shuffled = [...options].map(o => [random(), o]).sort((x, y) => x[0] - y[0]).map(([, o]) => o);
    return {
      prompt: n === 1 ? 'One swara. Which staff matches?' : `${WORD[n][0].toUpperCase() + WORD[n].slice(1)} swaras, one after the other. Which staff matches?`,
      play: parseNotes(answer),
      options: shuffled,
      slopes: Object.fromEntries(shuffled.map(o => [o, parseNotes(o).map(pitchOf)])),
      swaras: Object.fromEntries(shuffled.map(o => [o, o.split(' ').map(x => SWARA_OF[x])])),
      labelsNearDots: true,
      // each choice drawn as a small staff with the swara names under the notes, instead of a
      // graph (the user, 2026-11-26: to learn reading sheet music; staffs win over slopes)
      staffs: Object.fromEntries(shuffled.map(o => [o, answerStaff(parseNotes(o), o.split(' ').map(x => SWARA_OF[x]), { letters: false })])),
      answer,
      reveal: `**${names.map(x => SWARA_OF[x]).join(' → ')}**`,
    };
  });
}

const WORD = { 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten' };
const EXAMPLE = { 2: '(Sa Sa)', 3: '(Sa Sa Ri)', 4: '(Sa Sa Ri Sa)', 5: '(Sa Sa Ri Sa Ri)' };
function identifyLesson(id, pool, n) {
  const what = n === 1 ? '**one swara**' : `**${WORD[n]} swaras**`;
  const it = n === 1 ? 'the swara' : `the ${WORD[n]} swaras`;
  return {
    id,
    title: `Identify ${n} note${n > 1 ? 's' : ''}`,
    unscored: true, // no stars or mistakes anywhere in Ear Training (the user, 2026-11-17: just chilling and learning)
    theory: [
      `The app plays ${what} from ${list(pool)}${n > 1 ? ', one after the other' : ''}. You don't press the notes: pick the **staff** that matches.`,
      keyPicture(pool),
      { list: [
        'Each staff is a different pattern. Higher notes on the staff are higher swaras: Sa (middle C) sits on the short line below it, and the swara names are under the notes.',
        ...(n > 1 ? [`A swara can come more than once ${EXAMPLE[n]}: then the line stays flat.`] : []),
        'Click the staff. A wrong pick just turns red; the question stays until you get it.',
        `Press \`B\` to hear ${it} again.`,
      ] },
      { tip: n === 1
        ? 'Hum Sa softly in your head first, then hum the swara you hear: is it Sa, or higher?'
        : `Hum ${it} softly: did your voice stay, go up or go down at each move?` },
    ],
    exercise: {
      type: 'choice',
      noMistakes: true,
      make: () => patternQuestions(pool, n, QUESTIONS),
    },
  };
}

// Play it back (every unit, the user 2026-11-17): the app plays n swaras, you play
// keys until your last n notes are those swaras in order, then the names and staff
// show all at once (the user, 2026-11-23; one by one before that). No mistakes counted, so unscored;
// B = Hear again, N = Next (PlaybackExercise.jsx, eartraining/playback.js).
// Melodious = patterns that sound like small tunes (melody.js). Modes picked before starting were
// added on 2026-11-24 (Random, removed 2026-12-03; Fast, a beat of 0.3 to 0.4 s, added 2026-12-03 and
// removed 2026-12-08, the user), so there are none now.
// `variants` ({ white: black }, e.g. { D: 'C#' }): the tunes are made on the white keys of the
// pool, then in each tune every Ri may turn into ri, every Ga into ga and so on, each half the time
// (the user, 2026-12-07). The shapes stay the white-key ones (Sa to Pa is still a jump), and a tune
// never has both Ri and ri.
const VARIANT_ODDS = 0.5;
export function withVariants(names, variants, random = Math.random) {
  const swap = Object.fromEntries(Object.entries(variants).filter(() => random() < VARIANT_ODDS));
  return names.map(x => swap[x] ?? x);
}
// `scales`: each tune is in one random major or minor scale, not named (scaleTune.js); true runs
// Sa to upper Sa, a number is the top note in semitones from Sa (16 = upper Ga)
// `span`: how many beats each tune lasts (the user, 2026-12-14: a fixed stretch of time, 2, 4, 6 or
// 8 beats, filled with as many notes as its rhythm makes; before, a fixed number of notes, 3 to 10,
// with rhythm(n, group) fitted to them). The rhythm comes first (spanRhythm), then a tune of that many notes.
// `songs`: a Decoded Songs checkbox, on at first, asks stretches of the decoded songs instead
// (songTune.js; the user, 2026-12-28), from Sa up to the same top note as `scales`.
function playbackLesson(id, pool, span, variants = {}, scales = false, songs = false) {
  const black = Object.values(variants);
  const white = pool.filter(x => !black.includes(x));
  // the graph's rows: one more on top when the unit has upper Sa (the same for every question, so no hint)
  const range = [0, Math.max(11, ...parseNotes(pool.join(' ')).map(pitchOf))];
  const tune = beats => (scales ? scaleTunes(beats.length, 1, Math.random, scales === true ? 12 : scales, beats)
    : melodies(white, beats.length, 1, Math.random, beats))[0];
  return {
    id,
    title: `Play it back: ${span} beats`,
    unscored: true,
    theory: [
      `The app plays a short tune **${span} beats** long from ${list(pool)}: as many swaras as its rhythm fits in, so some tunes have more notes than others. Play them back on the keys, in the same order.`,
      keyPicture(pool),
      { list: [
        'Play as many keys as you like: wrong keys just sound, nothing counts as a mistake.',
        'When your last notes are the whole pattern, in order, the swara names and the notes on the staff show all at once. After a wrong key, just play it again from the first swara.',
        'Press `B` to hear them again, and `N` for the next one.',
      ] },
      ...(scales ? [`Each tune is in **one major or minor scale** (so it sounds like a real tune), on any of the twelve keys from Sa to ${list([pool.at(-1)]).replaceAll('*', '')}; which scale is left for you to hear.`] : []),
      ...(songs ? ['With **Decoded Songs** ticked, each tune is a short piece of one of your decoded songs instead, in its own rhythm. The song is named once you have played it back.'] : []),
      ...(black.length ? [`In each tune, ${Object.entries(variants).map(([w, b]) => `**${SWARA_OF[w]}** or **${SWARA_OF[b]}**`).join(', and ')} (never both): listen for which one it is.`] : []),
      { tip: 'Hum the swaras softly first, then find them on the keys.' },
    ],
    exercise: {
      type: 'playback',
      make: () => {
        const rounds = [];
        while (rounds.length < PLAYBACK_QUESTIONS) {
          const beats = spanRhythm(span);
          const made = tune(beats);
          const names = withVariants(made.names, variants);
          if (names.join() === rounds.at(-1)?.names.join()) continue;
          rounds.push({ names, beats, scale: made.scale, steps: made.steps });
        }
        return rounds.map(({ names, beats, scale, steps }) => ({
          prompt: `${names.length} swaras in ${span} beats. Play them back.`,
          play: parseNotes(names.join(' ')),
          rhythm: beats, // each note's start in beats (rhythm.js); with the Rhythm box unticked the notes are even
          swaras: names.map(swaraOf),
          // hidden-scale units: the scale and its notes (0..11 from C), shown and lit once it's played back (the user, 2026-12-21)
          ...(scale && { scale, steps }),
          range,
        }));
      },
      ...(songs && {
        makeSongs: () => songTunes(span, PLAYBACK_QUESTIONS, pitchOf(parseNotes(pool.at(-1))[0])).map(({ pitches, beats, song }) => {
          const names = pitches.map(noteName);
          return {
            prompt: `${names.length} swaras in ${span} beats. Play them back.`,
            play: parseNotes(names.join(' ')),
            rhythm: beats,
            swaras: names.map(swaraOf),
            song, // named once it's played back
            range,
          };
        }),
      }),
    },
  };
}

// Play it back: 6 notes Q and A (All White Keys, the user, 2026-12-03): one exercise in Play It Back
// where each question is a 3-swara question and a 3-swara answer, made in one of six ways, in turn
// (questionAnswer.js). Played back like any Play it back; when it's right, the kind shows too.
function qaLesson(id, pool) {
  return {
    id,
    title: 'Play it back: 6 notes Q and A',
    unscored: true,
    theory: [
      `The app plays **six swaras** from ${list(pool)}: a **question** of three, a held note, then an **answer** of three. Play all six back on the keys, in the same order.`,
      'The answer belongs to the question in one of these ways:',
      { list: KINDS.map(k => `**${k.title}**: ${k.about}`) },
      keyPicture(pool),
      { list: [
        'Wrong keys just sound, nothing counts as a mistake.',
        'When your last six notes are the whole pattern, the swara names show, the question and answer apart, with the kind it was.',
        'Press `B` to hear them again, and `N` for the next one.',
      ] },
      { tip: 'Find the question first. Then guess which kind the answer is: that tells you most of its swaras.' },
    ],
    exercise: {
      type: 'playback',
      make: () => qaPatterns(pool, PLAYBACK_QUESTIONS).map(m => ({
        prompt: 'A question of three swaras, then its answer. Play all six back.',
        play: parseNotes(m.names.join(' ')),
        rhythm: m.rhythm,
        swaras: m.names.map(x => SWARA_OF[x]),
        split: 3, // a gap between the question and the answer in the names
        kind: KINDS.find(k => k.id === m.kind).title,
        range: pool.includes('C+') ? [0, 12] : [0, 11],
      })),
    },
  };
}

// Relative pitch (every unit; the user, 2026-12-24, after the Lessons tab's Ear training, where the root
// is always C): a new root from the unit's keys each question, shown, then one more of its keys to find
// by pressing it. Finding it moves on by itself (RelativeExercise.jsx, relative.js).
const RELATIVE_QUESTIONS = 20;
// upper swaras say so, so Sa → upper Sa can be told apart
const keyNote = x => ({ ...parseNotes(x)[0], swara: `${x.endsWith('+') ? 'upper ' : ''}${swaraOf(x)}` });
function relativeLesson(id, pool) {
  return {
    id,
    title: 'Find the second key',
    unscored: true,
    theory: [
      `The app plays a **root**, then **one more key**, both from ${list(pool)}. The root's name shows and its key is lit; find the second key by pressing it.`,
      keyPicture(pool),
      { list: [
        'Every question has a **new root**, so listen to how far the second note is from it, up or down.',
        'Wrong keys just sound, nothing counts as a mistake. The right key takes you to the next question.',
        'Press `B` to hear both notes again.',
      ] },
      { tip: 'Hum the root, then slide your voice to the second note: is it higher or lower, a small step or a big jump?' },
    ],
    exercise: {
      type: 'relative',
      make: () => relativeRounds(pool, RELATIVE_QUESTIONS).map(({ root, target }) => ({
        prompt: 'The root, then one more key. Which key is it?',
        root: keyNote(root),
        target: keyNote(target),
      })),
    },
  };
}

// Guess the Tune (every unit, under Play It Back; the user, 2026-12-02; out of the list since 2026-12-03): a melodious tune of n swaras
// shows at once, its names and its graph, without a sound. Hear it in your head, then N for the
// next one. Nothing is scored. B plays it, to check what you heard inside (GuessExercise.jsx).
const GUESS_QUESTIONS = 10;
export const GUESS_SIZES = [3, 4, 6];
function guessLesson(id, pool, n) {
  return {
    id,
    title: `Guess the tune: ${n} notes`,
    unscored: true,
    theory: [
      `A small tune of **${WORD[n]} swaras** from ${list(pool)} shows as its swara names and a graph, without a sound. Read it and hear it in your head.`,
      keyPicture(pool),
      { list: [
        'Nothing is scored: there is nothing to play and nothing to get right.',
        'Press `N` for the next tune.',
        'Press `B` to hear it, if you want to check the tune you heard inside.',
      ] },
      { tip: 'Hum Sa softly first, then hum the tune through, swara by swara, following the graph.' },
    ],
    exercise: {
      type: 'guess',
      make: () => melodies(pool, n, GUESS_QUESTIONS).map(m => ({
        play: parseNotes(m.names.join(' ')),
        rhythm: rhythm(n, m.group),
        swaras: m.names.map(x => SWARA_OF[x]),
      })),
    },
  };
}

// Identify Root (the user, 2026-11-23, for the week of 2026-11-30): the tanpura plays on a random
// Sa, find it on the keys (RootExercise.jsx). More keys can be Sa each day; each lesson opens on
// its day.
const ROOT_QUESTIONS = 10;
const pretty = name => name.replace('#', '♯');
function rootLesson(n, title, pool, opensOn) {
  return {
    id: `et-root-${n}`,
    title,
    unscored: true,
    opensOn,
    section: 0,
    sectionTitle: 'Find Sa',
    inSection: n - 1,
    theory: [
      'The **tanpura** plays Pa, Sa, Sa and low Sa, over and over. Each question has a **new Sa**. Find it on the keys.',
      {
        keys: { mark: pool, labels: Object.fromEntries(KEYS.filter(k => pool.includes(k.note)).map(k => [k.note, `${pretty(k.note)} ${k.key}`])) },
        caption: 'Sa can be any of the marked keys.',
      },
      { list: [
        'Wrong keys just sound, nothing counts as a mistake. Sa is right in any octave.',
        'When you find it, its key name shows and the tanpura carries on, so you can hum along.',
        'Press `B` to stop or start the tanpura, and `N` for the next Sa.',
      ] },
      { tip: 'Hum Sa before you touch a key. If the note you found feels like it wants to move on, it may be Pa: Sa is the one that feels like home.' },
    ],
    exercise: {
      type: 'root',
      make: () => patternRounds(pool, 1, ROOT_QUESTIONS).map(([name]) => ({
        prompt: 'The tanpura is playing. Where is Sa?',
        sa: parseNotes(name)[0].semitone,
        name: pretty(name),
      })),
    },
  };
}
const WHITE_KEYS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
// Not in the tab since 2026-12-08 (the user); kept, and tested, so it can come back
export const ROOT_UNIT = {
  title: 'Identify Root',
  pool: KEYS.map(k => k.note),
  allOpen: true,
  lessons: [
    rootLesson(1, 'C or G', ['C', 'G'], '2026-11-30'),
    rootLesson(2, 'C, F or G', ['C', 'F', 'G'], '2026-12-01'),
    rootLesson(3, 'C, D, F, G or A', ['C', 'D', 'F', 'G', 'A'], '2026-12-02'),
    rootLesson(4, 'Any white key', WHITE_KEYS, '2026-12-03'),
    rootLesson(5, 'Any key', KEYS.map(k => k.note), '2026-12-04'),
  ],
};

// All open. Patterns go up in blocks of four, two and one, then down the same way, then up and down together
// `sizes`: how many beats each Play it back lesson lasts, 2, 4, 6 and 8 everywhere (the user, 2026-12-14).
// Before, how many notes each Play it back lesson played (4, 5 and 6 in every unit; 1 and 2 notes
// removed by the user, 2026-11-24; 3 removed 2026-11-30, it felt easy; 5 removed and put back the same day)
// `opensOn` ('YYYY-MM-DD'): the whole unit stays locked until that day (Course.jsx)
// `qa`: add Play it back: 6 notes Q and A at the end of Play It Back
// `variants`: black keys that stand in for white ones in Play it back (see withVariants)
// `scales`: Play it back tunes in one random major or minor scale, not named (scaleTune.js)
// `songs`: Play it back has a Decoded Songs checkbox (songTune.js)
const unit = (title, key, pool, letters, sizes = [2, 4, 6, 8], opensOn, qa = false, variants, scales = false, songs = false) => {
  const relative = !letters.length; // not in the old basic-pattern units, which are out of the list
  const patterns = letters.map((text, i) => ({ title: `Pattern ${i + 1}`, names: fromLetters(text) }));
  // sections: subheadings in the lesson list, numbered 3.1, 3.2, 3.3 (the user, 2026-11-17)
  const sections = [
    ['Patterns', patterns.map((p, i) => patternLesson(`et-${key}-p${i + 1}`, i + 1, pool, patterns))],
    // Identify Notes section removed 2026-11-19 (the user: Play it back covers it). To bring it back:
    // ['Identify Notes', [1, 2, 3, 4].map(n => identifyLesson(`et-${key}-id${n}`, pool, n))],
    ['Play It Back', [...sizes.map(b => playbackLesson(`et-${key}-b${b}`, pool, b, variants, scales, songs)), ...(qa ? [qaLesson(`et-${key}-pb6qa`, pool)] : [])]],
    ...(relative ? [['Relative Pitch', [relativeLesson(`et-${key}-rel`, pool)]]] : []),
    // Guess the Tune section removed 2026-12-03 (the user). To bring it back:
    // ['Guess the Tune', GUESS_SIZES.map(n => guessLesson(`et-${key}-gt${n}`, pool, n))],
  ].filter(([, lessons]) => lessons.length);
  return {
    title,
    pool,
    allOpen: true,
    lessons: sections.flatMap(([sectionTitle, lessons], section) =>
      lessons.map((l, k) => ({ ...l, section, sectionTitle, inSection: k, ...(opensOn && { opensOn }) }))),
  };
};

// The basic-pattern units, Sa, Ri up to Pa, Da, Ni, Sa, were taken out of the list (the user,
// 2026-12-14: not needed any more). To bring them back, put ...BASIC_UNITS first in EAR_UNITS.
export const BASIC_UNITS = [
  unit('Sa, Ri', 'sr', ['C', 'D'], [
    'SSSS RRRR',
    'SSRR SSRR',
    'SRSR SRSR',
    'RRRR SSSS',
    'RRSS RRSS',
    'RSRS RSRS',
    'SRRS SRRS',
  ]),
  unit('Sa, Ri, Ga', 'srg', ['C', 'D', 'E'], [
    'SSSS RRRR GGGG',
    'SSRRGG',
    'SRG SRG',
    'GGGG RRRR SSSS',
    'GGRRSS',
    'GRS GRS',
    'SRG RGS',
  ]),
  unit('Sa, Ri, Ga, Ma', 'srgm', ['C', 'D', 'E', 'F'], [
    'SSSS RRRR GGGG MMMM',
    'SSRRGGMM',
    'SRGM SRGM',
    'MMMM GGGG RRRR SSSS',
    'MMGGRRSS',
    'MGRS MGRS',
    'SRGM MGRS',
  ]),
  // Sa, Ri, Ga, Ma, Pa removed for now (the user, 2026-11-23). To bring it back, uncomment:
  // unit('Sa, Ri, Ga, Ma, Pa', 'srgmp', ['C', 'D', 'E', 'F', 'G'], [
  //   'SSSS RRRR GGGG MMMM PPPP',
  //   'SSRRGGMMPP',
  //   'SRGMP SRGMP',
  //   'PPPP MMMM GGGG RRRR SSSS',
  //   'PPMMGGRRSS',
  //   'PMGRS PMGRS',
  //   'SRGMP PMGRS',
  // ]),
  // Week of 2026-11-23 (the user): Pa Da on Monday, Pa Da Ni on Tuesday, then Pa Da Ni Sa to the week's end
  unit('Pa, Da', 'pd', ['G', 'A'], [
    'PPPP DDDD',
    'PPDD PPDD',
    'PDPD PDPD',
    'DDDD PPPP',
    'DDPP DDPP',
    'DPDP DPDP',
    'PDDP PDDP',
  ]),
  unit('Pa, Da, Ni', 'pdn', ['G', 'A', 'B'], [
    'PPPP DDDD NNNN',
    'PPDDNN',
    'PDN PDN',
    'NNNN DDDD PPPP',
    'NNDDPP',
    'NDP NDP',
    'PDN DNP',
  ]), // was to open 2026-11-24; unlocked a day early (the user, comfortable with Pa Da)
  unit('Pa, Da, Ni, Sa', 'pdns', ['G', 'A', 'B', 'C+'], [
    'PPPP DDDD NNNN ssss',
    'PPDDNNss',
    'PDNs PDNs',
    'ssss NNNN DDDD PPPP',
    'ssNNDDPP',
    'sNDP sNDP',
    'PDNs sNDP',
  ]), // unlocked a day early (the user, 2026-11-24; was to open 2026-11-25)
];

export const EAR_UNITS = [
  // Four close notes each, Play It Back only (the user, 2026-12-14): the ear is free for the rhythm.
  // Plain melodious tunes over the four (melody.js), no hidden scale. The first four, the middle
  // four and the end four come first, then the wider units (the user's order, 2026-12-14).
  unit('Sa, ri, Ri, ga', 'srrg', ['C', 'C#', 'D', 'D#'], []),
  unit('Ga, Ma, Ma♯, Pa', 'gmmp', ['E', 'F', 'F#', 'G'], []),
  unit('Da, ni, Ni, Sa', 'dnns', ['A', 'A#', 'B', 'C+'], []),
  // Play It Back only, no patterns (the user, 2026-11-25); 8 notes added 2026-11-27 (the user,
  // comfortable with melodious 6; 7 skipped on purpose); 3 removed 2026-11-30
  // Play it back: 6 notes Q and A was added and removed on 2026-12-03 (the user). To bring it back
  // as the last Play It Back lesson, pass `undefined, true` after [4, 5, 6, 8].
  unit('All White Keys', 'white', ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C+'], []),
  // All Twelve Keys, Play It Back only (the user, 2026-12-08): each tune is in one random major or
  // minor scale, its notes from Sa to upper Sa (scaleTune.js).
  // It replaced 'White Keys, C♯, G♯' (2026-12-07: white-key tunes where Ri may be ri and Da may
  // be da). To bring that back:
  // unit('White Keys, C♯, G♯', 'csgs', ['C', 'C#', 'D', 'E', 'F', 'G', 'G#', 'A', 'B', 'C+'], [], [4, 5, 6, 8],
  //   undefined, false, { D: 'C#', A: 'G#' }),
  // 10 notes added 2026-12-11 and removed 2026-12-14, here and in Sa to Upper Ga (the user)
  unit('All Twelve Keys', 'all12', ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C+'], [], undefined,
    undefined, false, undefined, true),
  // Sa to Upper Ga (named Up to Upper Ga the same day; the user, 2026-12-14, after a week of All Twelve Keys): the same hidden-scale
  // tunes, with upper ri, Ri, ga and Ga added on top, Sa to upper Ga (C4 to E5).
  unit('Sa to Upper Ga', 'upga', ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B', 'C+', 'C#+', 'D+', 'D#+', 'E+'], [], undefined,
    undefined, false, undefined, 16, true),
  // Major C Chord (melodious tunes over only Sa, Ga and Pa) was added and removed on 2026-12-17
  // (the user). To bring it back:
  // unit('Major C Chord', 'cmaj', ['C', 'E', 'G'], []),
  // Identify Root removed 2026-12-08 (the user). To bring it back:
  // ROOT_UNIT,
];

export const EAR_LESSONS = EAR_UNITS.flatMap((u, i) =>
  u.lessons.map(lesson => ({ ...lesson, num: `${i + 1}.${lesson.section + 1}.${lesson.inSection + 1}`, sectionNum: `${i + 1}.${lesson.section + 1}`, unit: i }))
);
