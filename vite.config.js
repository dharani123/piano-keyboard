import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { youtubeUpload } from './server/youtube.js';
import { removeSongEntry } from './server/removeSong.js';
import { shiftNoteInLibrary, cutBeats, patternInLibrary, editPatternInLibrary, stepLength, setEventLength } from './server/editNote.js';
import { reelJobs } from './server/reelJobs.js';

const PROGRESS_FILE = 'saved-progress.json';
const VIDEO_DIR = 'videos';

// GET/POST /__progress reads and writes saved-progress.json, so practice
// progress lives in the repo and follows a commit to another laptop.
function progressFile() {
  return {
    name: 'progress-file',
    configureServer(server) {
      const file = path.resolve(server.config.root, PROGRESS_FILE);
      server.middlewares.use('/__progress', (req, res) => {
        if (req.method === 'GET') {
          res.setHeader('Content-Type', 'application/json');
          res.end(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '{}');
          return;
        }
        if (req.method === 'POST') {
          let body = '';
          req.on('data', chunk => { body += chunk; });
          req.on('end', () => {
            try {
              fs.writeFileSync(file, JSON.stringify(JSON.parse(body), null, 2) + '\n');
              res.statusCode = 204;
            } catch {
              res.statusCode = 400;
            }
            res.end();
          });
          return;
        }
        res.statusCode = 405;
        res.end();
      });
    },
  };
}

