import { useEffect, useState } from 'react';
import { UNITS, LESSONS } from '../../lessons/curriculum.js';
import { loadProgress, saveProgress } from '../../lessons/progress.js';
import Course from './Course.jsx';
import { SHEET_UNITS, SHEET_LESSONS } from '../../sheet/curriculum.js';
import { SCALE_UNITS, SCALE_LESSONS } from '../../scales/curriculum.js';
import { EAR_UNITS, EAR_LESSONS } from '../../eartraining/curriculum.js';
import SongsMode from '../songs/SongsMode.jsx';
import RelaxMode from '../songs/RelaxMode.jsx';
import ReelDownloads from '../songs/ReelDownloads.jsx';
import ImprovMode from '../improv/ImprovMode.jsx';

const CARNATIC_MODE_KEY = 'desk-piano-carnatic-mode';
const TAB_KEY = 'desk-piano-tab';
// The Identify Notes tab was removed 2026-11-17 (Ear Training covers it); src/identify is kept, unused
// The Record tab was removed 2026-12-04 (src/record/transcribe.js stays: the sheet music uses toStaffRows)
// Improv: free play in a chosen scale (the user, 2026-12-08), shown as the Experiment tab since 2026-12-09
const TABS = ['carnatic', 'lessons', 'scales', 'improv', 'ear', 'western', 'decoded', 'sheet'];

export default function Lessons({ piano }) {
  const [progress, setProgress] = useState(loadProgress);
  const [tab, setTab] = useState(() => {
    try {
      const saved = localStorage.getItem(TAB_KEY);
      if (saved === 'identify') return 'ear';
      return TABS.includes(saved) ? saved : 'carnatic';
    } catch { return 'carnatic'; }
  });
  useEffect(() => {
    try { localStorage.setItem(TAB_KEY, tab); } catch { /* storage blocked */ }
  }, [tab]);
  // The Carnatic tab has two ways in: Relax (no scores) or Practice (stars, locks)
  const [carnaticMode, setCarnaticMode] = useState(() => {
    try { return localStorage.getItem(CARNATIC_MODE_KEY) === 'practice' ? 'practice' : 'relax'; } catch { return 'relax'; }
  });
  function pickCarnaticMode(mode) {
    setCarnaticMode(mode);
    try { localStorage.setItem(CARNATIC_MODE_KEY, mode); } catch { /* storage blocked */ }
  }

  function update(next) {
    setProgress(next);
    saveProgress(next);
  }

  // Shown by Relax and Practice among their own settings
  const modeSwitch = (
    <div className="song-option">
      <span className="option-label">Mode</span>
      {[['relax', 'Relax 🌿'], ['practice', 'Practice ★']].map(([mode, label]) => (
        <button key={mode} className={carnaticMode === mode ? 'active' : ''} onClick={() => pickCarnaticMode(mode)}>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="panel learn">
      <div className="learn-tabs">
        <button className={tab === 'carnatic' ? 'active' : ''} onClick={() => setTab('carnatic')}>Carnatic 🪕</button>
        <button className={tab === 'lessons' ? 'active' : ''} onClick={() => setTab('lessons')}>Lessons 📚</button>
        <button className={tab === 'scales' ? 'active' : ''} onClick={() => setTab('scales')}>Scales 🎹</button>
        <button className={tab === 'improv' ? 'active' : ''} onClick={() => setTab('improv')}>Experiment 🎶</button>
        <button className={tab === 'ear' ? 'active' : ''} onClick={() => setTab('ear')}>Ear Training 🎧</button>
        <button className={tab === 'western' ? 'active' : ''} onClick={() => setTab('western')}>Western Music 🎵</button>
        <button className={tab === 'decoded' ? 'active' : ''} onClick={() => setTab('decoded')}>Decoded Songs 🎼</button>
        <button className={tab === 'sheet' ? 'active' : ''} onClick={() => setTab('sheet')}>Sheet Reading 📜</button>
      </div>
      {tab === 'carnatic' && carnaticMode === 'relax' ? <RelaxMode piano={piano} modeSwitch={modeSwitch} /> : tab === 'western' || tab === 'decoded' || tab === 'carnatic' ? <SongsMode key={tab} kind={tab} piano={piano} modeSwitch={tab === 'carnatic' ? modeSwitch : null} /> : (
      tab === 'improv'
        ? <ImprovMode piano={piano} />
        : tab === 'ear'
        ? <Course key="ear" storageKey="desk-piano-open-ear-lesson" title="Ear training" units={EAR_UNITS} lessons={EAR_LESSONS} progress={progress} update={update} piano={piano} />
        : tab === 'scales'
        ? <Course key="scales" storageKey="desk-piano-open-scales-lesson" title="Scales" units={SCALE_UNITS} lessons={SCALE_LESSONS} progress={progress} update={update} piano={piano} />
        : tab === 'sheet'
        ? <Course key="sheet" storageKey="desk-piano-open-sheet-lesson" title="Sheet reading" units={SHEET_UNITS} lessons={SHEET_LESSONS} progress={progress} update={update} piano={piano} />
        : <Course key="lessons" storageKey="desk-piano-open-lesson" units={UNITS} lessons={LESSONS} progress={progress} update={update} piano={piano} />
      )}
      {/* background reels, on every tab (the user, 2026-12-04) */}
      <ReelDownloads />
    </div>
  );
}
