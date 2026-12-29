import { useEffect, useState } from 'react';

// Background reels (server/reelJobs.js) in a small card in the top-right corner, like Chrome's downloads
// (the user, 2026-12-04): each reel's progress, Cancel while it runs, × to clear it when done, and
// Show in folder once it is saved (2026-12-15).
// It asks the dev server every second while a reel is being made, and once on load.
const STAGES = { starting: 'Starting', recording: 'Making the sound', drawing: 'Drawing frames', saving: 'Making the MP4', done: 'Saved', error: 'Failed', cancelled: 'Cancelled' };
const RUNNING = new Set(['starting', 'recording', 'drawing', 'saving']);

async function post(url, body) {
  const res = await fetch(url, { method: 'POST', body: body && JSON.stringify(body) });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `Failed (${res.status})`);
  return json;
}

export async function startReel(input) {
  const { id } = await post('/__reel/start', input);
  window.dispatchEvent(new Event('desk-piano-reel'));
  return id;
}

export default function ReelDownloads() {
  const [jobs, setJobs] = useState([]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const kick = () => setTick(t => t + 1);
    window.addEventListener('desk-piano-reel', kick);
    return () => window.removeEventListener('desk-piano-reel', kick);
  }, []);
  const active = jobs.some(j => RUNNING.has(j.stage));
  useEffect(() => {
    let alive = true;
    let timer = 0;
    const load = async () => {
      try {
        const res = await fetch('/__reel/list');
        const list = res.ok ? await res.json() : [];
        if (!alive) return;
        setJobs(list);
        if (list.some(j => RUNNING.has(j.stage))) timer = setTimeout(load, 1000);
      } catch { /* the dev server is restarting */ }
    };
    load();
    return () => { alive = false; clearTimeout(timer); };
  }, [tick, active]);

  if (!jobs.length) return null;
  const refresh = () => setTick(t => t + 1);
  return (
    <div className="reel-downloads" onKeyDown={e => e.stopPropagation()}>
      <div className="reel-downloads-head">Reels</div>
      {jobs.map(j => (
        <div key={j.id} className={`reel-job ${j.stage}`}>
          <div className="reel-job-title">
            <span>{j.stage === 'done' ? '✅' : j.stage === 'error' ? '⚠️' : j.stage === 'cancelled' ? '⏹' : '📱'} {j.title}</span>
            {RUNNING.has(j.stage)
              ? <button title="Stop making this reel" onClick={() => post(`/__reel/cancel?id=${j.id}`).finally(refresh)}>Cancel</button>
              : <button title="Clear" onClick={() => post(`/__reel/dismiss?id=${j.id}`).finally(refresh)}>×</button>}
          </div>
          {RUNNING.has(j.stage) && <div className="progress"><div className="progress-bar" style={{ width: `${(j.progress ?? 0) * 100}%` }} /></div>}
          <div className="reel-job-status">
            {STAGES[j.stage] ?? j.stage}
            {j.stage === 'drawing' && ` · ${Math.round((j.progress ?? 0) * 100)}%`}
            {j.stage === 'done' && j.file && <> · <code>{j.file}</code></>}
            {j.stage === 'done' && j.file && (
              <button className="reel-reveal" title="Open the folder with this reel in it"
                onClick={e => { e.currentTarget.blur(); post(`/__reel/reveal?id=${j.id}`).catch(err => alert(err.message)); }}>Show in folder</button>
            )}
            {j.stage === 'error' && j.error && <> · {j.error}</>}
          </div>
        </div>
      ))}
    </div>
  );
}
