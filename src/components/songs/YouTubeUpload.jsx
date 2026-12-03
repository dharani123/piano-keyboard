import { useEffect, useState } from 'react';
import { songName, videoTitle, videoDescription, videoTags } from '../../video/description.js';

// Upload a video made with "Make video" to YouTube, through the dev server's
// /__youtube plugin (server/youtube.js). Shown in the video dialog once it is saved.
export default function YouTubeUpload({ file, song }) {
  const name = songName(song);
  const [status, setStatus] = useState(null); // { configured, connected }
  const [title, setTitle] = useState(() => videoTitle(song));
  const [description, setDescription] = useState(() => videoDescription(song));
  const [privacy, setPrivacy] = useState('private');
  const [upload, setUpload] = useState(null); // { stage: 'sending'|'done'|'error', url, error }

  const check = () => fetch('/__youtube/status').then(r => r.json()).then(setStatus).catch(() => setStatus({ configured: false, connected: false }));
  useEffect(() => {
    check();
    window.addEventListener('focus', check); // back from the sign-in tab
    return () => window.removeEventListener('focus', check);
  }, []);

  async function send() {
    setUpload({ stage: 'sending' });
    try {
      const res = await fetch('/__youtube/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ file, title, description, privacy, tags: videoTags(song) }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? `Upload failed (${res.status})`);
      setUpload({ stage: 'done', ...body });
      check();
    } catch (e) {
      setUpload({ stage: 'error', error: e.message });
      check();
    }
  }

  if (!status) return null;
  if (!status.configured) {
    return <p className="yt-note">To upload to YouTube, set up <code>youtube-client.json</code> first (see <code>docs/youtube-upload.md</code>).</p>;
  }
  if (!status.connected) {
    return (
      <div className="yt-upload">
        <button onClick={() => window.open('/__youtube/auth', '_blank')}>Connect YouTube</button>
        <span className="yt-note"> Sign in once in the new tab, then come back here.</span>
      </div>
    );
  }
  if (upload?.stage === 'done') {
    return (
      <p className="yt-note">
        Uploaded as <b>{upload.privacy}</b>: <a href={upload.url} target="_blank" rel="noreferrer">{upload.url}</a>
        {upload.privacy === 'private' && privacy !== 'private' && ' (YouTube keeps uploads from an unverified app private: make it public in YouTube Studio)'}
      </p>
    );
  }
  const busy = upload?.stage === 'sending';
  return (
    <div className="yt-upload">
      <label>Title <input value={title} maxLength={100} disabled={busy} onChange={e => setTitle(e.target.value)} /></label>
      <label>Description <textarea rows={3} value={description} disabled={busy} onChange={e => setDescription(e.target.value)} /></label>
      <div className="yt-row">
        <label>Visibility{' '}
          <select value={privacy} disabled={busy} onChange={e => setPrivacy(e.target.value)}>
            <option value="private">Private</option>
            <option value="unlisted">Unlisted</option>
            <option value="public">Public</option>
          </select>
        </label>
        <button className="primary" disabled={busy || !title.trim()} onClick={send}>{busy ? 'Uploading…' : 'Upload to YouTube'}</button>
      </div>
      {upload?.stage === 'error' && <p className="video-error">{upload.error}</p>}
    </div>
  );
}
