// reel.html: runs in the hidden Chrome the dev server starts for a background reel
// (server/reelJobs.js). It makes the reel with makeVideo, as the app's dialog did, and reports
// its progress to /__reel/progress. It never loads the app, so it can't touch saved progress.
import { engine } from '../audio/engine.js';
import { makeVideo } from './record.js';

const id = new URLSearchParams(location.search).get('job');
const send = body => fetch(`/__reel/progress?id=${id}`, { method: 'POST', body: JSON.stringify(body) }).catch(() => {});

async function run() {
  const res = await fetch(`/__reel/job?id=${id}`);
  if (!res.ok) throw new Error('The reel job was not found');
  const { song, speed, base, instrumentId, transpose, effects } = await res.json();
  for (const [name, value] of Object.entries(effects ?? {})) engine.set(name, value);
  await engine.prepare(instrumentId); // a sampled voice's notes, before any of them is due
  let sent = 0;
  const saved = await makeVideo({
    song, speed, base, instrumentId, transpose, reel: true, tag: `reel${id}`,
    canvas: document.getElementById('reel'),
    onProgress: (progress, stage) => {
      const now = performance.now();
      if (now - sent < 400 && progress < 1) return; // a few updates a second is plenty
      sent = now;
      send({ stage: stage === 'drawing' && progress >= 1 ? 'saving' : stage, progress });
    },
  });
  await send({ stage: 'done', progress: 1, file: saved.file, caption: saved.caption });
}

run().catch(e => send({ stage: 'error', error: e.message ?? String(e) }));
