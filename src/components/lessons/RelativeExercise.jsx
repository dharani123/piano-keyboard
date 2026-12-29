import { useEffect, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { frequency } from '../../audio/pitch.js';
import { keyAt } from '../../data/keymap.js';
import { moveText } from '../../eartraining/relative.js';
import RichText from './RichText.jsx';
import { useListenTiming } from './ListenTiming.jsx';

const RIGHT_MS = 1200; // the answer shows this long, then the next question comes by itself

// Relative pitch (Ear Training; the user, 2026-12-24): a new root each question, named and lit on
// the piano, then one more key of the unit, to find by pressing it. Wrong keys just sound, nothing
// is counted, and finding the key moves on to the next question. B = Hear again.
// exercise = { type: 'relative', make: () => [{ prompt, root, target }] }, both { semitone, oct, swara }
export default function RelativeExercise({ exercise, piano, onProgress, onComplete }) {
  const [questions] = useState(() => exercise.make());
  const [baseOctave] = useState(piano?.octave ?? 4);
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(false);
  const q = questions[index];
  const total = questions.length;
  const timing = useListenTiming();
  const heard = useRef(false); // keys count only once the second note has sounded
  const heardTimer = useRef(null);

  useEffect(() => { onProgress(`${index + 1}/${total}`); }, [index]);
  useEffect(() => piano.lockTranspose(), []);

  function listen() {
    engine.cancelScheduled();
    const start = engine.now() + 0.05;
    const gap = timing.gap(0);
    const play = (n, at, len) => engine.playNote(frequency(baseOctave + n.oct, n.semitone, 0), piano.instrumentId, at, len);
    play(q.root, start, Math.min(0.8, gap * 0.9));
    play(q.target, start + gap, timing.hold);
    clearTimeout(heardTimer.current);
    heardTimer.current = setTimeout(() => { heard.current = true; }, (gap + 0.05) * 1000);
  }
  const listenRef = useRef(listen);
  listenRef.current = listen;
  useEffect(() => {
    heard.current = false;
    const t = setTimeout(() => listenRef.current(), 300);
    return () => { clearTimeout(t); clearTimeout(heardTimer.current); };
  }, [index]);
  useEffect(() => () => engine.cancelScheduled(), []);

  // the root's key is lit, and the second one too once it's found
  useEffect(() => {
    const lit = (right ? [q.root, q.target] : [q.root]).map(n => keyAt(n.semitone, n.oct, piano.layout)?.code).filter(Boolean);
    piano.setHighlight({ targets: lit, wrong: null });
  }, [index, right, piano.layout]);
  useEffect(() => () => piano.setHighlight(null), []);

  const onNoteRef = useRef();
  onNoteRef.current = e => {
    if (heard.current && e.semitone === q.target.semitone && e.octave - baseOctave === q.target.oct) setRight(true);
  };
  useEffect(() => piano.subscribe(e => onNoteRef.current(e)), [piano.subscribe]);

  useEffect(() => {
    if (!right) return;
    const t = setTimeout(() => {
      if (index + 1 >= total) {
        onComplete({ stars: 0, detail: `${total} keys found` });
        return;
      }
      setRight(false);
      setIndex(index + 1);
    }, RIGHT_MS);
    return () => clearTimeout(t);
  }, [right]);

  useEffect(() => {
    const onKey = e => {
      if (e.code !== 'KeyB' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
      e.preventDefault();
      listenRef.current();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="exercise choice">
      <div className="prompt"><RichText text={q.prompt} /></div>
      <div className="playback-slots">
        {right && '✔ '}<b>{q.root.swara}</b> → <b>{right ? q.target.swara : '?'}</b>
      </div>
      <div className="exercise-hint">{right ? `Right! ${moveText(q.root, q.target)}.` : 'Find the second key. Take as many tries as you like.'}</div>
      <div className="exercise-actions">
        <button onClick={e => { listen(); e.currentTarget.blur(); }}>🔊 Hear again <kbd>B</kbd></button>
        {timing.sliders}
        <span className="counter">{index + 1} / {total}</span>
      </div>
      <div className="progress"><div className="progress-bar" style={{ width: `${((index + (right ? 1 : 0)) / total) * 100}%` }} /></div>
    </div>
  );
}
