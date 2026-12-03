import { useEffect, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { frequency } from '../../audio/pitch.js';
import Staff from '../sheet/Staff.jsx';
import { quantize, toPattern, toStaffRows, barLines, BAR } from '../../record/transcribe.js';

// The Record tab (the user, 2026-11-26): press Record, play, press Stop, and see what you
// played as sheet music (4/4, snapped to eighth notes), notes and swaras per bar, and a song
// pattern to copy (library.js syntax), so a tune can be handed over without explaining it.
// The metronome is off by default (the user, 2026-11-26: no clicks while recording), so bar 1
// starts on your first note; ticked, one bar of clicks counts you in and keeps the bar lines. Left Shift (tapped alone) starts and stops.
// The last take is kept in the browser only (desk-piano-recording, BROWSER_ONLY in fileSync.js).
const TAKE_KEY = 'desk-piano-recording';
const AHEAD = 1.5; // seconds of clicks / playback notes queued ahead in the audio engine

function loadTake() {
  try {
    const t = JSON.parse(localStorage.getItem(TAKE_KEY));
    if (t && Array.isArray(t.notes)) return t;
  } catch { /* storage blocked or corrupt */ }
  return null;
}

export default function RecordMode({ piano }) {
  const [take, setTake] = useState(loadTake); // { bpm, notes: [{ semitone, oct, start, end }] in beats }
  const [bpm, setBpm] = useState(take?.bpm ?? 85);
  const [metronome, setMetronome] = useState(false); // off: no clicks while recording (the user, 2026-11-26)
  const [state, setState] = useState('idle'); // idle | recording | playing
  const [count, setCount] = useState(0); // notes so far, while recording
  const [copied, setCopied] = useState(false);
  const rec = useRef(null);
  const pianoRef = useRef(piano);
  pianoRef.current = piano;

  // perf ms ↔ beats of the take being recorded
  const beatAt = (r, ms) => (ms - r.t0) / 1000 / r.spb;

  function startRecording() {
    stopPlayback();
    const spb = 60 / bpm;
    const lead = 0.15; // seconds before the first click
    const r = { spb, notes: [], open: [], metronome, t0: null, clickBeat: -BAR, audio0: null, timer: null };
    if (metronome) {
      // beat 0 = the start of bar 1, after one bar of count-in clicks
      r.audio0 = engine.now() + lead + BAR * spb;
      r.t0 = performance.now() + (lead + BAR * spb) * 1000;
    }
    r.timer = setInterval(() => poll(r), 20);
    rec.current = r;
    setCount(0);
    setCopied(false);
    setState('recording');
    piano.setStatus('RECORDING');
    poll(r);
  }

  // queue metronome clicks just in time, and close notes whose keys were let go
  function poll(r) {
    if (r.metronome) {
      const until = engine.now() + AHEAD;
      while (r.audio0 + r.clickBeat * r.spb < until) {
        engine.click(r.audio0 + r.clickBeat * r.spb, ((r.clickBeat % BAR) + BAR) % BAR === 0);
        r.clickBeat++;
      }
    }
    if (!r.open.length) return;
    const held = pianoRef.current.getHeld();
    const now = performance.now();
    r.open = r.open.filter(n => {
      const still = held.some(h => h.semitone === n.semitone && h.octave === n.octave);
      if (!still) n.end = beatAt(r, now);
      return still;
    });
  }

  const onNote = useRef();
  onNote.current = e => {
    const r = rec.current;
    if (!r) return;
    const now = performance.now();
    if (r.t0 === null) r.t0 = now; // no metronome: bar 1 starts on the first note
    const n = { semitone: e.semitone, octave: e.octave, oct: e.octave - 4, start: beatAt(r, now), end: null };
    r.notes.push(n);
    r.open.push(n);
    setCount(c => c + 1);
  };
  useEffect(() => piano.subscribe(e => onNote.current(e)), [piano.subscribe]);

  function stopRecording() {
    const r = rec.current;
    if (!r) return;
    clearInterval(r.timer);
    engine.cancelScheduled();
    const now = performance.now();
    for (const n of r.open) n.end = beatAt(r, now);
    rec.current = null;
    setState('idle');
    piano.setStatus(null);
    if (!r.notes.length) return;
    // drop whole empty bars before the first note (a late start after the count-in)
    const shift = Math.max(0, Math.floor(Math.min(...r.notes.map(n => n.start)) / BAR)) * BAR;
    const notes = r.notes.map(n => ({ semitone: n.semitone, oct: n.oct, start: n.start - shift, end: n.end - shift }));
    const next = { bpm, notes };
    setTake(next);
    try { localStorage.setItem(TAKE_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  }

  // hear the snapped version back
  const play = useRef(null);
  function startPlayback() {
    if (!events.length) return;
    const spb = 60 / take.bpm;
    const p = { audio0: engine.now() + 0.1, next: 0, spb };
    p.timer = setInterval(() => {
      const until = engine.now() + AHEAD;
      while (p.next < events.length && p.audio0 + events[p.next].start * spb < until) {
        const e = events[p.next++];
        for (const n of e.notes) engine.playNote(frequency(4 + n.oct, n.semitone, piano.transpose), piano.instrumentId, p.audio0 + e.start * spb, e.beats * spb * 0.95);
      }
      const last = events.at(-1);
      if (p.next >= events.length && engine.now() > p.audio0 + (last.start + last.beats) * spb) stopPlayback();
    }, 50);
    play.current = p;
    setState('playing');
  }
  function stopPlayback() {
    if (!play.current) return;
    clearInterval(play.current.timer);
    play.current = null;
    engine.cancelScheduled();
    setState('idle');
  }

  const toggle = useRef();
  toggle.current = () => (state === 'recording' ? stopRecording() : state === 'idle' ? startRecording() : stopPlayback());
  useEffect(() => piano.onStartStop(() => toggle.current()), []);
  useEffect(() => () => {
    if (rec.current) clearInterval(rec.current.timer);
    if (play.current) clearInterval(play.current.timer);
    engine.cancelScheduled();
    pianoRef.current.setStatus(null);
  }, []);
  useEffect(() => piano.lockTranspose(), []);

  // a chord = keys pressed within 80 ms of each other
  const events = take ? quantize(take.notes, 0.5, { chordBeats: 0.08 * take.bpm / 60 }) : [];
  const pattern = events.length ? toPattern(events) : '';
  const rows = events.length ? toStaffRows(events) : [];
  const bars = events.length ? barLines(events) : [];

  async function copy() {
    try {
      await navigator.clipboard.writeText(pattern);
      setCopied(true);
    } catch { setCopied(false); }
  }

  return (
    <div className="record">
      <h2>Record</h2>
      <p className="song-note">
        Press <b>Record</b>, play your tune on the keys, then press <b>Stop</b>. You'll see it as sheet music (4/4, snapped to
        eighth notes), with the swaras (Sa = C), and a song pattern to copy and paste to Claude. Left <kbd>Shift</kbd> also starts and stops.
      </p>
      <div className="song-option">
        <span className="option-label">Tempo</span>
        <input type="number" min={40} max={200} value={bpm} disabled={state !== 'idle'} onChange={e => setBpm(Math.min(200, Math.max(40, Number(e.target.value) || 85)))} /> BPM
        <label className="record-check">
          <input type="checkbox" checked={metronome} disabled={state !== 'idle'} onChange={e => setMetronome(e.target.checked)} /> Metronome (one bar to count you in)
        </label>
      </div>
      <div className="song-option">
        {state === 'recording'
          ? <button className="primary record-btn on" onClick={stopRecording}>■ Stop</button>
          : <button className="primary record-btn" disabled={state !== 'idle'} onClick={startRecording}>● Record</button>}
        {state === 'recording' && <span className="song-note">Recording… {count} {count === 1 ? 'note' : 'notes'}</span>}
        {state !== 'recording' && events.length > 0 && (
          state === 'playing'
            ? <button onClick={stopPlayback}>■ Stop playing</button>
            : <button onClick={startPlayback}>▶ Play it back</button>
        )}
      </div>

      {state !== 'recording' && events.length > 0 && (
        <>
          <h3>Sheet music <span className="song-note">({take.bpm} BPM, 4/4)</span></h3>
          <div className="record-staff">
            {rows.map((row, i) => (
              <Staff key={i} time={i === 0 ? [4, 4] : null} items={row.items} scale={1.25} caption={`Bars ${i * 4 + 1}–${i * 4 + Math.ceil(row.items.filter(it => it.bar).length)}`} />
            ))}
          </div>
          <h3>Notes and swaras</h3>
          <table className="record-bars">
            <tbody>
              {bars.map(b => (
                <tr key={b.bar}><td>{b.bar}</td><td>{b.notes || '(rest)'}</td><td>{b.swaras}</td></tr>
              ))}
            </tbody>
          </table>
          <h3>Song pattern</h3>
          <textarea className="record-pattern" readOnly value={pattern} rows={Math.min(10, pattern.split('\n').length + 1)} onFocus={e => e.target.select()} />
          <div className="song-option">
            <button onClick={copy}>📋 Copy</button>
            {copied && <span className="song-note">Copied. Paste it to Claude with where it should go.</span>}
          </div>
        </>
      )}
      {state === 'idle' && !events.length && <p className="song-note">Nothing recorded yet.</p>}
    </div>
  );
}
