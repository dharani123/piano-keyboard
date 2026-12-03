import { useEffect, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { frequency } from '../../audio/pitch.js';
import { useListenTiming } from './ListenTiming.jsx';
import { Slope } from './ChoiceExercise.jsx';

// Guess the Tune (Ear Training; the user, 2026-12-02): a small melodious tune shows straight
// away as its swara names and graph, with no sound. You hear it in your head, then N moves on.
// Nothing is scored or checked. B plays the tune (or stops it), to compare with what you heard.
// The keys still sound as usual, for trying it out.
// exercise = { type: 'guess', make: () => [{ play: notes, rhythm: beats, swaras: names }] }

export default function GuessExercise({ exercise, piano, onProgress, onComplete }) {
  const [questions] = useState(() => exercise.make());
  const [baseOctave] = useState(piano?.octave ?? 4);
  const [index, setIndex] = useState(0);
  const q = questions[index];
  const total = questions.length;
  const timing = useListenTiming(q.rhythm);

  useEffect(() => { onProgress(`${index + 1}/${total}`); }, [index]);
  useEffect(() => { if (index > 0) timing.shuffle(); }, [index]);

  const [playing, setPlaying] = useState(false);
  const playingTimer = useRef(null);
  const playingUntil = useRef(0);
  function stopped() {
    clearTimeout(playingTimer.current);
    playingUntil.current = 0;
    setPlaying(false);
  }
  function listen() {
    engine.cancelScheduled();
    const at = timing.starts(q.play.length);
    const start = engine.now() + 0.05;
    playingUntil.current = 0;
    q.play.forEach((n, i) => {
      const len = i === q.play.length - 1 ? timing.hold : Math.min(2, timing.gap(i) * 0.9);
      engine.playNote(frequency(baseOctave + n.oct, n.semitone, 0), piano.instrumentId, start + at[i], len);
      playingUntil.current = Math.max(playingUntil.current, start + at[i] + len);
    });
    clearTimeout(playingTimer.current);
    setPlaying(true);
    playingTimer.current = setTimeout(stopped, Math.max(0, playingUntil.current - engine.now()) * 1000);
  }
  function hear() {
    if (engine.now() < playingUntil.current) { engine.cancelScheduled(); stopped(); } else listen();
  }
  useEffect(() => () => { engine.cancelScheduled(); clearTimeout(playingTimer.current); }, []);
  useEffect(() => piano.lockTranspose(), []);

  function next() {
    engine.cancelScheduled();
    stopped();
    if (index + 1 >= total) {
      onComplete({ stars: 0, detail: `${total} tunes` });
      return;
    }
    setIndex(index + 1);
  }

  const onKeyRef = useRef();
  onKeyRef.current = e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
    if (e.code === 'KeyB') { e.preventDefault(); hear(); }
    if (e.code === 'KeyN') { e.preventDefault(); next(); }
  };
  useEffect(() => {
    const onKey = e => onKeyRef.current(e);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const pitches = q.play.map(n => n.semitone + 12 * n.oct);
  return (
    <div className="exercise choice">
      <div className="prompt">Hear this tune in your head.</div>
      <div className="playback-slots">
        {q.swaras.map((s, i) => <b key={i}>{s}</b>)}
      </div>
      <div className="playback-answer graph-only">
        <div className="slope-option playback-graph">
          <Slope pitches={pitches} starts={timing.starts(q.play.length)} labels={q.swaras} near
            range={[Math.min(0, ...pitches), Math.max(11, ...pitches)]} />
        </div>
      </div>
      <div className="exercise-hint">Nothing to play or get right: hear it inside, then go on.</div>
      <div className="exercise-actions">
        <button className="hear-btn" onClick={hear}>
          <span className="hear-label"><span className={playing ? 'off' : ''}>🔊 Hear it</span><span className={playing ? '' : 'off'}>⏹ Stop</span></span> <kbd>B</kbd>
        </button>
        <button className="primary" onClick={next}>Next <kbd>N</kbd></button>
        <span className="counter">{index + 1} / {total}</span>
      </div>
      <div className="progress"><div className="progress-bar" style={{ width: `${(index / total) * 100}%` }} /></div>
    </div>
  );
}
