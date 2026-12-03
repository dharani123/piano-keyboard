import { useEffect, useRef, useState } from 'react';
import { makeVideo } from '../../video/record.js';
import YouTubeUpload from './YouTubeUpload.jsx';

// "Make Reel": records the song's falling notes with its sound at 1080x1920 (9:16, for
// Instagram Reels and YouTube Shorts), then the dev server saves it as videos/<slug>/<slug>_reel.mp4.
// The 16:9 "Make video" button was removed (the user, 2026-12-02: Shorts instead of YouTube
// videos); the dialog still makes one with reel=false if a button is ever brought back.
// The dialog keeps typed keys off the piano so nothing stray gets recorded.
export default function VideoMaker({ song, speed, piano, disabled, onStart }) {
  const [state, setState] = useState(null); // null | { reel, stage: 'recording'|'drawing'|'saving'|'done'|'error', progress, file, error }
  const start = reel => { onStart(); setState({ reel, stage: 'recording', progress: 0 }); };
  return (
    <>
      <button disabled={disabled || !!state} onClick={() => start(true)}>📱 Make Reel</button>
      {state && <VideoDialog song={song} speed={speed} piano={piano} state={state} setState={setState} reel={state.reel} />}
    </>
  );
}

function VideoDialog({ song, speed, piano, state, setState, reel }) {
  const ref = useRef(null);
  const canvas = useRef(null);
  const abort = useRef(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog.showModal();
    const keys = e => { e.stopPropagation(); if (e.key === 'Escape') e.preventDefault(); };
    dialog.addEventListener('keydown', keys);
    dialog.addEventListener('keyup', keys);

    abort.current = new AbortController();
    let alive = true;
    makeVideo({
      song, speed, canvas: canvas.current, base: piano.octave, instrumentId: piano.instrumentId, transpose: piano.transpose,
      signal: abort.current.signal, reel,
      onProgress: (p, stage) => alive && setState(s => s && (s.stage === 'recording' || s.stage === 'drawing')
        ? { ...s, stage: stage === 'drawing' && p >= 1 ? 'saving' : stage, progress: p } : s),
    })
      .then(saved => {
        if (!saved || !alive) return;
        const { file, info, caption } = saved;
        setState({ reel, stage: 'done', progress: 1, file, info: reel ? caption ?? info : info });
      })
      .catch(e => alive && setState({ reel, stage: 'error', error: e.message ?? String(e) }));

    return () => {
      alive = false;
      abort.current.abort();
      dialog.removeEventListener('keydown', keys);
      dialog.removeEventListener('keyup', keys);
      if (dialog.open) dialog.close();
    };
  }, []);

  const close = () => setState(null);
  return (
    <dialog ref={ref} className={`video-dialog${reel ? ' reel' : ''}`}>
      <h3>{state.stage === 'done' ? (reel ? 'Reel saved' : 'Video saved') : `Making a ${reel ? 'reel' : 'video'} of “${song.title}”`}</h3>
      <canvas ref={canvas} className="video-preview" />
      {state.stage === 'recording' && (
        <>
          <div className="progress"><div className="progress-bar" style={{ width: `${state.progress * 100}%` }} /></div>
          <p>Recording in real time with the sound, {reel ? '1080×1920' : '1920×1080'}. Keep this tab open and in front until it finishes.</p>
        </>
      )}
      {state.stage === 'drawing' && (
        <>
          <div className="progress"><div className="progress-bar" style={{ width: `${state.progress * 100}%` }} /></div>
          <p>Drawing every frame at its exact time, 60 a second, so the notes fall smoothly…</p>
        </>
      )}
      {state.stage === 'saving' && <p>Turning it into an MP4…</p>}
      {state.stage === 'done' && (
        <>
          <p>Saved as <code>{state.file}</code>{state.info && <>, with the {reel ? 'Instagram caption' : 'YouTube title and description'} in <code>{state.info}</code></>}.</p>
          {!reel && <YouTubeUpload file={state.file} song={song} />}
        </>
      )}
      {state.stage === 'error' && <p className="video-error">Couldn't make the video: {state.error}</p>}
      <div className="confirm-actions">
        {state.stage === 'recording' || state.stage === 'drawing' || state.stage === 'saving'
          ? <button onClick={close} disabled={state.stage === 'saving'}>Cancel</button>
          : <button className="primary" autoFocus onClick={close}>Close</button>}
      </div>
    </dialog>
  );
}
