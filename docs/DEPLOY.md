# Free Cloud Deployment Guide (Neon + Render + Vercel)

This guide deploys the app so you can open it on a phone or tablet without keeping your PC running.
The stack uses three free-tier services: Neon for PostgreSQL, Render for the Dockerized Fastify API (which needs `ffmpeg`), and Vercel for the React frontend.

## Architecture and security notes

- **Authentication**: By default, local development runs without login because `APP_AUTH_PASSWORD` is unset.
  On any public cloud URL, you must set `APP_AUTH_PASSWORD` on the API service.
  When set, every API and `/media/*` endpoint requires an HMAC-SHA256 `HttpOnly; SameSite=Lax; Path=/` session cookie (30-day TTL), while `GET /health`, `GET /auth/status`, `POST /auth/login`, and `POST /auth/logout` remain reachable.
  The web client opens a sign-in screen automatically whenever the API returns `401 unauthorized`.
- **Generated audio clips**: Per [seeder/VOICE.md](../seeder/VOICE.md), generated Piper MP3 clips must stay out of Git.
  Because Render free services have an ephemeral filesystem, the API downloads and extracts a `.tar.gz` archive of the rendered MP3s into `AUDIO_DIR` once on container startup when `AUDIO_ARCHIVE_URL` is configured.
  Only flat `.mp3` files matching `audioBasenameSchema` are extracted, and hydration is skipped if `AUDIO_DIR` already contains `.mp3` files.

## Step 1: Create PostgreSQL on Neon

1. Sign up at Neon and create a free PostgreSQL project (choose the region closest to you, such as Singapore).
2. Copy the **direct** connection string (`postgresql://...?sslmode=require`).
3. Keep this URL out of Git.

## Step 2: Migrate, seed Neon, and export audio from your PC

Run migrations once from the repository root against your Neon `DATABASE_URL`.

PowerShell:

```powershell
$env:DATABASE_URL = "postgresql://<user>:<pass>@<neon-host>/<db>?sslmode=require"
pnpm --filter @app/api migrate
```

POSIX shell:

```sh
export DATABASE_URL="postgresql://<user>:<pass>@<neon-host>/<db>?sslmode=require"
pnpm --filter @app/api migrate
```

Next, build the seeder image, load the full 1,482-atom curriculum into Neon, and export the generated MP3 clips into a local `audio-export/` directory (both `audio-export/` and `audio.tar.gz` are gitignored).

PowerShell:

```powershell
docker compose -f docker/compose.yml build seeder
New-Item -ItemType Directory -Force audio-export
docker compose -f docker/compose.yml --profile seed run --rm `
  -e DATABASE_URL="$env:DATABASE_URL" `
  -v "${PWD}\audio-export:/audio" `
  seeder
tar -czf audio.tar.gz -C audio-export .
```

POSIX shell:

```sh
docker compose -f docker/compose.yml build seeder
mkdir -p audio-export
docker compose -f docker/compose.yml --profile seed run --rm \
  -e DATABASE_URL="$DATABASE_URL" \
  -v "$(pwd)/audio-export:/audio" \
  seeder
tar -czf audio.tar.gz -C audio-export .
```

The first voice download and full audio render can take several minutes.
When it finishes, Neon holds the seeded curriculum and `audio.tar.gz` holds all rendered syllable MP3s.

## Step 3: Upload `audio.tar.gz` (out of Git)

Upload `audio.tar.gz` to a free HTTPS host so Render can download it on boot:

- **Cloudflare R2 (recommended)**: Create a free bucket, upload `audio.tar.gz`, enable its `r2.dev` public URL (or custom domain), and copy the direct HTTPS URL to `audio.tar.gz`.
- **GitHub Release asset**: Attach `audio.tar.gz` to a release on your repository (releases are stored outside the Git commit tree).
  If your repository is private, use the GitHub REST API asset URL (`https://api.github.com/repos/<owner>/<repo>/releases/assets/<asset-id>`) and set `AUDIO_ARCHIVE_TOKEN` to a fine-grained Personal Access Token with read-only Contents permission on that repository.

