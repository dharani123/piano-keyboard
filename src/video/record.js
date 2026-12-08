// Makes a song's falling-notes video with the app's own sound: the 1920x1080 YouTube video,
// or the 1080x1920 Instagram reel.
// 1. The sound is recorded in real time: the engine plays every note (like Listen) and
//    MediaRecorder captures it, while the canvas shows a live preview.
// 2. Then every frame is drawn at its exact time (frame.fps a second) and sent to the dev server as
//    JPEGs, which ffmpeg joins with the sound into an MP4 (the /__video plugin in vite.config.js).
// Frames grabbed from a live canvas came at uneven times, so the notes moved in uneven
// steps (the user, 2026-12-02); drawing each frame for its own moment makes the fall smooth.
import { engine } from '../audio/engine.js';
import { frequency } from '../audio/pitch.js';
import { createPlay } from '../songs/player.js';
import { VIDEO, REEL, FALL_SECONDS, TAIL_SECONDS, END_SECONDS, keyboard, layoutRange, songRange, midiOf } from './layout.js';
import { videoSlug, videoInfoText, reelLines, reelCaption } from './description.js';
import { drawFrame, drawEndCard } from './draw.js';

const FRAMES_PER_POST = 30;
// Motion blur: each frame is the average of frame.subframes moments spread over its whole
// 1/fps second (centred on its own time), like a camera's shutter, so the falling notes glide
// instead of stepping (the user, 2026-12-02: "much more smoother, like fluid").
// seconds until the first note reaches the keys, in videos and reels alike: 2.5 s, so the first
// notes are already partway down when it starts (the user, 2026-12-02: 2.5 s, after trying 2)
const LEAD_SECONDS = 2.5;
const REEL_PACE = 0.75;
const AUDIO_DELAY = 0.5; // the first sound is scheduled this long after the recorder starts

function pickMime() {
  const types = ['audio/webm;codecs=opus', 'audio/webm'];
  return types.find(t => MediaRecorder.isTypeSupported(t)) ?? '';
}

// Everything a frame needs, for the song at this speed
function plan({ song, speed, base, reel }) {
  const frame = reel ? REEL : VIDEO;
  const caption = reel ? reelLines(song) : [];
  const spb = 60 / (song.bpm * speed);
  const { notes: played } = createPlay(song, { mode: 'listen', baseOctave: base, secondsPerBeat: spb });
  // `key`: the key it falls on, `up` octaves below where it sounds (pressed up with X: an "x" in the
  // pattern), so the reel keeps the app's one-layout keyboard. No arrow where the octave changes,
  // unlike the app: the video just plays it (the user, 2026-12-05)
  const notes = played.map(n => ({
    midi: midiOf(n.semitone, n.octave), key: midiOf(n.semitone, n.octave - n.up), semitone: n.semitone,
    start: LEAD_SECONDS + n.beat * spb, dur: n.beats * spb,
  }));
  // the keys the app shows for this song; a reel shows only the song's own notes, so they are bigger
  const video = layoutRange(song.layout ?? 0, base);
  const { lo, hi } = reel ? songRange(notes.map(n => n.key)) : video;
  const piano = keyboard(lo, hi, frame);
  // a reel's notes fall at REEL_PACE of the song's YouTube video speed (fewer pixels a frame,
  // smoother: the user, 2026-12-02); the first note still lands at LEAD_SECONDS
  const pxPerSecond = keyboard(video.lo, video.hi).top / FALL_SECONDS * (reel ? REEL_PACE : 1);
  const songEnd = LEAD_SECONDS + song.totalBeats * spb + TAIL_SECONDS;
  const total = songEnd + END_SECONDS; // then the closing card
  const draw = (g, clock) => {
    drawFrame(g, { notes, piano, clock, frame, caption, pxPerSecond });
    if (clock >= songEnd) drawEndCard(g, clock - songEnd, frame);
  };
  return { frame, notes, total, draw };
}

