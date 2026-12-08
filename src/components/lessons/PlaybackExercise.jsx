import { useEffect, useRef, useState } from 'react';
import { engine } from '../../audio/engine.js';
import { LAYOUTS } from '../../data/keymap.js';
import { frequency } from '../../audio/pitch.js';
import { pushPress, matchesPattern } from '../../eartraining/playback.js';
import RichText from './RichText.jsx';
import { useListenTiming } from './ListenTiming.jsx';
import { Slope } from './ChoiceExercise.jsx';

// Play it back (Ear Training): the app plays a pattern, you play keys until your last notes
// are that pattern, in order. Nothing shows until then: the names, the graph and the staff come all
// at once, with a tick and Next (the user, 2026-11-23; one by one was tried again on 2026-11-30, with
// matchedPrefix from playback.js, and dropped the same day). No mistakes are counted
// (the user, 2026-11-17). B = Hear again, N = Next. The pattern shows as a graph only (a staff
// was tried 2026-11-26 to 11-28, alone, beside the graph, and shown from the start; the user,
// 2026-11-28: the graph alone; on 11-29 back to the plain 12-line graph, after trying wider and
// taller ones, 8 lines, spacing by slope 1 and even spacing; with the staff on its right again).
// A One by one checkbox and twinkling dots were added and removed on 2026-12-01 (the user:
// one by one defeats the purpose of ear training).
// No staff any more, the graph alone (the user, 2026-12-01).
// exercise = { type: 'playback', make: () => [{ prompt, play: notes, swaras: names }] }