// /__video saves a song's falling-notes video (src/video/record.js) as an MP4 with ffmpeg
// (H.264 + AAC, which YouTube and Instagram take as is). In three steps:
//   POST /__video/begin?name=slug&fps&duration[&reel=1]  body: the song's sound (WAV),
//     starting with the picture. Starts ffmpeg. Replies { id }.
//   POST /__video/frames?id  body: JPEG frames one after another, in order.
//   POST /__video/end?id  finishes the MP4 and replies { file, info, caption }.
//   (POST /__video/cancel?id stops and deletes it.)
// Saved as videos/<slug>/<slug>.mp4 with the YouTube title and description (X-Video-Info,
// URI-encoded) in <slug>.txt. Never overwrites a video: a second one becomes <slug>-2.mp4 and so on.
// With reel=1 it is the Instagram reel, <slug>_reel.mp4 (then <slug>_reel-2.mp4) in the same
// folder; no <slug>.txt is written for it, and its X-Reel-Caption header is saved as
// instagram_reel_text.txt, replacing the last one.
function videoFiles() {
  return {
    name: 'video-files',
    configureServer(server) {
      const dir = path.resolve(server.config.root, VIDEO_DIR);
      const jobs = new Map();
      let nextId = 1;
      const header = (req, name) => { try { return req.headers[name] && decodeURIComponent(req.headers[name]); } catch { return null; } };
      // Background reels (server/reelJobs.js): a hidden Chrome makes the reel through /__video below
      const cancelTagged = tag => {
        for (const [id, job] of jobs) {
          if (job.tag !== tag) continue;
          jobs.delete(id);
          job.ff.kill('SIGKILL');
          job.done.then(() => fs.rmSync(path.join(job.folder, job.file), { force: true }));
        }
      };
      server.middlewares.use('/__reel', reelJobs(server, { cancelTagged }));
      server.middlewares.use('/__video', (req, res) => {
        const reply = (status, body) => {
          res.statusCode = status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(body));
        };
        if (req.method !== 'POST') return reply(405, { error: 'POST only' });
        const url = new URL(req.url, 'http://x');
        const step = url.pathname.replace(/^\//, '');
        const q = url.searchParams;

        if (step === 'begin') {
          const name = (q.get('name') || 'song').replace(/[^a-z0-9-]/gi, '') || 'song';
          const reel = q.get('reel') === '1';
          const fps = Number(q.get('fps')) || 60;
          const duration = Number(q.get('duration')) || 0;
          const chunks = [];
          req.on('data', c => chunks.push(c));
          req.on('end', () => {
            const folder = path.join(dir, name);
            fs.mkdirSync(folder, { recursive: true });
            const base = reel ? `${name}_reel` : name;
            let file = `${base}.mp4`;
            for (let i = 2; fs.existsSync(path.join(folder, file)); i++) file = `${base}-${i}.mp4`;
            const audio = path.join(folder, `.${file}.wav`);
            fs.writeFileSync(audio, Buffer.concat(chunks));
            const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error',
              '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
              '-i', audio,
              '-map', '0:v', '-map', '1:a', ...(duration ? ['-t', String(duration)] : []),
              '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-r', String(fps),
              '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', path.join(folder, file)]);
            const job = { ff, folder, file, name, reel, audio, err: '', done: null, tag: q.get('tag'),
              info: header(req, 'x-video-info'), caption: reel ? header(req, 'x-reel-caption') : null };
            job.done = new Promise(resolve => ff.on('close', code => { fs.rmSync(audio, { force: true }); resolve(code); }));
            ff.stderr.on('data', d => { job.err += d; });
            ff.stdin.on('error', () => { /* ffmpeg stopped early; its exit code tells */ });
            ff.on('error', e => { job.err += e.message; });
            const id = String(nextId++);
            jobs.set(id, job);
            reply(200, { id });
          });
          return;
        }

        const id = q.get('id');
        const job = jobs.get(id);
        if (!job) return reply(404, { error: `No video job ${id}` });

        if (step === 'frames') {
          req.on('data', c => { if (!job.ff.stdin.write(c)) { req.pause(); job.ff.stdin.once('drain', () => req.resume()); } });
          req.on('end', () => reply(200, { ok: true }));
          return;
        }
        if (step === 'cancel') {
          jobs.delete(id);
          job.ff.kill('SIGKILL');
          job.done.then(() => fs.rmSync(path.join(job.folder, job.file), { force: true }));
          return reply(200, { ok: true });
        }
        if (step === 'end') {
          jobs.delete(id);
          job.ff.stdin.end();
          job.done.then(code => {
            if (code !== 0) return reply(500, { error: `ffmpeg failed: ${job.err.slice(-300)}` });
            const { folder, name } = job;
            const infoFile = path.join(folder, `${name}.txt`);
            // a reel keeps only its video and caption (the user, 2026-12-02): no YouTube <slug>.txt
            if (job.info && !job.reel) fs.writeFileSync(infoFile, job.info);
            if (job.caption) fs.writeFileSync(path.join(folder, 'instagram_reel_text.txt'), job.caption);
            reply(200, { file: `${VIDEO_DIR}/${name}/${job.file}`, info: job.info && !job.reel ? `${VIDEO_DIR}/${name}/${name}.txt` : null,
              caption: job.caption ? `${VIDEO_DIR}/${name}/instagram_reel_text.txt` : null });
          });
          return;
        }
        reply(404, { error: `Unknown step ${step}` });
      });
    },
  };
}

