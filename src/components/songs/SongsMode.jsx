import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { engine } from '../../audio/engine.js';
import { loadTanpura, saveTanpura, startTanpura } from '../../songs/tanpura.js';
import TanpuraControl from './TanpuraControl.jsx';
import AmbientControl from './AmbientControl.jsx';
import { loadAmbient, saveAmbient, startAmbient } from '../../songs/ambient.js';
import { SongList, CarnaticInfo, CARNATIC_SPEEDS, speedLabel } from './CarnaticParts.jsx';
import { SONG_LIBRARY } from '../../songs/library.js';
// songs written out in library.js, whose notes the sheet's ✏️ Edit can change
// The sheet's editing tools: [tool, button, what it does]
const SHEET_TOOLS = [
  ['notes', '♪ Edit notes', 'A + and − at every note: a semitone up or down'],
  ['length', '⏱ Edit duration', 'A + and − at every note: longer or shorter'],
  ['cut', '✂ Delete part', 'Pick the first and last note or rest of a part to delete'],
];
const LIBRARY_PATTERNS = new Set(SONG_LIBRARY.filter(s => s.pattern && !s.pattern.includes('${')).map(s => s.id));
import { SCALES } from '../../scales/curriculum.js';
import { loadMySongs, saveMySongs } from '../../songs/mySongs.js';
import ConfirmDialog from '../ConfirmDialog.jsx';
import { RAGAS, DEFAULT_RAGA, CARNATIC_LEVELS, GEETHAM_LEVEL, carnaticSongs, shownSongs, geethamSongs, loadCarnaticPick, saveCarnaticPick } from '../../songs/carnatic.js';
import { loadBest, saveBest, isPassed } from '../../songs/best.js';
import ImportAudio from './ImportAudio.jsx';
import FindPanel from './FindPanel.jsx';
import ListenSheet from './ListenSheet.jsx';
import { barStarts, barJump, rowBars } from '../../songs/sheet.js';
import { shiftSong, shiftedScale, nextShift, shiftToWhite } from '../../songs/shift.js';
import { appTitle } from '../../video/description.js';
import SongGraph from './SongGraph.jsx';
import { findNotes } from '../../songs/find.js';
import RagaNav from './RagaNav.jsx';
import VideoMaker from './VideoMaker.jsx';
import FallingNotes, { FallSpace, FALL_HEIGHT, PX_PER_SECOND, codeFor } from './FallingNotes.jsx';
import { createPlay, press, advance, score, pitchKey } from '../../songs/player.js';
import { starsForAccuracy } from '../../lessons/rhythm.js';
import { frequency } from '../../audio/pitch.js';


const COUNT_IN = 4;
const SPEEDS = [0.5, 0.75, 1];
// kind = which tab this is: 'western', 'decoded' or 'carnatic'
const LEVELS = { western: ['Easy', 'Medium', 'Hard', 'Chords', 'My songs'], decoded: ['Decoded songs'], carnatic: [...CARNATIC_LEVELS, GEETHAM_LEVEL] };
const RAGA_KEY = 'desk-piano-raga';
const MODES = {
  listen: { label: 'Listen', hint: 'The app plays the song for you while the notes fall, so you know how it goes' },
  play: { label: 'Play along', hint: 'The song keeps going like the real thing' },
  // Decoded songs only (the user, 2026-11-19): decode it yourself, see songs/find.js
  find: { label: 'Find one by one', hint: 'Hear the next 1 to 4 notes (C V N M) and find them on the keys yourself; B steps the cursor back a note. A long graph draws the tune as you play it from the start, and your place is saved', decodedOnly: true },
};
const LISTEN_AHEAD = 1.5; // seconds of Listen notes queued ahead in the audio engine
const MESSAGES = ['Keep practising, it gets easier!', 'Nice start!', 'Great playing!', 'Perfect! 🎉'];



// Songs whose title or credits (film, music, artist, year, and its other-language names) hold every word typed, case and accents ignored
const fold = t => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function searchSongs(songs, query) {
  const words = fold(query).split(/\s+/).filter(Boolean);
  if (!words.length) return songs;
  return songs.filter(s => {
    const text = fold([s.title, ...Object.values(s.credits ?? {}), ...Object.values(s.credits?.tamil ?? s.credits?.telugu ?? {})].join(' '));
    return words.every(w => text.includes(w));
  });
}

