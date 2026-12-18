# TuneX Connect — Smart TV, Google Cast & AirPlay Setup Guide

## 1. Required Environment Variables

Add the following variables to your production / local environment (`.env.local` for local dev, Vercel / hosting dashboard for production):

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_GOOGLE_CAST_RECEIVER_APP_ID` | For Google Cast | Real Custom Web Receiver Application ID registered in the [Google Cast SDK Developer Console](https://cast.google.com/publish/). Leave unset if Cast is not registered yet (TuneX will not fake Cast devices). |
| `NEXT_PUBLIC_APP_URL` | Yes (prod) | Public HTTPS origin of your deployed TuneX app (e.g. `https://tunex.example.com`). |
| `PLAYBACK_TOKEN_SECRET` | Recommended | Dedicated HMAC-SHA256 signing secret for short-lived playback & Connect stream tokens (`/api/playback/stream/[songId]?ct=...`). Falls back to `ADMIN_SESSION_SECRET` / `CLERK_SECRET_KEY` / `SUPABASE_SERVICE_ROLE_KEY` if unset. |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | Supabase anonymous/publishable key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Yes (server) | Supabase service role key (server-only). |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Yes | Clerk publishable key. |
| `CLERK_SECRET_KEY` | Yes (server) | Clerk secret key. |

---

## 2. Google Cast Custom Web Receiver Registration & HTTPS Hosting

Google Cast hardware (Chromecast, Google TV, Android TV, Cast Speakers) requires the Web Receiver to be served over **HTTPS** from a publicly reachable domain (or a whitelisted Cast test device pointing to an HTTPS tunnel).

1. **Deploy TuneX over HTTPS** (e.g., Vercel or reverse proxy with TLS):
   - Your Cast Web Receiver endpoint is:
     `https://<your-https-domain>/cast/receiver`
   - Your Smart TV QR Receiver endpoint is:
     `https://<your-https-domain>/tv`
2. **Register in Google Cast SDK Developer Console**:
   - Sign in at https://cast.google.com/publish/ (one-time Google developer registration fee applies).
   - Click **Add New Application** → **Custom Receiver**.
   - Set **Name**: `TuneX Web Receiver`.
   - Set **Receiver Application URL**: `https://<your-https-domain>/cast/receiver`.
   - Save and copy the issued **Application ID** (e.g. `ABCD1234`).
   - (Optional before publishing) Register your physical Chromecast/Google TV serial number under **Cast Receiver Devices** in the console and reboot the Chromecast to test an unpublished receiver.
3. **Configure Environment Variable**:
   - Set `NEXT_PUBLIC_GOOGLE_CAST_RECEIVER_APP_ID=<YOUR_REAL_APP_ID>`.
   - Redeploy / restart Next.js.

---

## 3. Database Migration (Supabase)

Apply `supabase/migrations/3209_tunex_connect.sql`:
- `public.connect_devices` — Registered devices, paired TVs, and Cast receivers with RLS enabled.
- `public.connect_pairing_sessions` — Single-use, 5-minute expiring QR pairing sessions (`tv_poll_secret_hash`, `issued_receiver_secret` cleared after one-time pickup).
- `public.connect_playback_sessions` — Authoritative active playback, queue, shuffle, repeat, volume, mute, and transfer state with `state_version` concurrency guard.
- `public.cleanup_expired_connect_sessions()` — Marks expired pending pairing codes, expired playback sessions, and stale devices offline.

---

## 4. Security Architecture

- **QR Codes Never Contain Secrets**: QR codes on `/tv` encode only `${origin}/connect/pair?code=<8-char-code>`.
- **Single-Use Expiring Codes**: Pairing codes expire in 5 minutes and are atomically transitioned `pending -> claimed` once.
- **TV Receiver Credential**: Upon claiming, a high-entropy `receiverSecret` is issued once to the TV that owns the matching `tvPollSecret`, and only its SHA-256 hash (`receiver_secret_hash`) is stored in `connect_devices`.
- **Short-Lived Media Stream Tokens**: TV & Cast receivers stream via `/api/playback/stream/[songId]?ct=<hmac-token>`, valid for 10 minutes and re-checked in DB against active, non-disconnected `connect_playback_sessions` & `connect_devices`.
- **Immediate Revocation**: Disconnecting or deleting a device clears `receiver_secret_hash`, marks the session `disconnected`, and immediately returns `401`/`403` on subsequent TV polls or stream requests.
- **No Duplicate Audio**: Whenever `isControllingRemote` is active on a sender, local `<audio>` and `<video>` elements are paused automatically.

---

## 5. AirPlay Behavior

- TuneX detects real WebKit AirPlay support (`webkitShowPlaybackTargetPicker`, `webkitplaybacktargetavailabilitychanged`) on Apple Safari (macOS / iOS / iPadOS).
- On unsupported browsers (Chrome, Edge, Firefox, Windows, Android), TuneX does **not** fake AirPlay availability and explains how to use Safari or native Apple Control Center AirPlay routing.

---

## 6. Physical Device Verification Checklist (Required Before Production Sign-Off)

1. Deploy over HTTPS and set `NEXT_PUBLIC_GOOGLE_CAST_RECEIVER_APP_ID`.
2. Open TuneX on Desktop Chrome and sign in.
3. Start a track and click **Connect to Device** (Mini / Desktop / Fullscreen / Video / Mobile player).
4. Verify real Cast device discovery & connection, or pair a TV via `/tv` QR scan at `/connect/pair`.
5. Confirm audio plays on the TV/receiver and remains paused locally (no echo/double audio).
6. Change tracks, pause, seek, adjust volume/mute, reorder queue, toggle shuffle/repeat from mobile & desktop and confirm live TV sync.
7. Transfer playback TV → Mobile → Desktop and verify song position & queue are preserved without restarting.
8. Verify expired pairing codes (`410`), reused codes (`409`), unauthenticated `/connect/pair` redirects to `/user/login`, and disconnected TVs losing access (`401`).
