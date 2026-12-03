import { useEffect, useMemo, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { frequency } from '../../audio/pitch.js';
import { findNotes, step, loadFind, saveFind } from '../../songs/find.js';
import SongGraph, { graphRange } from './SongGraph.jsx';

// Find one by one (Decoded songs): see songs/find.js. Rendered in the instrument's slot while
// the mode runs. The cursor is the end of the solid line (run). B plays the song from the
// cursor on, and B again stops it; V (or Backspace) moves the cursor back a note, greying it
// out, and N moves it on a note, up to the last note found. So you listen as far as you like
// and then play it back (the user, 2026-12-01; replaced Listen 1 to 4 on C V N M).
const PLAY_KEY = 'KeyB';
const BACK_KEYS = ['KeyV', 'Backspace'];
const NEXT_KEY = 'KeyN';

export default function FindPanel({ song, piano, speed, onQuit }) {
  const notes = useMemo(() => findNotes(song), [song]);
  const total = notes.length;
  // found = notes decoded so far (saved); run = notes played in line from the start.
  // It opens with the line at the last note found, so you can carry on straight away.
  const [state, setStateRaw] = useState(() => {
    const found = Math.min(loadFind()[song.id] ?? 0, total);
    return { run: found, found };
  });
  const { run, found } = state;
  const [base] = useState(piano.octave);
  const allDone = found >= total;
  const spb = 60 / (song.bpm * speed);
  const range = useMemo(() => graphRange(notes), [notes]);

  function setState(next) {
    setStateRaw(next);
    if (next.found !== found) saveFind({ ...loadFind(), [song.id]: next.found });
  }

  // the song from the note before the cursor to the end, found or not, with its own rhythm at
  // the speed picked, so the last note you know is a reference (the user, 2026-12-01); B again
  // (or the end of the song) stops it
  const [playing, setPlaying] = useState(false);
  const endTimer = useRef(null);
  function stopPlaying() {
    engine.cancelScheduled();
    clearTimeout(endTimer.current);
    setPlaying(false);
  }
  function playFromCursor() {
    stopPlaying();
    const g = notes.slice(Math.max(run - 1, 0));
    if (!g.length) return;
    const t0 = engine.now() + 0.05;
    for (const n of g) {
      engine.playNote(frequency(base + n.oct, n.semitone, piano.transpose), piano.instrumentId,
        t0 + (n.beat - g[0].beat) * spb, Math.min(n.beats * spb * 0.95, 1.6));
    }
    const last = g.at(-1);
    const secs = (last.beat - g[0].beat) * spb + Math.min(last.beats * spb * 0.95, 1.6);
    endTimer.current = setTimeout(() => setPlaying(false), secs * 1000 + 100);
    setPlaying(true);
  }
  function togglePlay() {
    if (playing) stopPlaying(); else playFromCursor();
  }
  useEffect(() => () => { engine.cancelScheduled(); clearTimeout(endTimer.current); }, []);

  // the key you just played: every dot of that note (any octave) twinkles in the graph
  const [twinkle, setTwinkle] = useState(null);
  const onNoteRef = useRef();
  const lastKey = useRef(null); // the key played before, for step()'s sequence check
  onNoteRef.current = e => {
    setTwinkle(t => ({ semitone: e.semitone, id: (t?.id ?? 0) + 1 }));
    const key = { semitone: e.semitone, oct: e.octave - base };
    const next = step(state, notes, key.semitone, key.oct, lastKey.current);
    lastKey.current = key;
    if (next.run !== run || next.found !== found) setState(next);
  };
  useEffect(() => piano.subscribe(e => onNoteRef.current(e)), [piano.subscribe]);

  // the cursor back one note; the notes after it stay found, greyed out
  function back() {
    if (run > 0) setState({ run: run - 1, found });
  }
  // the cursor on one note, as far as the notes found (play the next one to find it)
  function next() {
    if (run < found) setState({ run: run + 1, found });
  }
  // the cursor back to the start of the song; everything found stays found
  function fromStart() {
    setState({ run: 0, found });
  }
  function startOver() {
    setState({ run: 0, found: 0 });
  }

  const onKeyRef = useRef();
  onKeyRef.current = e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
    if (BACK_KEYS.includes(e.code)) { e.preventDefault(); back(); return; }
    if (e.code === NEXT_KEY) { e.preventDefault(); next(); return; }
    if (e.code === PLAY_KEY) { e.preventDefault(); togglePlay(); }
  };
  useEffect(() => {
    const onKey = e => onKeyRef.current(e);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="find-panel">
      <p className="find-prompt">
        {allDone ? <>✔ You found all {total} notes of this song!</>
          : <>Found <b>{found}</b> of {total} notes. Play the note before the cursor, then the next one: the line grows, and a new note shows when you hit it. Other keys just sound. <kbd>B</kbd> plays from the cursor (again to stop), <kbd>V</kbd> and <kbd>N</kbd> move the cursor back and on.</>}
      </p>
      <SongGraph notes={notes} faint={found} solid={i => i < run} cursor={run} twinkle={twinkle} range={range} barBeats={song.barBeats} />
      <div className="exercise-actions">
        <button onClick={back} disabled={run === 0}>◀ <kbd>V</kbd></button>
        <button onClick={togglePlay} disabled={!playing && run >= total}>{playing ? '■ Stop listening' : '🔊 Listen'} <kbd>B</kbd></button>
        <button onClick={next} disabled={run >= found}>▶ <kbd>N</kbd></button>
        <button onClick={fromStart} disabled={run === 0}>⏮ From start</button>
        {found > 0 && <button onClick={startOver}>↺ Start over</button>}
        <button onClick={onQuit}>Stop</button>
      </div>
      <div className="progress"><div className="progress-bar" style={{ width: `${(found / total) * 100}%` }} /></div>
    </div>
  );
}