export default function SongsMode({ piano, kind, modeSwitch }) {
  const [songId, setSongId] = useState(null);
  const [modeChoice, setMode] = useState(kind === 'decoded' ? 'listen' : 'play'); // Decoded songs open on Listen (the user, 2026-11-26)
  const [speed, setSpeed] = useState(1); // Practice starts at 1st speed
  const [sheetEdit, setSheetEdit] = useState(null); // { id, tool }: the song whose sheet is being edited, with 'notes', 'length' or 'cut'
  const [sheetError, setSheetError] = useState(null);
  const [sheetUndo, setSheetUndo] = useState([]); // edits made, newest last: { id, event, delta }, a length { id, event, length } or a cut { id, before, after }
  const [sheetCut, setSheetCut] = useState(null); // Delete part: { id, from, to } while picking notes (to null until the second click)
  const [confirmCut, setConfirmCut] = useState(false);
  const [saShift, setSaShift] = useState(0); // Decoded songs: Sa moved up this many semitones (songs/shift.js); not saved
  const [metronome, setMetronome] = useState(kind === 'western'); // off by default in Carnatic Practice and Decoded songs
  const [drone, setDrone] = useState(loadTanpura); // tanpura under Carnatic exercises
  const [ambient, setAmbient] = useState(loadAmbient); // soft chords in the raga, shared with Relax
  const [best, setBest] = useState(loadBest);
  const [mySongs, setMySongs] = useState(loadMySongs);
  const [deleted, setDeleted] = useState([]); // decoded songs deleted this session, until library.js reloads
  const [deleteError, setDeleteError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [raga, setRaga] = useState(() => {
    try { return RAGAS[localStorage.getItem(RAGA_KEY)] ? localStorage.getItem(RAGA_KEY) : DEFAULT_RAGA; } catch { return DEFAULT_RAGA; }
  });
  const carnatic = useMemo(() => [...shownSongs(carnaticSongs(raga), raga), ...geethamSongs(raga)], [raga]);
  const [phase, setPhase] = useState('pick'); // pick | playing | result
  const [result, setResult] = useState(null);
  const [, setFrame] = useState(0);
  const run = useRef(null); // { play, song, base, spb, last }
  const frame = useRef(0);
  const lit = useRef('');
  const pianoRef = useRef(piano);
  pianoRef.current = piano;
  const [query, setQuery] = useState(''); // Decoded songs' search box (the user, 2026-12-20)
  const allSongs = kind === 'carnatic' ? carnatic
    : kind === 'decoded' ? SONG_LIBRARY.filter(s => s.decoded && !deleted.includes(s.id)).reverse() // their own tab, newest first (library.js adds them at the end; the user, 2026-12-09)
      : [...SONG_LIBRARY.filter(s => !s.decoded), ...mySongs];
  // until you pick one, Carnatic opens on the varisai last picked in Relax (if it isn't locked)
  const lastPick = kind === 'carnatic' && songId === null ? carnatic.findIndex(s => s.id.split('@')[0] === loadCarnaticPick()) : -1;
  const lastPickOpen = lastPick === 0 || (lastPick > 0 && (isPassed(best, carnatic[lastPick - 1].id) || isPassed(best, carnatic[lastPick].id)));
  const baseSong = allSongs.find(s => s.id === songId) ?? (lastPickOpen ? carnatic[lastPick] : allSongs[0]);
  // Decoded songs can move to another Sa (the user, 2026-11-27): the moved copy, with the layout that
  // fits it, stands in for the song everywhere below (falling notes, Listen, Find, the sheet)
  const song = useMemo(() => (kind === 'decoded' && shiftSong(baseSong, saShift)) || baseSong, [baseSong, saShift, kind]);
  // (not when it fell back to the first one because the Relax pick is locked here, so Relax keeps its place)
  useEffect(() => { if (song.carnatic && (songId !== null || lastPickOpen)) saveCarnaticPick(song.id); }, [song.id]);
  const speeds = song.carnatic ? CARNATIC_SPEEDS : SPEEDS;
  // Carnatic exercises are always played along at tempo
  const mode = kind === 'carnatic' ? 'play' : MODES[modeChoice].decodedOnly && kind !== 'decoded' ? 'play' : modeChoice;
  // an exercise that needs notes off the home row slides the keys two places while it's picked
  const layout = song.layout ?? 0;
  useEffect(() => { piano.setLayout(layout); }, [layout]);
  useEffect(() => () => pianoRef.current.setLayout(null), []);

  // Carnatic exercises open in order, like a teacher: pass one (★★, or finish it in Relax) to open the next
  const passed = id => isPassed(best, id);
  // (an exercise already passed stays open, e.g. after new ones were slotted in before it)
  const isLocked = s => {
    const i = carnatic.findIndex(c => c.id === s.id);
    return i > 0 && !passed(carnatic[i - 1].id) && !passed(s.id);
  };

  const nextSong = allSongs[allSongs.indexOf(song) + 1];

  function pickSong(s) {
    setSongId(s.id);
    setSaShift(0); // each song opens in its own scale
    setPhase('pick');
    if (!(s.carnatic ? CARNATIC_SPEEDS : SPEEDS).includes(speed)) setSpeed(1);
  }
  function pickRaga(next) {
    setRaga(next);
    try { localStorage.setItem(RAGA_KEY, next); } catch { /* storage unavailable */ }
    if (song.carnatic) setSongId(song.id.replace(/@.*/, `@${next}`));
  }

  function updateMySongs(next) {
    setMySongs(next);
    saveMySongs(next);
  }
  function addMySong(s) {
    updateMySongs([...mySongs, s]);
    setSongId(s.id);
    setPhase('pick');
  }
  function deleteMySong() {
    updateMySongs(mySongs.filter(s => s.id !== song.id));
    setSongId(SONG_LIBRARY[0].id);
  }
  // Deletes the song for good: the dev server cuts it out of library.js (no restore)
  async function deleteDecodedSong() {
    const next = allSongs[allSongs.indexOf(song) + 1] ?? allSongs[allSongs.indexOf(song) - 1];
    setConfirmDelete(false);
    try {
      const res = await fetch('/__songs/delete', { method: 'POST', body: JSON.stringify({ id: song.id }) });
      if (!res.ok) throw new Error(await res.text());
    } catch (e) {
      setDeleteError(`Couldn't delete “${song.title}”: ${e.message}`);
      return;
    }
    setDeleteError(null);
    setDeleted(d => [...d, song.id]);
    setSongId(next.id);
    setPhase('pick');
  }

  // demo: keys the app is playing itself (Listen & play), shown held down
  function light(targets, wrong = null, demo = []) {
    const id = targets.join() + '|' + wrong + '|' + demo.join();
    if (lit.current === id) return;
    lit.current = id;
    pianoRef.current.setHighlight(targets.length || wrong || demo.length ? { targets, wrong, demo } : null);
  }

  function stop() {
    cancelAnimationFrame(frame.current);
    engine.cancelScheduled();
    engine.droneStop();
    engine.ambientStop();
    light([]);
    run.current = null;
    pianoRef.current.setStatus(null);
  }
  useEffect(() => stop, []);

  useEffect(() => piano.subscribe(e => {
    const r = run.current;
    if (!r || r.play.mode === 'listen') return;
    if (!press(r.play, e.semitone, e.octave)) light(targetsOf(r), e.code);
  }), [piano.subscribe]);

  function targetsOf(r) {
    const { play } = r;
    // a key lights up the moment its falling note reaches it
    if (play.mode === 'listen') {
      return play.notes.filter(n => n.beat <= play.beat && play.beat < n.beat + n.beats)
        .map(n => codeFor(n.semitone, n.octave - r.base - n.up, r.song.layout ?? 0)).filter(Boolean);
    }
    const near = play.notes.filter(n => !n.hit && !n.missed && n.beat <= play.beat);
    return near.map(n => codeFor(n.semitone, n.octave - r.base - n.up, r.song.layout ?? 0)).filter(Boolean);
  }

  // m: start in another mode (the "Now your turn" buttons after listening)
  // scroll: bring the falling notes into view. The song panel's big Start (under Mode and Speed) and
  // the Start buttons below the piano (the sheet's Start and the buttons after a song) do; Start in
  // the voice panel, the left Shift tap and a click on the sheet leave the page where it is (the
  // user, 2026-12-07; since 2026-12-04 only a click on the sheet stayed put)
  function begin(m = mode, { scroll = false } = {}) {
    if (typeof m !== 'string') m = mode; // called straight from a click
    if (m !== mode) setMode(m);
    stop();
    if (m === 'find') { // no falling notes: FindPanel runs it
      setResult(null);
      setPhase('finding');
      piano.setStatus(`${song.title.slice(0, 14).toUpperCase()}`);
      return;
    }
    const spb = 60 / (song.bpm * speed);
    const base = piano.octave;
    const play = createPlay(song, { mode: m, baseOctave: base, secondsPerBeat: spb });
    // start with the first notes at the top of the fall area
    const leadBeats = Math.max(COUNT_IN, FALL_HEIGHT / PX_PER_SECOND / spb);
    play.beat = -leadBeats;
    const now = engine.now();
    if (song.carnatic && drone) startTanpura(base, song.sa, piano.transpose);
    if (song.carnatic && ambient) startAmbient(raga, base, song.sa, piano.transpose);
    // Listen: the app plays every note itself, in the voice and transpose you have picked.
    // Notes are queued just in time from tick(), LISTEN_AHEAD seconds ahead: queuing a whole
    // long song at once overloaded the audio and it went silent (the user, 2026-11-26).
    const listenQueue = m === 'listen' ? { t0: now + leadBeats * spb, notes: [...play.notes].sort((a, b) => a.beat - b.beat), next: 0 } : null;
    if (m === 'play' && metronome) {
      const t0 = now + leadBeats * spb;
      for (let b = -COUNT_IN; b < Math.ceil(song.totalBeats); b++) engine.click(t0 + b * spb, b % 4 === 0);
    }
    const started = performance.now();
    run.current = { play, song, base, spb, started, startBeat: play.beat, last: started, listenQueue };
    queueListen(run.current);
    setResult(null);
    setPhase('playing');
    piano.setStatus(`${song.title.slice(0, 14).toUpperCase()}`);
    if (scroll) requestAnimationFrame(() => piano.fallSlot?.scrollIntoView({ block: 'start', behavior: 'smooth' }));

    const tick = () => {
      const r = run.current;
      if (!r) return;
      if (r.paused) { frame.current = requestAnimationFrame(tick); return; } // Listen paused: hold still
      // page clock, so the notes still move if the browser keeps audio asleep.
      // follows the clock exactly (stays with the metronome)
      const t = performance.now();
      const held = new Set(pianoRef.current.getHeld().map(h => pitchKey(h.semitone, h.octave)));
      const dBeats = r.startBeat + (t - r.started) / 1000 / r.spb - r.play.beat;
      r.last = t;
      queueListen(r);
      if (r.play.mode === 'listen') {
        // just show each note as played while it sounds
        const b = r.play.beat + dBeats;
        for (const n of r.play.notes) { n.hit = b >= n.beat; n.holding = n.hit && b < n.beat + n.beats; }
        r.play.beat = b;
        if (b >= r.play.totalBeats) r.play.done = true;
      } else {
        advance(r.play, dBeats, held);
      }
      light(targetsOf(r));
      setFrame(f => f + 1);
      if (r.play.done) return finish(r);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  // Listen: jump to a beat (a note clicked on the sheet) and carry on playing from there
  function seekListen(beat) {
    const r = run.current;
    if (!r?.listenQueue) return;
    r.paused = false;
    engine.cancelScheduled();
    const q = r.listenQueue;
    const lead = 0.08; // seconds, so the first note isn't clipped
    q.t0 = engine.now() + lead - beat * r.spb;
    q.next = q.notes.findIndex(n => n.beat >= beat - 1e-6);
    if (q.next === -1) q.next = q.notes.length;
    r.started = performance.now() + lead * 1000;
    r.startBeat = beat;
    r.play.beat = beat;
    r.play.done = false;
    queueListen(r);
  }

  // A click on the sheet before (or after) playing starts Listen from that note, in one click
  // (the user, 2026-12-04: no need to press Start first and then click the sheet again)
  function listenFrom(beat) {
    begin('listen');
    seekListen(beat);
  }

  // Listen, like a tape recorder (the user, 2026-11-26): pause / play, and a bar back or forward.
  // Paused, the jumps just move the place; Play carries on from there.
  function pauseListen() {
    const r = run.current;
    if (!r?.listenQueue || r.paused) return;
    r.paused = true;
    engine.cancelScheduled();
    for (const n of r.play.notes) n.holding = false;
    light([]);
    setFrame(f => f + 1);
  }
  function jumpListen(dir) {
    const r = run.current;
    if (!r?.listenQueue) return;
    const to = barJump(barStarts(r.song), Math.max(0, r.play.beat), dir);
    if (!r.paused) return seekListen(to);
    r.play.beat = to;
    for (const n of r.play.notes) { n.hit = to > n.beat; n.holding = false; }
    setFrame(f => f + 1);
  }

  // Listen: hand the audio engine the notes that start within the next LISTEN_AHEAD seconds
  function queueListen(r) {
    const q = r.listenQueue;
    if (!q) return;
    const until = engine.now() + LISTEN_AHEAD;
    while (q.next < q.notes.length && q.t0 + q.notes[q.next].beat * r.spb < until) {
      const n = q.notes[q.next++];
      engine.playNote(frequency(n.octave, n.semitone, piano.transpose), piano.instrumentId, q.t0 + n.beat * r.spb, n.beats * r.spb * 0.95);
    }
  }

  function finish(r) {
    if (r.play.mode === 'listen') {
      // back to the sheet with ▶ Start and its edit tools, as Stop does (the user, 2026-12-22);
      // the 'listened' screen (Play along / Listen again) below is no longer reached
      stop();
      setResult(null);
      setPhase('pick');
      return;
    }
    const s = score(r.play);
    const stars = starsForAccuracy(s.accuracy);
    const id = `${r.song.id}:${r.play.mode}`;
    const nextBest = { ...best, [id]: Math.max(stars, best[id] ?? 0) };
    setBest(nextBest);
    saveBest(nextBest);
    stop();
    setResult({ ...s, stars });
    setPhase('result');
  }

  // The tanpura can be switched on or off at any time, even mid-exercise
  function toggleDrone(on) {
    setDrone(on);
    saveTanpura(on);
    const r = run.current;
    if (!r) return;
    if (on) startTanpura(r.base, r.song.sa, piano.transpose);
    else engine.droneStop();
  }

  function toggleAmbient(on) {
    setAmbient(on);
    saveAmbient(on);
    const r = run.current;
    if (!r) return;
    if (on) startAmbient(raga, r.base, r.song.sa, piano.transpose);
    else engine.ambientStop();
  }

  function quit() {
    stop();
    setPhase('pick');
  }

  const r = run.current;
  const fall = phase === 'playing' && r
    ? <FallingNotes slot={piano.fallSlot} play={r.play} base={r.base} spb={r.spb} shift={r.song.layout ?? 0} />
    : <FallSpace slot={piano.fallSlot} />;

  const running = phase === 'playing' || phase === 'finding';
  const startStop = running
    ? <button className="big" onClick={quit}>■ Stop</button>
    : <button className="primary big" onClick={() => begin(mode, { scroll: true })}>▶ Start</button>;
  const startStopNow = useRef();
  startStopNow.current = running ? quit : begin;
  useEffect(() => piano.onStartStop(() => startStopNow.current()), []);
  // the same button again in the voice panel, so it is to hand at the top
  const spare = piano.playSlot && createPortal(
    <button className="voice-btn" onClick={running ? quit : begin}>{running ? 'Stop' : 'Start'}</button>,
    piano.playSlot
  );

  const progress = r ? Math.max(0, Math.min(1, r.play.beat / r.play.totalBeats)) : 0;
  const chordNow = r && song.chords
    ? song.events.findLast(e => e.beat <= Math.max(r.play.beat, 0) + 0.01)?.label
    : null;
  const live = r && score(r.play);
  const graphNotes = useMemo(() => findNotes(song), [song]);
  const scaleNow = song.scale && saShift ? shiftedScale(song.scale, saShift) : song.scale;

  // Before a song starts, the space below the piano shows its sheet music, where Listen shows it
  // while playing and after it ends, so the sheet is always in the same place (the user, 2026-12-03).
  // ✏️ Edit: a + and − at every note moves it a semitone, saved into its pattern in library.js
  // by the dev server (/__songs/note); library.js then reloads with the new note (the user, 2026-12-03)
  const editable = Boolean(LIBRARY_PATTERNS.has(baseSong.id));
  const tool = sheetEdit?.id === baseSong.id && editable && mode !== 'find' ? sheetEdit.tool : null;
  const editing = Boolean(tool);
  async function sendStep(id, event, delta) {
    setSheetError(null);
    try {
      const res = await fetch('/__songs/note', { method: 'POST', body: JSON.stringify({ id, event, delta }) });
      if (!res.ok) { setSheetError(await res.text()); return false; }
      return true;
    } catch (e) {
      setSheetError(String(e.message ?? e));
      return false;
    }
  }
  async function stepNote(event, delta) {
    const id = baseSong.id;
    if (await sendStep(id, event, delta)) setSheetUndo(u => [...u, { id, event, delta }]);
  }
  // ↶ Undo: takes back this song's last edit (the user, 2026-12-03), one press per step
  const undoable = sheetUndo.filter(u => u.id === baseSong.id);
  async function undoStep() {
    const last = undoable.at(-1);
    if (!last) return;
    const ok = last.length !== undefined
      ? await sendPattern('/__songs/length', { id: last.id, event: last.event, beats: last.length })
      : last.before !== undefined
      ? await sendPattern('/__songs/pattern', { id: last.id, pattern: last.before, expect: last.after })
      : await sendStep(last.id, last.event, -last.delta);
    if (ok) setSheetUndo(u => u.filter(x => x !== last));
  }
  // ✂ Delete part (the user, 2026-12-21): click the first and the last note or rest to cut, then Delete
  // asks to confirm and the dev server cuts them (and the rests and bars between) out of the
  // pattern (/__songs/cut). Undo puts the whole pattern back.
  async function sendPattern(route, body) {
    setSheetError(null);
    try {
      const res = await fetch(route, { method: 'POST', body: JSON.stringify(body) });
      if (!res.ok) { setSheetError(await res.text()); return null; }
      return await res.json();
    } catch (e) {
      setSheetError(String(e.message ?? e));
      return null;
    }
  }
  // the square + and − under each note: a step longer or shorter (the user, 2026-12-21)
  async function stepLength(event, delta) {
    const id = baseSong.id;
    const done = await sendPattern('/__songs/length', { id, event, delta });
    if (done) setSheetUndo(u => [...u, { id, event, length: done.before }]);
  }
  const cutting = tool === 'cut' ? (sheetCut?.id === baseSong.id ? sheetCut : { id: baseSong.id, from: null, to: null }) : null;
  // from and to are the picked signs' [start, end] in beats; cutSpan is all they cover together
  const cutSpan = cutting?.from ? [Math.min(cutting.from[0], (cutting.to ?? cutting.from)[0]), Math.max(cutting.from[1], (cutting.to ?? cutting.from)[1])] : null;
  const cutReady = Boolean(cutting?.to);
  // "3 notes and 1.5 beats of rest"
  const cutText = (() => {
    if (!cutSpan) return '';
    const inside = song.events.filter(e => e.beat > cutSpan[0] - 0.01 && e.beat < cutSpan[1] - 0.01);
    const rest = +(cutSpan[1] - cutSpan[0] - inside.reduce((sum, e) => sum + e.beats, 0)).toFixed(2);
    return [
      inside.length && `${inside.length} ${inside.length === 1 ? 'note' : 'notes'}`,
      rest > 0.01 && `${rest} ${rest === 1 ? 'beat' : 'beats'} of rest`,
    ].filter(Boolean).join(' and ');
  })();
  function pickSpan(span) {
    setSheetCut(c => (c?.id !== baseSong.id || c.from === null || c.to !== null)
      ? { id: baseSong.id, from: span, to: null }
      : { ...c, to: span });
  }
  async function cutPart() {
    setConfirmCut(false);
    const id = baseSong.id;
    const done = await sendPattern('/__songs/cut', { id, fromBeat: cutSpan[0], toBeat: cutSpan[1] });
    if (!done) return;
    setSheetUndo(u => [...u, { id, before: done.before, after: done.after }]);
    setSheetCut(null);
  }
  const sheet = (
    <>
      <div className="sheet-title">
        Sheet music <span>· {song.events.length} {song.chords ? 'chords' : 'notes'} · {rowBars(song)} bars per line{song.carnatic ? ` (a bar is one ${song.talam.name} talam cycle, ${song.talam.parts})` : ''}</span>
        {/* Start here too, beside Edit, so the sheet's own controls can begin the song (the user, 2026-12-03) */}
        <button className="sheet-edit primary" onClick={() => begin(mode, { scroll: true })}>▶ Start</button>
        {/* three tools, one at a time (the user, 2026-12-21; one ✏️ Edit with every button looked clumsy) */}
        {editable && mode !== 'find' && SHEET_TOOLS.map(([id, label, hint]) => (
          <button key={id} className={'sheet-edit' + (tool === id ? ' primary' : '')} title={tool === id ? 'Done' : hint}
            onClick={() => { setSheetError(null); setSheetCut(null); setConfirmCut(false); setSheetEdit(tool === id ? null : { id: baseSong.id, tool: id }); }}>
            {tool === id ? `✓ ${label}` : label}
          </button>
        ))}
        {editing && (
          <button className="sheet-edit" disabled={!undoable.length} title="Take back the last change" onClick={undoStep}>
            ↶ Undo{undoable.length ? ` (${undoable.length})` : ''}
          </button>
        )}
        {cutting && (
          <span className="sheet-pick-note">
            {cutting.from === null ? 'Click the first note or rest to delete' : !cutReady ? 'Now click the last one (the same one again for just that)' : `Picked: ${cutText}`}
          </span>
        )}
        {cutReady && (
          <button className="sheet-edit danger" onClick={() => setConfirmCut(true)}>🗑 Delete</button>
        )}
        {editing && sheetError && <span className="sheet-edit-error">{sheetError}</span>}
      </div>
      {confirmCut && cutReady && (
        <ConfirmDialog
          title="Delete this part?"
          message={`${cutText} will be cut from “${baseSong.title}” in library.js, with the bar lines between. ↶ Undo puts it back until the page is reloaded.`}
          onConfirm={cutPart}
          onCancel={() => setConfirmCut(false)}
        />
      )}
      {mode === 'find' ? <p className="song-note">Hidden in Find one by one, so the notes stay yours to find.</p> : <ListenSheet song={song} beat={null} onStep={tool === 'notes' ? stepNote : undefined} onLength={tool === 'length' ? stepLength : undefined} onSeek={editing ? undefined : listenFrom}
        onPick={cutting ? pickSpan : undefined} picked={cutSpan} />}
    </>
  );
  const bar = piano.slot && createPortal(
    phase === 'pick' ? <div className="slot-inner">{sheet}</div> :
    <div className="slot-inner">
      <div className="slot-head">
        <span className="lesson-num">Song</span> <b>{song.title}</b>
        <span className="song-meta">{MODES[mode].label} · {speedLabel(speed, song.carnatic)}</span>
      </div>
      {phase === 'playing' && live && (
        <div className="song-live">
          {chordNow && <span className="chord-now">Chord: <b>{chordNow}</b></span>}
          {r.play.mode === 'listen' ? <span>{r.paused ? 'Paused' : 'Listening…'}</span> : <span>Hit {live.hits}/{live.total}</span>}
          {r.play.beat < 0 && <span className="muted">Get ready…</span>}
          {r.play.mode === 'listen' ? (
            <span className="tape">
              <button title="Back a bar" onClick={() => jumpListen(-1)}>⏮</button>
              {r.paused
                ? <button className="primary" title="Play" onClick={() => seekListen(Math.max(0, r.play.beat))}>▶ Play</button>
                : <button title="Pause" onClick={pauseListen}>⏸ Pause</button>}
              <button title="Forward a bar" onClick={() => jumpListen(1)}>⏭</button>
            </span>
          ) : (
            <div className="progress"><div className="progress-bar" style={{ width: `${progress * 100}%` }} /></div>
          )}
          <button onClick={quit}>Stop</button>
          {/* Play along: the tune drawn as you hit each note (the user, 2026-11-19) */}
          {/* Listen: the sheet music with a moving line (the user, 2026-11-26) */}
          {r.play.mode === 'listen' && <ListenSheet song={song} beat={r.play.beat} onSeek={seekListen} />}
          {r.play.mode === 'play' && kind !== 'carnatic' && (
            <SongGraph notes={graphNotes} barBeats={song.barBeats} solid={i => r.play.notes.some(n => n.group === i && n.hit)} />
          )}
        </div>
      )}
      {phase === 'finding' && <FindPanel key={song.id} song={song} piano={piano} speed={speed} onQuit={quit} />}
      {phase === 'listened' && (
        <div className="result">
          <p className="result-msg">That's how it goes. Now your turn!</p>
          <div className="result-actions">
            <button className="primary" onClick={() => begin('play', { scroll: true })}>▶ Play along</button>
            <button onClick={() => begin('listen', { scroll: true })}>↻ Listen again</button>
            <button onClick={quit}>Pick another song</button>
          </div>
          {/* the sheet stays where Listen showed it, to look over once it ends (the user, 2026-12-03) */}
          <ListenSheet song={song} beat={null} onSeek={listenFrom} />
        </div>
      )}
      {phase === 'result' && result && (
        <div className="result">
          <div className="result-stars">
            {[0, 1, 2].map(i => <span key={i} className={i < result.stars ? 'on' : ''}>★</span>)}
          </div>
          <p className="result-msg">{MESSAGES[result.stars]}</p>
          <p className="result-detail">
            {Math.round(result.accuracy * 100)}% · Hit {result.hits}/{result.total} · Held full length {result.fullHolds}
            {' '}· Missed {result.missed}{result.wrong ? ` · Wrong keys ${result.wrong}` : ''}
          </p>
          <div className="result-actions">
            <button className="primary" onClick={() => begin(mode, { scroll: true })}>↻ Play again</button>
            {nextSong && !isLocked(nextSong) && (
              <button onClick={() => { quit(); pickSong(nextSong); }}>Next: {nextSong.title} →</button>
            )}
            <button onClick={quit}>Pick another song</button>
          </div>
          <ListenSheet song={song} beat={null} onSeek={listenFrom} />
        </div>
      )}
    </div>,
    piano.slot
  );

  return (
    <div className={'songs' + (kind === 'carnatic' ? ' with-ragas' : '')}>
      {fall}
      {spare}
      {bar}
      {kind === 'carnatic' && <RagaNav raga={raga} disabled={running} onPick={pickRaga} />}
      <SongList
        levels={LEVELS[kind]}
        songs={kind === 'decoded' ? searchSongs(allSongs, query) : allSongs}
        search={kind === 'decoded' && (
          <div className="song-search">
            <input
              type="search"
              placeholder="Search songs, films, music…"
              value={query}
              onChange={e => setQuery(e.target.value)}
              // typing here doesn't play the piano; Esc clears the box
              onKeyDown={e => { e.stopPropagation(); if (e.key === 'Escape') setQuery(''); }}
              onKeyUp={e => e.stopPropagation()}
            />
            {query && !searchSongs(allSongs, query).length && <div className="song-note">No song matches.</div>}
          </div>
        )}
        activeId={song.id}
        disabled={running}
        isLocked={isLocked}
        best={best}
        mode={mode}
        onPick={pickSong}
        notes={kind === 'western' ? { 'My songs': 'Import an audio file below' } : {}}
        head={kind === 'carnatic' && (
          <div className="carnatic-head">
            <div className="unit-title">Carnatic · {RAGAS[raga].number}. {RAGAS[raga].name}</div>
          </div>
        )}
      >
        {kind === 'western' && <ImportAudio disabled={running} onImported={addMySong} />}
      </SongList>

      <div className="song-setup">
        {song.carnatic ? <CarnaticInfo song={song} raga={raga} layout={layout} /> : (
          <>
            <div className="lesson-num">{song.level} · {song.mine ? 'from your audio file' : `${song.bpm} BPM`}</div>
            <h2>{appTitle(song)}</h2>
          </>
        )}
        {song.mine && (
          <p className="song-note">
            Notes worked out from your recording ({song.events.length} notes): the top line only, folded into
            middle C to high F. Expect some wrong or extra notes.{' '}
            <button className="link inline" disabled={running} onClick={deleteMySong}>Delete this song</button>
          </p>
        )}
        {song.scale && (
          <p className="song-note">
            Scale: <b>{scaleNow}</b> ({SCALES.find(s => s.name === scaleNow)?.names.slice(0, 7).join(' ')}). Practise it in the Scales tab.
          </p>
        )}
        {song.hint && saShift > 0 && <p className="song-note muted">Keys moved: the hint is for the song's own scale, {baseSong.scale}.</p>}
        {song.hint && <p className="song-note">{song.hint}</p>}
        {song.decoded && (
          <p className="song-note">
            {allSongs.length > 1 && (
              <button className="link inline" disabled={running} onClick={() => setConfirmDelete(true)}>Delete this song</button>
            )}
            {deleteError && <> {deleteError}</>}
          </p>
        )}
        {confirmDelete && (
          <ConfirmDialog
            title="Delete this song?"
            message={`“${song.title}” will be deleted for good. This can't be undone.`}
            onConfirm={deleteDecodedSong}
            onCancel={() => setConfirmDelete(false)}
          />
        )}
        {song.chords && (
          <p className="song-note">
            Chord track: hold each chord with three fingers for its full length (C → F, then Am → Em → G).
            The tune on top is yours to find by ear.
          </p>
        )}

        {modeSwitch}
        {kind !== 'carnatic' && (
          <div className="song-option">
            <span className="option-label">Mode</span>
            {Object.entries(MODES).filter(([, m]) => !m.decodedOnly || kind === 'decoded').map(([id, m]) => (
              <button key={id} className={mode === id ? 'active' : ''} disabled={running} onClick={() => setMode(id)}>
                {m.label}
              </button>
            ))}
            {/* a falling-notes video for YouTube, saved to videos/ (the user, 2026-11-21) */}
            {kind === 'decoded' && <VideoMaker song={baseSong} speed={speed} piano={piano} />}
          </div>
        )}
        {kind !== 'carnatic' && <p className="song-note">{MODES[mode].hint}.</p>}

        <div className="song-option">
          <span className="option-label">Speed</span>
          {speeds.map(v => (
            <button key={v} className={speed === v ? 'active' : ''} disabled={running} onClick={() => setSpeed(v)}>
              {speedLabel(v, song.carnatic)}
            </button>
          ))}
        </div>
        {kind === 'decoded' && baseSong.scale && (
          <div className="song-option">
            <span className="option-label">Scale</span>
            <button disabled={running} title="Move Sa down a semitone" onClick={() => setSaShift(k => nextShift(baseSong, k, -1))}>−</button>
            <b className="scale-now">{scaleNow}</b>
            <button disabled={running} title="Move Sa up a semitone" onClick={() => setSaShift(k => nextShift(baseSong, k, 1))}>+</button>
            {(() => {
              const minor = baseSong.scale.endsWith('minor');
              const k = shiftToWhite(baseSong.scale);
              return (
                <button disabled={running || saShift === k || !shiftSong(baseSong, k)}
                  title="Move the song to the all-white-keys scale" onClick={() => setSaShift(k)}>
                  {minor ? 'A minor' : 'C major'}
                </button>
              );
            })()}
            <button disabled={running || saShift === 0} title="Back to the song's own scale" onClick={() => setSaShift(0)}>Reset</button>
            {saShift > 0 && <span className="muted">song's own: {baseSong.scale}</span>}
          </div>
        )}

        {song.carnatic && (
          <>
            <TanpuraControl on={drone} onToggle={toggleDrone} />
            <AmbientControl on={ambient} onToggle={toggleAmbient} />
          </>
        )}
        {mode === 'play' && (
          <label className="unlock">
            <input type="checkbox" checked={metronome} disabled={running} onChange={e => setMetronome(e.target.checked)} />
            Metronome clicks
          </label>
        )}

        <p className="song-note">Long bars mean hold the key down until the bar has gone into the piano.</p>
        {startStop}

      </div>
    </div>
  );
}