export default function PlaybackExercise({ exercise, piano, onProgress, onComplete }) {
  const [questions] = useState(() => exercise.make());
  const [baseOctave] = useState(piano?.octave ?? 4);
  const [index, setIndex] = useState(0);
  const [played, setPlayed] = useState([]); // the latest presses, at most as many as the pattern
  const q = questions[index];
  const total = questions.length;
  const right = matchesPattern(played, q.play);
  // the octave this question sounds and is played in: All Twelve Keys moves it up one for roots below C
  const qOctave = baseOctave + (q.octave ?? 0);
  const timing = useListenTiming(q.rhythm, q.fast); // random Beat and Last note, new for every question (Fast: gap 0.3 to 0.4 s)

  useEffect(() => { onProgress(`${index + 1}/${total}`); }, [index]);

  const [playing, setPlaying] = useState(false); // for the button: ⏹ Stop while it sounds
  const playingTimer = useRef(null);
  const playingUntil = useRef(0); // audio time the pattern finishes sounding
  function listen() {
    engine.cancelScheduled();
    playingUntil.current = 0;
    const at = timing.starts(q.play.length);
    const start = engine.now() + 0.05;
    q.play.forEach((n, i) => {
      const len = i === q.play.length - 1 ? timing.hold : Math.min(timing.rhythmOn ? 2 : 0.8, timing.gap(i) * 0.9);
      engine.playNote(frequency(qOctave + n.oct, n.semitone, 0), piano.instrumentId, start + at[i], len);
      playingUntil.current = Math.max(playingUntil.current, start + at[i] + len);
    });
    sounding();
  }
  function stopped() {
    clearTimeout(playingTimer.current);
    playingUntil.current = 0;
    setPlaying(false);
  }
  // after scheduling: show Stop until the last note has finished
  function sounding() {
    clearTimeout(playingTimer.current);
    setPlaying(true);
    playingTimer.current = setTimeout(stopped, Math.max(0, playingUntil.current - engine.now()) * 1000);
  }
  // B / Hear again: stops the pattern if it is still playing, otherwise plays it again (the user, 2026-11-26)
  function hearAgain() {
    if (engine.now() < playingUntil.current) {
      engine.cancelScheduled();
      stopped();
    } else listen();
  }
  // each new question draws a new random Beat and Last note (the user, 2026-11-26); the
  // delayed listen goes through a ref so it plays with them, not the last question's
  const listenRef = useRef(listen);
  listenRef.current = listen;
  useEffect(() => {
    if (index > 0) timing.shuffle();
    const t = setTimeout(() => listenRef.current(), index === 0 ? 300 : 500);
    return () => clearTimeout(t);
  }, [index]);
  useEffect(() => () => { engine.cancelScheduled(); clearTimeout(playingTimer.current); }, []);
  useEffect(() => piano.lockTranspose(), []);
  // All Twelve Keys: the scale's keys light up, from the root to the upper root only (the user, 2026-12-08)
  useEffect(() => {
    if (q.layout === undefined) return;
    piano.setLayout(q.layout); // the scale's layout, as in the Scales tab
    piano.setOctave(qOctave); // 5 for roots below C, so they sound in the right octave
  }, [index]);
  useEffect(() => () => { if (q.layout !== undefined) { piano.setLayout(null); piano.setOctave(baseOctave); } }, []);
  useEffect(() => {
    if (!q.scaleKeys) return;
    piano.setHighlight({ targets: (LAYOUTS[piano.layout] ?? LAYOUTS[0]).filter(k => q.scaleKeys.includes(k.semitone) && (q.tonic === undefined || (12 * k.octaveUp + k.semitone >= q.tonic && 12 * k.octaveUp + k.semitone <= q.tonic + 12))).map(k => k.code), wrong: null });
    return () => piano.setHighlight(null);
  }, [index, piano.layout]);

  // every key you play goes into the listening window; wrong keys just sound
  const onNoteRef = useRef();
  onNoteRef.current = e => {
    if (right) return;
    setPlayed(p => {
      // two presses can land before a render: don't push past a finished pattern
      if (matchesPattern(p, q.play)) return p;
      return pushPress(p, { semitone: e.semitone, oct: e.octave - qOctave }, q.play.length);
    });
  };
  useEffect(() => piano.subscribe(e => onNoteRef.current(e)), [piano.subscribe]);

  function next() {
    engine.cancelScheduled();
    stopped();
    if (index + 1 >= total) {
      onComplete({ stars: 0, detail: `${total} patterns played back` });
      return;
    }
    setPlayed([]);
    setIndex(index + 1);
  }

  const onKeyRef = useRef();
  onKeyRef.current = e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return;
    if (e.code === 'KeyB') { e.preventDefault(); hearAgain(); }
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
      <div className="playback-slots">
        {right && '✔ '}
        {/* Q and A patterns (split): a gap between the question and the answer */}
        {q.swaras.map((s, i) => <b key={i} className={q.split && i === q.split ? 'qa-answer' : undefined}>{right || i === 0 ? s : '?'}</b>)}
      </div>
      {/* the first swara's name always shows (the user, 2026-11-28). Once it's right: the graph,
          spaced by the timing it was played with, its rows widened past one octave if needed,
          centred (the staff that sat on its right was removed, the user 2026-12-01) */}
      <div className="playback-answer graph-only">
        {right && (() => {
          const pitches = q.play.map(n => n.semitone + 12 * n.oct);
          return <>
            <div className="slope-option playback-graph">
              <Slope pitches={pitches} starts={timing.starts(q.play.length)} labels={q.swaras} near
                range={[Math.min(0, ...pitches), Math.max(11, ...pitches)]} />
            </div>
          </>;
        })()}
      </div>
      <div className="exercise-hint">{right ? (q.kind ? `Right! ${q.kind}.` : 'Right!') : 'Play the swaras on the keys. Take as many tries as you like.'}</div>
      <div className="exercise-actions">
        <button className="hear-btn" onClick={hearAgain}>
          {/* both labels take the same cell, so the button keeps the wider one's width */}
          <span className="hear-label"><span className={playing ? 'off' : ''}>🔊 Hear again</span><span className={playing ? '' : 'off'}>⏹ Stop</span></span> <kbd>B</kbd>
        </button>
        {right && <button className="primary" onClick={next}>Next <kbd>N</kbd></button>}
        {timing.sliders}
        <span className="counter">{index + 1} / {total}</span>
      </div>
      <div className="progress"><div className="progress-bar" style={{ width: `${((index + (right ? 1 : 0)) / total) * 100}%` }} /></div>
    </div>
  );
}
