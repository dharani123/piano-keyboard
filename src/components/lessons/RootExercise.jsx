import { useEffect, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { isRoot, droneSa } from '../../eartraining/root.js';
import { startTanpura } from '../../songs/tanpura.js';
import TanpuraControl from '../songs/TanpuraControl.jsx';
import RichText from './RichText.jsx';

const PAUSE_MS = 1200; // quiet between one Sa and the next, so the old one fades from the ear

// Identify Root (Ear Training): the tanpura plays on a new Sa each question and you find Sa on
// the keys, in any octave. Wrong keys just sound, no mistakes are counted. The tanpura carries
// on after you find it, until Next. B = tanpura off / on, N = Next.
// exercise = { type: 'root', make: () => [{ prompt, sa: semitone, name }] }
export default function RootExercise({ exercise, piano, onProgress, onComplete }) {
  const [questions] = useState(() => exercise.make());
  const [baseOctave] = useState(piano?.octave ?? 4);
  const [index, setIndex] = useState(0);
  const [right, setRight] = useState(false);
  const [on, setOn] = useState(true);
  const q = questions[index];
  const total = questions.length;

  useEffect(() => { onProgress(`${index + 1}/${total}`); }, [index]);
  useEffect(() => piano.lockTranspose(), []);

  // a new question waits for the old drone to fade; switching the tanpura back on doesn't
  const fresh = useRef(null);
  useEffect(() => {
    if (!on) return;
    const wait = fresh.current === index ? 0 : index === 0 ? 300 : PAUSE_MS;
    const t = setTimeout(() => {
      fresh.current = index;
      startTanpura(baseOctave, droneSa(q.sa), 0);
    }, wait);
    return () => { clearTimeout(t); engine.droneStop(); };
  }, [index, on]);

  const onNoteRef = useRef();
  onNoteRef.current = e => { if (!right && isRoot(e.semitone, q.sa)) setRight(true); };
  useEffect(() => piano.subscribe(e => onNoteRef.current(e)), [piano.subscribe]);

  function next() {
    if (index + 1 >= total) {
      onComplete({ stars: 0, detail: `Sa found ${total} times` });
      return;
    }
    setRight(false);
    setOn(true);
    setIndex(index + 1);
  }

  const onKeyRef = useRef();
  onKeyRef.current = e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.code === 'KeyB') { e.preventDefault(); setOn(!on); }
    if (e.code === 'KeyN' && right) { e.preventDefault(); next(); }
  };
  useEffect(() => {
    const onKey = e => onKeyRef.current(e);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="exercise choice">
      <div className="prompt"><RichText text={q.prompt} /></div>
      <div className="playback-slots">{right ? <>✔ <b>Sa = {q.name}</b></> : <b>Sa = ?</b>}</div>
      <div className="exercise-hint">{right ? 'Right! Hum it once more with the tanpura.' : 'Hum Sa with the tanpura, then find it on the keys. Take as many tries as you like.'}</div>
      <div className="exercise-actions">
        <button onClick={() => setOn(!on)}>{on ? '🔇 Stop tanpura' : '🔊 Play tanpura'} <kbd>B</kbd></button>
        {right && <button className="primary" onClick={next}>Next <kbd>N</kbd></button>}
        <TanpuraControl on={on} onToggle={setOn} />
        <span className="counter">{index + 1} / {total}</span>
      </div>
      <div className="progress"><div className="progress-bar" style={{ width: `${((index + (right ? 1 : 0)) / total) * 100}%` }} /></div>
    </div>
  );
}
