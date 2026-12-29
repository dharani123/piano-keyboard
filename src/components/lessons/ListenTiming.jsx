import { useState } from 'react';

// How listening exercises space their notes, set by the player with sliders and shared by
// every exercise that plays notes one after the other (choice, step and ear exercises):
//   gap  = seconds from one note's start to the next, the same between every pair
//   hold = seconds the last note rings
// (Until 2026-11-12 there was one slider per gap: 1→2, 2→3, ...) Every exercise opens with random
// values (the user's choice), so nothing is saved; Reset brings back the defaults, and Random
// and Reset change every slider shown.
// Random values follow a bell curve (Gaussian) around the default, `spread` = its standard
// deviation, so most land near it (since 2026-11-13; before, any value in the range was as likely).
const GAP = { min: 0.2, max: 1.2, initial: 0.5, spread: 0.15 };
const HOLD = { min: 0.1, max: 3, initial: 1, spread: 0.3 };
const STEP = 0.05;
// With a rhythm the slider is in BPM, beats a minute (the user, 2026-12-14; before, a Beat slider in
// seconds). The beat is still kept in seconds (60 / BPM); a random beat is rounded to 5 BPM.
// Capped at 100 BPM (the user, 2026-12-22, after 80 the same day; 120 from 2026-12-15, before that
// 240, then 100 for a moment): the slider, Random and Reset.
const BPM = { min: 40, max: 100, step: 5 };
// Play it back's random Beat never goes below this (the user, 2026-12-09, practising All Twelve
// Keys: start slow, lower it bit by bit later): the BPM cap, 0.6 s at 100 BPM.
const BEAT_FLOOR = 60 / BPM.max;
const BEAT = { ...GAP, low: BEAT_FLOOR };
const BEAT_RESET = Math.max(GAP.initial, 60 / BPM.max);
const toBpm = sec => Math.round(60 / sec / BPM.step) * BPM.step;
const randomBeat = () => 60 / toBpm(random(BEAT));

// standard normal sample (Box-Muller)
const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

// a Gaussian value around `initial`, redrawn until it fits the slider (or `low` to `high`), snapped to its step
const random = ({ min, max, initial, spread, low = min, high = max }) => {
  let v;
  do v = Number((min + Math.round((initial + normal() * spread - min) / STEP) * STEP).toFixed(2));
  while (v < low || v > high);
  return v;
};

// Fresh random values when an exercise opens. Done in the initial state, not an effect, so
// the first notes an exercise plays already use them.
const randomStart = beat => ({ gap: beat ? randomBeat() : random(GAP), hold: random(HOLD) });

function BpmSlider({ value, onChange }) {
  const bpm = toBpm(value);
  return (
    <label className="gap-slider" title="Speed: beats a minute">
      BPM
      <input type="range" min={BPM.min} max={BPM.max} step={BPM.step} value={bpm}
        onChange={e => onChange(60 / Number(e.target.value))} onPointerUp={e => e.currentTarget.blur()} />
      <span className="gap-value">{bpm}</span>
    </label>
  );
}

function Slider({ label, title, range, value, onChange }) {
  return (
    <label className="gap-slider" title={title}>
      {label}
      {/* let go of focus after a drag, so B and the piano keys keep working */}
      <input type="range" min={range.min} max={range.max} step={STEP} value={value}
        onChange={e => onChange(Number(e.target.value))} onPointerUp={e => e.currentTarget.blur()} />
      <span className="gap-value">{value.toFixed(2)} s</span>
    </label>
  );
}

// The Gap slider spaces the notes evenly. With `rhythm` (each note's start in beats, Play it back)
// it is the length of a beat instead, and a Rhythm checkbox, on at first, can turn that off.
// (Vary gaps, a random length for each gap, was removed on 2026-11-25: most music has a rhythm.)
// (Play it back's Fast mode, random gaps of 0.3 to 0.4 s, was removed on 2026-12-08, the user.)
// Returns { gap(i), starts(n), hold, sliders, rhythmOn, shuffle() }: gap(i) = seconds after note i (0-based),
// starts(n) = each note's start offset in seconds, sliders = the controls to render.
export function useListenTiming(rhythm = null) {
  const [initial] = useState(() => randomStart(!!rhythm));
  const drawGap = () => (rhythm ? randomBeat() : random(GAP));
  const [gapValue, setGap] = useState(initial.gap);
  const [hold, setHold] = useState(initial.hold);
  const [rhythmOn, setRhythmOn] = useState(true);
  const beats = rhythmOn ? rhythm : null;
  const gap = i => (beats ? (beats[i + 1] - beats[i]) * gapValue : gapValue);
  const starts = n => Array.from({ length: n }, (_, i) => (beats ? beats[i] : i) * gapValue);

  const randomise = e => {
    setGap(drawGap());
    setHold(random(HOLD));
    e.currentTarget.blur();
  };
  const reset = e => {
    setGap(rhythm ? BEAT_RESET : GAP.initial);
    setHold(HOLD.initial);
    e.currentTarget.blur();
  };

  const sliders = (
    <span className="listen-timing">
      {beats
        ? <BpmSlider value={gapValue} onChange={setGap} />
        : <Slider label="Gap" title="Time between the notes" range={GAP} value={Number(gapValue.toFixed(2))} onChange={setGap} />}
      {rhythm && (
        <label className="gap-slider" title="Play the swaras in a rhythm; off spaces them evenly">
          <input type="checkbox" checked={rhythmOn} onChange={e => { setRhythmOn(e.target.checked); e.currentTarget.blur(); }} /> Rhythm
        </label>
      )}
      <Slider label="Last note" title="How long the last note rings" range={HOLD} value={hold} onChange={setHold} />
      <button type="button" className="listen-random" onClick={randomise} title="Give both sliders a random value">Random</button>
      <button type="button" className="listen-reset" onClick={reset} title={`${beats ? `BPM back to ${toBpm(BEAT_RESET)}` : `Gap back to ${GAP.initial} s`}, last note to ${HOLD.initial} s`}>Reset</button>
    </span>
  );
  // new random values (Play it back draws them for every question, the user 2026-11-26)
  const shuffle = () => { setGap(drawGap()); setHold(random(HOLD)); };
  return { gap, starts, hold, sliders, rhythmOn: !!beats, shuffle };
}
