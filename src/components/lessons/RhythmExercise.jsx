import { useEffect, useMemo, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { frequency } from '../../audio/pitch.js';
import { codeAt, keyAt } from '../../data/keymap.js';
import { parseRhythm, totalBeats, slotsOf, scoreRhythm, starsForAccuracy } from '../../lessons/rhythm.js';
import Staff from '../sheet/Staff.jsx';

const COUNT_IN = 4;
const DEFAULT_BEATS_PER_BAR = 4;
// Practice speeds (share of the written tempo); remembered across exercises
const SPEEDS = [0.5, 0.75, 1];
const SPEED_KEY = 'desk-piano-rhythm-speed';
function loadSpeed() {
  try { const v = Number(localStorage.getItem(SPEED_KEY)); return SPEEDS.includes(v) ? v : 1; } catch { return 1; }
}

// autoStart = begin playing as soon as it opens, as the Relax lessons do
export default function RhythmExercise({ exercise, piano, onProgress, onComplete, onStart, autoStart = false, registerStartStop }) {
  const events = useMemo(() => parseRhythm(exercise.pattern), [exercise.pattern]);
  const total = totalBeats(events);
  const [speed, setSpeedState] = useState(loadSpeed);
  const setSpeed = v => {
    setSpeedState(v);
    try { localStorage.setItem(SPEED_KEY, String(v)); } catch { /* storage blocked */ }
  };
  const bpm = Math.round(exercise.bpm * speed);
  const spb = 60 / bpm;
  const BEATS_PER_BAR = exercise.beatsPerBar ?? DEFAULT_BEATS_PER_BAR;
  const [mode, setMode] = useState('ready'); // ready | demo | play
  const [beat, setBeat] = useState(null);
  const run = useRef(null); // { t0, base, mode, presses }
  const frame = useRef(0);
  const lit = useRef(null);
  const pianoRef = useRef(piano);
  pianoRef.current = piano;

  function light(codes) {
    const id = codes?.join() ?? null;
    if (lit.current === id) return;
    lit.current = id;
    pianoRef.current.setHighlight(codes ? { targets: codes, wrong: null } : null);
  }

  function stop() {
    cancelAnimationFrame(frame.current);
    engine.cancelScheduled();
    light(null);
    run.current = null;
  }
  useEffect(() => stop, []);
  useEffect(() => { onProgress(`${bpm} BPM`); }, [bpm]);
  useEffect(() => { if (autoStart) begin('play'); }, []);

  useEffect(() => piano.subscribe(e => {
    const r = run.current;
    if (r?.mode === 'play') r.presses.push({ time: e.time - r.t0, semitone: e.semitone, octave: e.octave });
  }), [piano.subscribe]);

  function begin(nextMode) {
    stop();
    const now = engine.now();
    const t0 = now + 0.3 + COUNT_IN * spb;
    const base = piano.octave;
    for (let b = -COUNT_IN; b < Math.ceil(total); b++) {
      engine.click(t0 + b * spb, ((b % BEATS_PER_BAR) + BEATS_PER_BAR) % BEATS_PER_BAR === 0);
    }
    if (nextMode === 'demo') {
      for (const e of events) {
        if (e.rest) continue;
        const freq = frequency(base + e.oct, e.semitone, piano.transpose);
        engine.playNote(freq, piano.instrumentId, t0 + e.beat * spb, e.beats * spb * 0.9);
      }
    }
    run.current = { t0, base, mode: nextMode, presses: [] };
    setMode(nextMode);
    onProgress(nextMode === 'demo' ? 'LISTEN...' : 'PLAY!');

    const tick = () => {
      const r = run.current;
      if (!r) return;
      const b = (engine.now() - r.t0) / spb;
      setBeat(b);
      // Demo lights the sounding note; play mode lights the next note to hit
      const target = r.mode === 'demo'
        ? events.find(e => !e.rest && b >= e.beat && b < e.beat + e.beats * 0.9)
        : events.find(e => !e.rest && b < e.beat + Math.min(e.beats, 1) * 0.5);
      const codes = target && events.filter(e => !e.rest && e.beat === target.beat)
        .map(e => codeAt(e.semitone, e.oct, pianoRef.current.layout));
      light(codes ?? null);
      if (b > total + 0.6) return finish(r);
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
  }

  // left Shift: Start when ready, Stop while the demo or your turn is running
  const halt = () => { stop(); setMode('ready'); setBeat(null); };
  const spaceAction = useRef();
  spaceAction.current = mode === 'ready' ? () => { onStart?.(); begin('play'); } : halt;
  useEffect(() => registerStartStop?.(() => spaceAction.current()), []);

  function finish(r) {
    stop();
    setMode('ready');
    setBeat(null);
    onProgress(`${bpm} BPM`);
    if (r.mode !== 'play') return;
    const score = scoreRhythm(events, r.presses, spb, r.base);
    const count = grade => score.results.filter(x => x.grade === grade).length;
    const parts = [`Perfect ${count('perfect')}`, `Good ${count('good')}`, `A bit off ${count('ok')}`, `Missed ${count('miss')}`];
    if (score.extras) parts.push(`Extra ${score.extras}`);
    onComplete({
      stars: starsForAccuracy(score.accuracy),
      detail: `${Math.round(score.accuracy * 100)}% timing · ${parts.join(' · ')}`,
    });
  }

  const counting = beat !== null && beat < 0;
  const bars = Math.ceil(total / BEATS_PER_BAR);

  return (
    <div className="exercise">
      <div className="prompt">
        {mode === 'ready' && <>Tempo {bpm} BPM{speed !== 1 && <> ({speed * 100}% of {exercise.bpm})</>}: listen first, then play along</>}
        {mode === 'demo' && <>Listen and watch the keys…</>}
        {mode === 'play' && (counting ? <>Get ready… <span className="count">{COUNT_IN + Math.floor(beat) + 1}</span></> : <>Play!</>)}
      </div>
      <div className="exercise-actions">
        <button onClick={() => begin('demo')} disabled={mode !== 'ready'}>🔊 Listen first</button>
        <button className="primary" onClick={() => { onStart?.(); begin('play'); }} disabled={mode !== 'ready'}>▶ Start{registerStartStop && <> <kbd>Shift</kbd></>}</button>
        {mode !== 'ready' && <button onClick={halt}>Stop{registerStartStop && <> <kbd>Shift</kbd></>}</button>}
        <span className="rhythm-speed">
          Speed
          {SPEEDS.map(v => (
            <button key={v} className={speed === v ? 'active' : ''} disabled={mode !== 'ready'} onClick={() => setSpeed(v)}>
              {v * 100}%
            </button>
          ))}
        </span>
      </div>
      {exercise.staff && <Staff {...exercise.staff} scale={1.6} playhead={beat !== null && beat >= 0 ? beat : null} />}
      {!exercise.hideLane && <div className="lane">
        {Array.from({ length: bars - 1 }, (_, i) => (
          <div key={i} className="barline" style={{ left: `${((i + 1) * BEATS_PER_BAR / total) * 100}%` }} />
        ))}
        {slotsOf(events).map(({ beat: start, beats, rest, notes: [e, ...more] }) => (
          <div
            key={start}
            className={'lane-note' + (rest ? ' rest' : '')}
            style={{ left: `${(start / total) * 100}%`, width: `calc(${(beats / total) * 100}% - 3px)` }}
          >
            {rest ? '𝄽' : more.length
              ? <b>{exercise.labels?.[start]}</b>
              : <><b>{e.name.replace('#', '♯')}</b><small>{keyAt(e.semitone, 0, piano.layout)?.key}</small></>}
          </div>
        ))}
        {beat !== null && beat >= 0 && <div className="playhead" style={{ left: `${Math.min(beat / total, 1) * 100}%` }} />}
      </div>}
    </div>
  );
}