// POST /__songs/delete { id } deletes a decoded song for good: its entry is cut out
// of src/songs/library.js (there is no restore; git history still has it).
function songFiles() {
  return {
    name: 'song-files',
    configureServer(server) {
      const file = path.resolve(server.config.root, 'src/songs/library.js');
      server.middlewares.use('/__songs/delete', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
        let raw = '';
        req.on('data', c => { raw += c; });
        req.on('end', () => {
          try {
            const { id } = JSON.parse(raw);
            const next = typeof id === 'string' && removeSongEntry(fs.readFileSync(file, 'utf8'), id);
            if (!next) { res.statusCode = 404; return res.end(`No song "${id}" in library.js`); }
            fs.writeFileSync(file, next);
            res.end('ok');
          } catch (e) {
            res.statusCode = 500;
            res.end(String(e.message ?? e));
          }
        });
      });
      // POST /__songs/note { id, event, delta }: moves a note of the song's pattern a semitone
      // up (+1) or down (-1), from the + and − on its sheet music (server/editNote.js)
      server.middlewares.use('/__songs/note', (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
        let raw = '';
        req.on('data', c => { raw += c; });
        req.on('end', () => {
          try {
            const { id, event, delta } = JSON.parse(raw);
            const ok = typeof id === 'string' && Number.isInteger(event) && (delta === 1 || delta === -1);
            const next = ok && shiftNoteInLibrary(fs.readFileSync(file, 'utf8'), id, event, delta);
            if (!next) { res.statusCode = 404; return res.end(`Can't edit note ${event} of "${id}" in library.js`); }
            fs.writeFileSync(file, next);
            res.end('ok');
          } catch (e) {
            res.statusCode = 500;
            res.end(String(e.message ?? e));
          }
        });
      });
      // POST /__songs/cut { id, fromBeat, toBeat }: deletes the song's notes and rests between two
      // beats, and what is written between them, from "Delete part" on its sheet music (the user,
      // 2026-12-21). Answers { before }, the whole pattern as it was, for Undo.
      // POST /__songs/pattern { id, pattern, expect }: puts a whole pattern back (that Undo), only
      // if the song's pattern is still `expect`, so it never overwrites a change made since.
      const postJson = (route, handle) => server.middlewares.use(route, (req, res) => {
        if (req.method !== 'POST') { res.statusCode = 405; return res.end(); }
        let raw = '';
        req.on('data', c => { raw += c; });
        req.on('end', () => {
          try {
            const body = JSON.parse(raw);
            const text = fs.readFileSync(file, 'utf8');
            const out = typeof body.id === 'string' ? handle(body, text) : null;
            if (!out) { res.statusCode = 404; return res.end(`Can't change the pattern of "${body.id}" in library.js`); }
            fs.writeFileSync(file, out.text);
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify(out.reply ?? {}));
          } catch (e) {
            res.statusCode = 500;
            res.end(String(e.message ?? e));
          }
        });
      });
      postJson('/__songs/cut', ({ id, fromBeat, toBeat }, text) => {
        const before = patternInLibrary(text, id);
        const next = before !== null && editPatternInLibrary(text, id, p => cutBeats(p, fromBeat, toBeat));
        return next ? { text: next, reply: { before, after: patternInLibrary(next, id) } } : null;
      });
      // POST /__songs/length { id, event, delta } or { id, event, beats }: makes a note a step longer
      // (+1) or shorter (-1) through stepLength's lengths, or exactly `beats` long (Undo), from the
      // sheet's length + and − (the user, 2026-12-21). Answers { before }, its old length.
      postJson('/__songs/length', ({ id, event, delta, beats }, text) => {
        if (!Number.isInteger(event)) return null;
        let reply = null;
        const next = editPatternInLibrary(text, id, p => {
          const now = setEventLength(p, event, 1);
          if (!now) return null;
          const want = delta === 1 || delta === -1 ? stepLength(now.before, delta) : beats;
          if (!(want > 0) || want > 64) return null;
          const done = setEventLength(p, event, want);
          reply = { before: now.before, after: want };
          return done.pattern;
        });
        return next ? { text: next, reply } : null;
      });
      postJson('/__songs/pattern', ({ id, pattern, expect }, text) => {
        if (typeof pattern !== 'string' || !pattern.trim() || pattern.includes('`') || pattern.includes('${')) return null;
        if (patternInLibrary(text, id) !== expect) return null;
        const next = editPatternInLibrary(text, id, () => pattern);
        return next && { text: next };
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), progressFile(), videoFiles(), songFiles(), youtubeUpload({ videoDir: VIDEO_DIR })],
  server: { watch: { ignored: [`**/${PROGRESS_FILE}`, `**/${VIDEO_DIR}/**`, '**/youtube-client.json', '**/.youtube-token.json'] } },
});
