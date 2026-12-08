import { useState } from 'react';
import { engine } from '../../audio/engine.js';
import { startReel } from './ReelDownloads.jsx';
import { VOICE_VERSIONS } from '../../video/description.js';

// "Make Reel": a 1080x1920 falling-notes video with its sound (Instagram Reels and YouTube
// Shorts), saved as videos/<slug>/<slug>_reel.mp4 with its caption in instagram_reel_text.txt.
// Since 2026-12-04 it is made in the background (the user: so it doesn't stop piano practice):
// the dev server opens a hidden, muted Chrome that makes it (server/reelJobs.js), and its
// progress shows in a corner card like Chrome's downloads (ReelDownloads). It is made with the
// voice, transpose, octave, speed and effects you have when you press the button. A voice with a
// version (Dream Keys: "Dream Version") names it in the reel's title and caption (description.js).
// The 16:9 "Make video" button was removed (the user, 2026-12-02: Shorts instead of YouTube videos).
export default function VideoMaker({ song, speed, piano }) {
  const [error, setError] = useState(null);
  async function start() {
    setError(null);
    try {
      const version = VOICE_VERSIONS[piano.instrumentId];
      await startReel({ song: version ? { ...song, version } : song, speed, base: piano.octave, instrumentId: piano.instrumentId, transpose: piano.transpose, effects: engine.settings() });
    } catch (e) {
      setError(e.message ?? String(e));
    }
  }
  return (
    <>
      <button onClick={start} title="Made in the background: keep practising">📱 Make Reel</button>
      {error && <span className="sheet-edit-error">{error}</span>}
    </>
  );
}