// Step 1: plays the song and records its sound. Resolves with { audio: Blob, offset } where
// `offset` = seconds into the recording at which the video's clock 0 falls, or null if aborted.
function recordAudio({ notes, total, draw, g, instrumentId, transpose, onProgress, signal }) {
  const tap = engine.tapOutput();
  const recorder = new MediaRecorder(tap.stream, { mimeType: pickMime(), audioBitsPerSecond: 192_000 });
  const chunks = [];
  recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };

  return new Promise((resolve, reject) => {
    let raf = 0;
    let aborted = false;
    let began = 0; // audio time the recorder started
    let t0 = 0; // audio time of the video's clock 0
    const cleanup = () => { cancelAnimationFrame(raf); tap.release(); tap.stream.getTracks().forEach(t => t.stop()); };
    recorder.onstop = () => {
      cleanup();
      resolve(aborted ? null : { audio: new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }), offset: t0 - began });
    };
    recorder.onerror = e => { cleanup(); reject(e.error ?? new Error('Recording failed')); };
    signal?.addEventListener('abort', () => {
      aborted = true;
      engine.cancelScheduled();
      if (recorder.state !== 'inactive') recorder.stop();
    });

    recorder.onstart = () => {
      began = engine.now();
      t0 = began + AUDIO_DELAY;
      // notes go to the engine just in time (1.5 s ahead): a whole song upfront overloads the audio
      let next = 0;
      const sorted = [...notes].sort((a, b) => a.start - b.start);
      const tick = () => {
        if (aborted) return;
        const clock = engine.now() - t0;
        for (; next < sorted.length && sorted[next].start < clock + 1.5; next++) {
          const n = sorted[next];
          engine.playNote(frequency(Math.floor(n.midi / 12) - 1, n.semitone, transpose), instrumentId, t0 + n.start, n.dur * 0.95);
        }
        draw(g, Math.max(0, clock)); // the live preview
        onProgress?.(Math.max(0, Math.min(1, clock / total)), 'recording');
        if (clock >= total + 0.2) { recorder.stop(); return; }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    recorder.start(1000);
  });
}

async function post(url, body, headers = {}) {
  const res = await fetch(url, { method: 'POST', body, headers });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(json.error ?? `Saving failed (${res.status})`);
  return json;
}

// Makes the whole video and saves it through the dev server: videos/<slug>/<slug>.mp4 with the
// YouTube title and description in <slug>.txt, or for a reel videos/<slug>/<slug>_reel.mp4 with
// its Instagram caption in instagram_reel_text.txt. `canvas` is the preview <canvas>, sized here.
// onProgress(fraction, stage) with stage 'recording' then 'drawing'.
// Resolves with { file, info, caption }, or null if `signal` aborted it.
// `tag` marks its /__video job, so the dev server can stop it if a background reel is cancelled.
export async function makeVideo({ song, canvas, speed, base, instrumentId, transpose, onProgress, signal, reel = false, tag = null }) {
  const p = plan({ song, speed, base, reel });
  canvas.width = p.frame.width;
  canvas.height = p.frame.height;
  const g = canvas.getContext('2d');
  p.draw(g, 0);

  const rec = await recordAudio({ ...p, g, instrumentId, transpose, onProgress, signal });
  if (!rec) return null;

  const { fps, subframes } = p.frame;
  const frames = Math.ceil(p.total * fps);
  const query = new URLSearchParams({ name: videoSlug(song), fps, offset: rec.offset.toFixed(3), duration: (frames / fps).toFixed(3) });
  if (reel) query.set('reel', '1');
  if (tag) query.set('tag', tag);
  const { id } = await post(`/__video/begin?${query}`, rec.audio, {
    'X-Video-Info': encodeURIComponent(videoInfoText(song)),
    ...(reel && { 'X-Reel-Caption': encodeURIComponent(reelCaption(song)) }),
  });
  const scratch = new OffscreenCanvas(p.frame.width, p.frame.height);
  const sg = scratch.getContext('2d');
  const drawBlurred = k => {
    for (let s = 0; s < subframes; s++) {
      p.draw(sg, Math.max(0, (k + (s + 0.5) / subframes - 0.5) / fps));
      g.globalAlpha = 1 / (s + 1); // a running average of the moments so far
      g.drawImage(scratch, 0, 0);
    }
    g.globalAlpha = 1;
  };
  try {
    for (let i = 0; i < frames; i += FRAMES_PER_POST) {
      if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      const batch = [];
      for (let k = i; k < Math.min(frames, i + FRAMES_PER_POST); k++) {
        drawBlurred(k);
        batch.push(await new Promise(r => canvas.toBlob(r, 'image/jpeg', 0.95)));
      }
      await post(`/__video/frames?id=${id}`, new Blob(batch, { type: 'application/octet-stream' }));
      onProgress?.(Math.min(1, (i + FRAMES_PER_POST) / frames), 'drawing');
    }
  } catch (e) {
    await post(`/__video/cancel?id=${id}`, '').catch(() => {});
    if (e.name === 'AbortError') return null;
    throw e;
  }
  return post(`/__video/end?id=${id}`, '');
}
