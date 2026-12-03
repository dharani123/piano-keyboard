// YouTube upload for videos made with "Make video" (dev server only).
//
// Setup, once (see docs/youtube-upload.md):
//   1. A Google Cloud project with the YouTube Data API v3 enabled, an OAuth
//      consent screen (External, your account as a test user) and an OAuth client
//      of type "Web application" with the redirect URI
//      http://localhost:5173/__youtube/callback
//   2. Its JSON downloaded to youtube-client.json in the repo root.
//   3. "Connect YouTube" in the app, which signs in once and keeps a refresh
//      token in .youtube-token.json.
// Both files are git-ignored: they would give anyone your channel.
//
// GET  /__youtube/status    { configured, connected }
// GET  /__youtube/auth      redirects to Google's sign-in
// GET  /__youtube/callback  Google sends the user back here with a code
// POST /__youtube/upload    { file: 'videos/x/x.mp4', title, description, tags, privacy } -> { id, url }
//
// Note: Google keeps uploads from an unverified API project private until the
// project passes its audit, whatever privacy is asked for.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const CLIENT_FILE = 'youtube-client.json';
const TOKEN_FILE = '.youtube-token.json';
const SCOPE = 'https://www.googleapis.com/auth/youtube.upload';
const PRIVACY = ['private', 'unlisted', 'public'];

export function youtubeUpload({ videoDir }) {
  return {
    name: 'youtube-upload',
    configureServer(server) {
      const root = server.config.root;
      const clientPath = path.join(root, CLIENT_FILE);
      const tokenPath = path.join(root, TOKEN_FILE);
      const videos = path.resolve(root, videoDir);
      let pendingState = null;

      const client = () => {
        if (!fs.existsSync(clientPath)) return null;
        const json = JSON.parse(fs.readFileSync(clientPath, 'utf8'));
        const c = json.web ?? json.installed;
        return c?.client_id && c?.client_secret ? c : null;
      };
      const redirectUri = req => `http://${req.headers.host}/__youtube/callback`;
      const send = (res, status, body) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(body));
      };
      // only the app's own page may use these (Vite allows any origin by default)
      const sameOrigin = req => !req.headers.origin || req.headers.origin === `http://${req.headers.host}`;

      async function accessToken(c) {
        const { refresh_token } = JSON.parse(fs.readFileSync(tokenPath, 'utf8'));
        const res = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret, refresh_token, grant_type: 'refresh_token' }),
        });
        const body = await res.json();
        if (!res.ok) {
          if (body.error === 'invalid_grant') fs.rmSync(tokenPath, { force: true }); // revoked or expired: connect again
          throw new Error(`Google sign-in: ${body.error_description ?? body.error}`);
        }
        return body.access_token;
      }

      server.middlewares.use('/__youtube', async (req, res) => {
        const url = new URL(req.url, 'http://x');
        try {
          if (url.pathname === '/status') {
            return send(res, 200, { configured: !!client(), connected: fs.existsSync(tokenPath) });
          }

          if (url.pathname === '/auth') {
            const c = client();
            if (!c) return send(res, 400, { error: `No ${CLIENT_FILE}` });
            pendingState = crypto.randomBytes(16).toString('hex');
            const q = new URLSearchParams({
              client_id: c.client_id, redirect_uri: redirectUri(req), response_type: 'code',
              scope: SCOPE, access_type: 'offline', prompt: 'consent', state: pendingState,
            });
            res.statusCode = 302;
            res.setHeader('Location', `https://accounts.google.com/o/oauth2/v2/auth?${q}`);
            return res.end();
          }

          if (url.pathname === '/callback') {
            const c = client();
            const code = url.searchParams.get('code');
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            if (!c || !code || !pendingState || url.searchParams.get('state') !== pendingState) {
              res.statusCode = 400;
              return res.end(`<p>YouTube connection failed: ${url.searchParams.get('error') ?? 'bad or expired request'}. Try Connect again.</p>`);
            }
            pendingState = null;
            const t = await fetch('https://oauth2.googleapis.com/token', {
              method: 'POST',
              body: new URLSearchParams({ client_id: c.client_id, client_secret: c.client_secret, code, redirect_uri: redirectUri(req), grant_type: 'authorization_code' }),
            });
            const body = await t.json();
            if (!t.ok || !body.refresh_token) {
              res.statusCode = 400;
              return res.end(`<p>YouTube connection failed: ${body.error_description ?? body.error ?? 'no refresh token'}.</p>`);
            }
            fs.writeFileSync(tokenPath, JSON.stringify({ refresh_token: body.refresh_token }), { mode: 0o600 });
            return res.end('<p style="font:16px system-ui">YouTube connected. You can close this tab and go back to Desk Piano.</p><script>setTimeout(() => window.close(), 1500)</script>');
          }

          if (url.pathname === '/upload') {
            if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
            if (!sameOrigin(req)) return send(res, 403, { error: 'Not allowed' });
            const c = client();
            if (!c) return send(res, 400, { error: `No ${CLIENT_FILE}` });
            if (!fs.existsSync(tokenPath)) return send(res, 401, { error: 'Connect YouTube first' });
            let raw = '';
            for await (const chunk of req) raw += chunk;
            const { file, title, description = '', tags = [], privacy = 'private' } = JSON.parse(raw);
            const full = path.resolve(root, String(file));
            if (!full.startsWith(videos + path.sep) || !full.endsWith('.mp4') || !fs.existsSync(full)) return send(res, 400, { error: 'No such video' });
            if (!title?.trim()) return send(res, 400, { error: 'A title is needed' });

            const token = await accessToken(c);
            const size = fs.statSync(full).size;
            const start = await fetch('https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`, 'Content-Type': 'application/json; charset=UTF-8',
                'X-Upload-Content-Type': 'video/mp4', 'X-Upload-Content-Length': String(size),
              },
              body: JSON.stringify({
                snippet: { title: title.trim().slice(0, 100), description: description.slice(0, 5000), tags, categoryId: '10' }, // 10 = Music
                status: { privacyStatus: PRIVACY.includes(privacy) ? privacy : 'private', selfDeclaredMadeForKids: false },
              }),
            });
            if (!start.ok) throw new Error(`YouTube: ${(await start.json().catch(() => ({}))).error?.message ?? start.status}`);
            const put = await fetch(start.headers.get('location'), {
              method: 'PUT',
              headers: { 'Content-Type': 'video/mp4', 'Content-Length': String(size) },
              body: fs.readFileSync(full),
            });
            const video = await put.json().catch(() => ({}));
            if (!put.ok) throw new Error(`YouTube: ${video.error?.message ?? put.status}`);
            return send(res, 200, { id: video.id, url: `https://youtu.be/${video.id}`, privacy: video.status?.privacyStatus });
          }

          send(res, 404, { error: 'Not found' });
        } catch (e) {
          send(res, 500, { error: e.message });
        }
      });
    },
  };
}
