// Background reels (the user, 2026-12-04: making a reel shouldn't stop piano practice).
// The app POSTs the song and its sound settings to /__reel/start; the dev server opens reel.html
// in a hidden (headless) Chrome, muted and at low priority, which makes the reel through /__video
// exactly as the app's dialog did, and reports its progress back here. The app polls /__reel/list
// and shows each job in a small corner card, like Chrome's downloads.
//   POST /__reel/start     { song, speed, base, instrumentId, transpose, effects } → { id }
//   GET  /__reel/job?id    the page reads what to make
//   POST /__reel/progress?id { stage, progress, file, caption, error }  from the page
//   GET  /__reel/list      every job: { id, title, stage, progress, file, caption, error }
//   POST /__reel/cancel?id, /__reel/dismiss?id
//   POST /__reel/reveal?id  opens the finished reel's folder in the file manager, the reel selected
//                           (the user, 2026-12-15: a Show in folder button on the card)
// Stages: starting, recording, drawing, saving, done, error, cancelled.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';

const CHROME = 'google-chrome';
const FINISHED = new Set(['done', 'error', 'cancelled']);

// Show a file in the desktop's file manager with it selected (FileManager1 over D-Bus, which GNOME's
// Files answers); if that fails, just open its folder.
function revealInFolder(file) {
  const uri = `file://${file.split(path.sep).map(encodeURIComponent).join('/')}`;
  const dbus = spawn('gdbus', ['call', '--session', '--dest', 'org.freedesktop.FileManager1',
    '--object-path', '/org/freedesktop/FileManager1', '--method', 'org.freedesktop.FileManager1.ShowItems',
    `['${uri}']`, ''], { stdio: 'ignore' });
  const fallback = () => spawn('xdg-open', [path.dirname(file)], { stdio: 'ignore', detached: true }).unref();
  dbus.on('error', fallback);
  dbus.on('exit', code => { if (code !== 0) fallback(); });
}

export function reelJobs(server, { cancelTagged }) {
  const jobs = new Map();
  let nextId = 1;

  const view = j => ({ id: j.id, title: j.title, stage: j.stage, progress: j.progress, file: j.file, caption: j.caption, error: j.error });
  const stopChrome = j => {
    if (j.chrome && j.chrome.exitCode === null) j.chrome.kill('SIGKILL');
  };

  function launch(job) {
    const port = server.httpServer?.address()?.port ?? 5173;
    const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'desk-piano-reel-'));
    job.profile = profile;
    const args = ['-n', '10', CHROME,
      '--headless=new', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
      '--no-first-run', '--no-default-browser-check', '--disable-extensions',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
      `--user-data-dir=${profile}`, '--window-size=1080,1920',
      `http://localhost:${port}/reel.html?job=${job.id}`];
    const chrome = spawn('nice', args, { stdio: 'ignore' });
    job.chrome = chrome;
    chrome.on('error', e => { job.stage = 'error'; job.error = `Couldn't start Chrome: ${e.message}`; });
    chrome.on('close', () => {
      // Chrome's helpers can still be writing to the profile as it closes: retry, and never let a
      // failed cleanup throw here, since that would take the whole dev server down (2026-12-05)
      fs.promises.rm(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 }).catch(() => {});
      if (!FINISHED.has(job.stage)) {
        job.stage = 'error';
        job.error = 'The hidden Chrome stopped before the reel was finished';
        cancelTagged(`reel${job.id}`);
      }
    });
  }

  const readJson = req => new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', c => { raw += c; });
    req.on('end', () => { try { resolve(JSON.parse(raw || '{}')); } catch (e) { reject(e); } });
  });

  return async (req, res) => {
    const reply = (status, body) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(body));
    };
    const url = new URL(req.url, 'http://x');
    const step = url.pathname.replace(/^\//, '');
    const job = jobs.get(url.searchParams.get('id'));
    try {
      if (step === 'list' && req.method === 'GET') return reply(200, [...jobs.values()].map(view));
      if (step === 'job' && req.method === 'GET') {
        if (!job) return reply(404, { error: 'No such reel job' });
        return reply(200, job.input);
      }
      if (req.method !== 'POST') return reply(405, { error: 'POST only' });

      if (step === 'start') {
        const input = await readJson(req);
        if (!input.song?.events) return reply(400, { error: 'No song' });
        const id = String(nextId++);
        const created = { id, title: input.song.version ? `${input.song.title} (${input.song.version} Version)` : input.song.title, stage: 'starting', progress: 0, file: null, caption: null, error: null, input };
        jobs.set(id, created);
        launch(created);
        return reply(200, { id });
      }
      if (!job) return reply(404, { error: 'No such reel job' });
      if (step === 'progress') {
        const p = await readJson(req);
        if (FINISHED.has(job.stage)) return reply(200, { ok: true }); // cancelled meanwhile
        Object.assign(job, {
          stage: p.stage ?? job.stage, progress: p.progress ?? job.progress,
          file: p.file ?? job.file, caption: p.caption ?? job.caption, error: p.error ?? job.error,
        });
        if (FINISHED.has(job.stage)) setTimeout(() => stopChrome(job), 500);
        return reply(200, { ok: true });
      }
      if (step === 'cancel') {
        if (!FINISHED.has(job.stage)) job.stage = 'cancelled';
        stopChrome(job);
        cancelTagged(`reel${job.id}`);
        return reply(200, { ok: true });
      }
      if (step === 'reveal') {
        if (job.stage !== 'done' || !job.file) return reply(409, { error: 'The reel is not saved yet' });
        const videos = path.resolve(server.config.root, 'videos');
        const file = path.resolve(server.config.root, job.file);
        if (!file.startsWith(videos + path.sep) || !fs.existsSync(file)) return reply(404, { error: 'The reel file is gone' });
        revealInFolder(file);
        return reply(200, { ok: true });
      }
      if (step === 'dismiss') {
        if (!FINISHED.has(job.stage)) return reply(409, { error: 'Still running: cancel it first' });
        jobs.delete(job.id);
        return reply(200, { ok: true });
      }
      return reply(404, { error: `Unknown step ${step}` });
    } catch (e) {
      return reply(500, { error: String(e.message ?? e) });
    }
  };
}
