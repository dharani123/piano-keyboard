# Uploading videos to YouTube

**Make video** (Decoded songs tab) saves an MP4 in `videos/`. Its dialog then
offers **Upload to YouTube**, through the dev server (`server/youtube.js`). It
needs a one-time setup with your Google account.

## One-time setup

1. Go to <https://console.cloud.google.com/> and create a project (any name, e.g. "Desk Piano uploads").
2. **APIs & Services → Library**: search for **YouTube Data API v3** and click **Enable**.
3. **APIs & Services → OAuth consent screen** (also called "Google Auth Platform"):
   - User type **External**, app name e.g. "Desk Piano", your email as the support and developer contact.
   - Scopes: you can skip this step (the app asks for `youtube.upload` itself).
   - **Test users** (under Audience): add the Google account that owns your channel.
   - Leave it in **Testing**.
4. **APIs & Services → Credentials → Create credentials → OAuth client ID**:
   - Application type **Web application**.
   - **Authorized redirect URIs**: add exactly `http://localhost:5173/__youtube/callback`
   - Create it, then **Download JSON**.
5. Save that file as `youtube-client.json` in the repo root (next to `package.json`).
   It is git-ignored. Never commit it or paste it anywhere.
6. In the app: make a video, then in its dialog click **Connect YouTube**. Sign in
   with the channel's account and allow access. If Google warns "Google hasn't verified
   this app", click **Continue**: it is your own app. If your account has more than one
   channel, pick the one to upload to. The sign-in is kept in `.youtube-token.json`
   (also git-ignored).

After that, **Upload to YouTube** works straight from the dialog, with an editable
title, description and visibility.

## Things to know

- **Uploads stay private.** YouTube locks videos uploaded through an unverified API
  project to Private, whatever visibility you pick. Make them public in YouTube
  Studio, or apply for Google's API audit to lift this.
- **Daily limit.** The default API quota (10,000 units a day) allows about 6 uploads a day.
- **Testing-mode sign-ins expire after 7 days.** If an upload says to connect again,
  just click **Connect YouTube** again.
- **Port 5173.** The redirect URI includes the port, so run the dev server on 5173
  (`npx vite --port 5173`), or add the other port's URI in step 4 too.
- To disconnect, delete `.youtube-token.json`, and remove the app's access at
  <https://myaccount.google.com/permissions>.
