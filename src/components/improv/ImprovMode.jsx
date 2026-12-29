import { useEffect, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { frequency } from '../../audio/pitch.js';
import { SCALES, MAJOR_ROOTS, MINOR_ROOTS } from '../../scales/curriculum.js';
import { LAYOUTS } from '../../data/keymap.js';
import Staff from '../sheet/Staff.jsx';
import FallingNotes, { FallSpace, FALL_HEIGHT, PX_PER_SECOND } from '../songs/FallingNotes.jsx';
import { toStaffRows } from '../../record/transcribe.js';
import { makeMelody, changeRhythm, changeOrder, toEvents, MIN_NOTES, MAX_NOTES } from '../../improv/melody.js';

// The Improv tab (the user, 2026-12-08): pick one of the 24 scales and play freely in it, to relax.
// Its keys light up across the whole row (the user, 2026-12-11; one octave, root to upper root, from 2026-12-08, the whole row at first), and the keys slide the way the Scales tab slides them for
// that scale (placeScale, through each scale's `shift`), so the scale fits from its root up to the
// root an octave higher. Nothing is scored. Leaving the tab gives the layout and the keys back.
// Generate melody (the user, 2026-12-09) makes a tune of 3 to 12 notes (slider) in the scale and shows
// its sheet music, with buttons to change its rhythm, its order, or both (src/improv/melody.js).
// The tune lives in component state only; picking another scale clears it.
// V = Generate melody, N = Change rhythm, M = Change order (the user, 2026-12-09; a Change order and rhythm button was removed
// the same day, changeBoth stays in src/improv/melody.js).
// ▶ Hear, or B, plays it (one beat = the Beat slider, BEAT_RANGE; the user, 2026-12-09); while it sounds the button, and B, stop it.
// Each note's key shows pressed while it sounds (the user, 2026-12-09), over the lit scale.
// Its notes also fall above the piano (the user, 2026-12-09): they wait at the top until Hear, which
// gives them LEAD seconds to fall before the first one sounds.
const BEAT_RANGE = { min: 0.2, max: 1.2, step: 0.05, initial: 0.5 }; // seconds a beat lasts
const LEAD = 1.5;
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const waitAt = beatLen => -FALL_HEIGHT / PX_PER_SECOND / beatLen * 0.8; // where the notes rest, in beats: near the top
const SCALE_KEY = 'desk-piano-improv-scale';
const idOf = s => `${s.root}-${s.kind}`;
const SWARAS = { major: ['Sa', 'Ri', 'Ga', 'Ma', 'Pa', 'Da', 'Ni', 'Sa'], minor: ['Sa', 'Ri', 'ga', 'Ma', 'Pa', 'da', 'ni', 'Sa'] };

export default function ImprovMode({ piano }) {
  const [id, setId] = useState(() => {
    try { const saved = localStorage.getItem(SCALE_KEY); return SCALES.some(s => idOf(s) === saved) ? saved : '0-major'; } catch { return '0-major'; }
  });
  const scale = SCALES.find(s => idOf(s) === id);
  const [count, setCount] = useState(6);
  const [beatLen, setBeatLen] = useState(BEAT_RANGE.initial);
  const [melody, setMelody] = useState(null);
  const rows = melody ? toStaffRows(toEvents(melody), { sa: scale.pitches[0] }) : [];
  const act = (f) => e => { stop(); setMelody(f); e.currentTarget.blur(); };

  const [playing, setPlaying] = useState(false);
  const until = useRef(0); // audio time the melody finishes sounding
  const timer = useRef(null);
  const demoTimers = useRef([]);
  const [beat, setBeat] = useState(null); // the falling notes' clock while it plays, in beats
  const frame = useRef(0);
  function stop() {
    cancelAnimationFrame(frame.current);
    setBeat(null);
    if (engine.now() < until.current) engine.cancelScheduled();
    clearTimeout(timer.current);
    demoTimers.current.forEach(clearTimeout);
    demoTimers.current = [];
    light([]);
    until.current = 0;
    setPlaying(false);
  }
  function hear() {
    if (!melody) return;
    if (engine.now() < until.current) { stop(); return; }
    engine.cancelScheduled();
    const start = engine.now() + LEAD;
    const tick = () => { setBeat((engine.now() - start) / beatLen); frame.current = requestAnimationFrame(tick); };
    cancelAnimationFrame(frame.current);
    tick();
    const ahead = start - engine.now();
    toEvents(melody).forEach(({ start: beat, beats, notes: [n] }, i) => {
      engine.playNote(frequency(4 + n.oct, n.semitone, 0), piano.instrumentId, start + beat * beatLen, beats * beatLen * 0.95);
      until.current = Math.max(until.current, start + (beat + beats) * beatLen);
      const code = codeOf(melody.pitches[i]);
      demoTimers.current.push(
        setTimeout(() => light(code ? [code] : []), (ahead + beat * beatLen) * 1000),
        setTimeout(() => light([]), (ahead + (beat + beats * 0.95) * beatLen) * 1000),
      );
    });
    setPlaying(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(stop, (until.current - engine.now()) * 1000);
  }
  const keyRef = useRef();
  keyRef.current = e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
    if (e.code === 'KeyB') { e.preventDefault(); hear(); }
    if (e.code === 'KeyV') { e.preventDefault(); stop(); setMelody(() => makeMelody(scale, count)); }
    if (melody && e.code === 'KeyN') { e.preventDefault(); stop(); setMelody(changeRhythm); }
    if (melody && e.code === 'KeyM') { e.preventDefault(); stop(); setMelody(changeOrder); }
  };
  useEffect(() => {
    const onKey = e => keyRef.current(e);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); stop(); };
  }, []);
  const pick = (root, kind) => {
    const next = `${root}-${kind}`;
    if (next !== id) { stop(); setMelody(null); }
    setId(next);
    try { localStorage.setItem(SCALE_KEY, next); } catch { /* storage blocked */ }
  };

  const keys = LAYOUTS[scale.shift] ?? LAYOUTS[0];
  // the root to upper root, as on the keys (for the line under the buttons)
  const codeOf = p => keys.find(k => 12 * k.octaveUp + k.semitone === p)?.code;
  // the scale lit, and `demo` (codes) shown pressed
  // every key of the scale on the row, in every octave (the user, 2026-12-11; one octave, root to upper root, from 2026-12-08)
  const inScale = new Set(scale.pitches.map(p => ((p % 12) + 12) % 12));
  const scaleCodes = keys.filter(k => inScale.has(k.semitone)).map(k => k.code);
  const light = demo => piano.setHighlight({ targets: scaleCodes, demo, wrong: null });
  const rootKeys = scale.pitches.map(p => keys.find(k => 12 * k.octaveUp + k.semitone === p)?.key).filter(Boolean);

  useEffect(() => {
    piano.setLayout(scale.shift);
    light([]);
  }, [id]);
  useEffect(() => () => { piano.setLayout(null); piano.setHighlight(null); }, []);

  const roots = scale.kind === 'major' ? MAJOR_ROOTS : MINOR_ROOTS;
  const fallNotes = melody ? toEvents(melody).map(({ start: b, beats, notes: [n] }) => ({
    semitone: n.semitone, octave: 4 + n.oct, beat: b, beats, name: NOTE_NAMES[n.semitone],
  })) : [];
  return (
    <div className="improv">
      {/* the fall area is always there, empty before a melody, so the piano never moves (the user, 2026-12-09) */}
      {melody
        ? <FallingNotes slot={piano.fallSlot} play={{ notes: fallNotes, beat: Math.max(beat ?? waitAt(beatLen), waitAt(beatLen)) }} base={4} spb={beatLen} shift={scale.shift} />
        : <FallSpace slot={piano.fallSlot} />}
      <div className="song-option">
        <span className="option-label">Scale</span>
        {['major', 'minor'].map(kind => (
          <button key={kind} className={scale.kind === kind ? 'active' : ''} onClick={e => { pick(scale.root, kind); e.currentTarget.blur(); }}>
            {kind === 'major' ? 'Major' : 'Minor'}
          </button>
        ))}
      </div>
      <div className="song-option">
        <span className="option-label">Root</span>
        {roots.map((name, root) => (
          <button key={root} className={scale.root === root ? 'active' : ''} onClick={e => { pick(root, scale.kind); e.currentTarget.blur(); }}>
            {name}
          </button>
        ))}
      </div>
      <p className="improv-scale">
        <b>{scale.name}</b>: {scale.names.join(' ')}
        <span className="improv-swaras">{SWARAS[scale.kind].join(' ')}</span>
      </p>
      <p className="song-note">
        On your keys, root to root: <b>{rootKeys.join(' ')}</b>. The lit keys are the scale, so play anything you like on them and relax.
      </p>
      <div className="song-option improv-generate">
        <label className="gap-slider" title="How many notes the melody has">
          Notes
          <input type="range" min={MIN_NOTES} max={MAX_NOTES} step={1} value={count}
            onChange={e => setCount(Number(e.target.value))} onPointerUp={e => e.currentTarget.blur()} />
          <span className="gap-value">{count}</span>
        </label>
        <label className="gap-slider" title="How long one beat lasts when you hear the melody">
          Beat
          <input type="range" min={BEAT_RANGE.min} max={BEAT_RANGE.max} step={BEAT_RANGE.step} value={beatLen}
            onChange={e => { stop(); setBeatLen(Number(e.target.value)); }} onPointerUp={e => e.currentTarget.blur()} />
          <span className="gap-value">{beatLen.toFixed(2)} s</span>
        </label>
        <button onClick={act(() => makeMelody(scale, count))} title="A new melody in this scale (V)">Generate melody (V)</button>
      </div>
      {melody && (
        <div className="improv-melody">
          <div className="improv-sheet">
            {rows.map((row, i) => <Staff key={i} items={row.items} scale={1.1} />)}
          </div>
          <div className="improv-changes">
            <button onClick={e => { hear(); e.currentTarget.blur(); }} title="Hear the melody (B); again to stop">{playing ? '⏹ Stop (B)' : '▶ Hear (B)'}</button>
            <button onClick={act(changeRhythm)} title="The same notes in the same order, another rhythm (N)">Change rhythm (N)</button>
            <button onClick={act(changeOrder)} title="The same notes in another order, the same rhythm (M)">Change order (M)</button>
          </div>
        </div>
      )}
    </div>
  );
}