## Step 4: Deploy `apps/api` on Render

1. Push your code to GitHub (private repository recommended).
2. In Render, create a new **Web Service** linked to your repository:
   - **Instance Type**: Free
   - **Language / Runtime**: Docker
   - **Dockerfile Path**: `docker/api.Dockerfile`
   - **Health Check Path**: `/health`
3. Add these Environment Variables in Render:

| Variable | Value | Notes |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://...?sslmode=require` | Direct Neon connection string |
| `APP_AUTH_PASSWORD` | Strong password | Required to lock down public access |
| `APP_AUTH_SECRET` | Optional random string | Optional signing key; defaults to a key derived from `APP_AUTH_PASSWORD` |
| `AUDIO_DIR` | `/audio` | Local directory inside the container where MP3s are hydrated |
| `AUDIO_ARCHIVE_URL` | `https://.../audio.tar.gz` | Direct HTTPS URL from Step 3 |
| `AUDIO_ARCHIVE_TOKEN` | Optional Bearer token | Needed only if `AUDIO_ARCHIVE_URL` requires `Authorization: Bearer` |
| `APP_TIMEZONE` | `Asia/Jakarta` (or your IANA timezone) | Controls the 40-rep study day boundary and streaks |

Do not set `PORT` manually; Render injects `PORT`, and `apps/api/src/server.ts` binds `0.0.0.0` on `process.env.PORT`.

4. Deploy and check the Render logs for `hydrated <N> audio clips` and `api listening on <port>`.
5. Verify the public health and auth endpoints:
   - `https://<your-render-service>.onrender.com/health` should return `{"status":"ok"}`.
   - `https://<your-render-service>.onrender.com/auth/status` should return `{"enabled":true,"authenticated":false}`.
   - `https://<your-render-service>.onrender.com/stats` should return `401` with `{"error":"unauthorized"}`.

## Step 5: Deploy `apps/web` on Vercel

1. Edit [vercel.json](../vercel.json) at the repository root and replace `REPLACE-WITH-YOUR-RENDER-SERVICE` with your actual Render service name:

```json
{
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "https://<your-render-service>.onrender.com/:path*"
    },
    {
      "source": "/media/:path*",
      "destination": "https://<your-render-service>.onrender.com/media/:path*"
    },
    {
      "source": "/(.*)",
      "destination": "/index.html"
    }
  ]
}
```

Keep `/api/:path*` and `/media/:path*` before `/(.*)` so API and audio requests are not rewritten to `/index.html`.

2. Commit and push the updated `vercel.json`.
3. In Vercel, import the repository with these project settings:
   - **Root Directory**: leave as `.` (repository root), because `apps/web` imports workspace packages (`@app/contracts`, `@app/domain`).
   - **Install Command**: `pnpm install --frozen-lockfile`
   - **Build Command**: `pnpm --filter @app/web build`
   - **Output Directory**: `apps/web/dist`
4. Deploy, open the Vercel URL on your phone or tablet, and sign in with `APP_AUTH_PASSWORD`.
   Your device stays signed in for 30 days via an `HttpOnly` cookie used for both API calls and `<audio>` playback.

## Free-tier caveats and troubleshooting

- **Cold starts on Render Free**: Render spins down free web services after about 15 minutes of inactivity, and waking takes 30-60 seconds.
  Because Vercel Hobby rewrites time out sooner than that, your first load after a sleep may show a connection error while Render is still waking; reload once after 30-60 seconds and the app works normally.
- **Login lockout**: After 10 failed login attempts within 15 minutes, `POST /auth/login` returns `429 too_many_attempts` until the 15-minute window clears.
- **Rotating the password**: Changing `APP_AUTH_PASSWORD` in Render immediately invalidates existing session cookies unless `APP_AUTH_SECRET` is set separately.
- **Re-seeding later**: Repeat seeding against Neon preserves learner progress unless the curriculum graph digest changes, in which case `--reset-progress` is required (see [README.md](../README.md)).
  You only need to rebuild and re-upload `audio.tar.gz` if the pinned voice or seeded syllable set changes.
