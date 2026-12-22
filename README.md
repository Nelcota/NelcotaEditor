# Nelcota

Turns long videos into short vertical clips (9:16) with word-by-word captions.

1. Upload a video or paste a YouTube link.
2. Whisper (running locally) transcribes it with word timestamps.
3. DeepSeek reads the transcript and picks the best moments.
4. FFmpeg cuts each moment, crops it to 9:16 and burns in the captions.
5. Watch and download the clips in the browser.

## Requirements

- Bun 1.4+
- Docker Desktop (runs PostgreSQL, Whisper and the worker with FFmpeg and yt-dlp)
- A DeepSeek API key: https://platform.deepseek.com

## Getting started

```bash
bun install
bun run setup     # creates .env, starts Docker services, creates the database
```

Open `.env` and paste your key into `DEEPSEEK_API_KEY`, then:

```bash
bun run worker:restart
bun run dev
```

Open http://localhost:3210, create an account and send your first video.

The first transcription downloads the Whisper model (about 500 MB), so it takes a bit longer.

## Everyday commands

| Command                               | What it does                                                     |
| ------------------------------------- | ---------------------------------------------------------------- |
| `bun run dev`                         | Starts the web app on port 3210                                  |
| `bun run services:up`                 | Starts PostgreSQL, Whisper and the worker                        |
| `bun run services:down`               | Stops them                                                       |
| `bun run worker:logs`                 | Follows what the worker is doing                                 |
| `bun run worker:restart`              | Recreates the worker so it reads `.env` and code changes again   |
| `bun run services:rebuild`            | Rebuilds the worker image (yt-dlp is pinned in it)               |
| `bun run db:generate` / `db:migrate`  | Creates / applies database migrations                            |
| `bun run typecheck`, `lint`, `format` | Code checks                                                      |
| `bun run test`                        | Unit tests (Vitest)                                              |
| `bun run test:integration`            | Tests against the `nelcota_test` database (`.env.test`)          |
| `bun run test:e2e`                    | Playwright flows with an axe check, on their own app (port 3299) |
| `bun run storage:check-r2`            | Checks the R2 bucket from `.env` behaves as the app expects      |
| `bun run storage:copy-to-r2`          | Copies `STORAGE_DIR` to the bucket (`-- --dry-run` to preview)   |

## Settings (`.env`)

| Variable           | Default                        | Notes                                                                                                                                                |
| ------------------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `WHISPER_MODEL`    | `Systran/faster-whisper-small` | `Systran/faster-whisper-base` is ~35% faster but makes many more mistakes in Portuguese; `Systran/faster-whisper-medium` is more accurate and slower |
| `WHISPER_LANGUAGE` | `pt`                           | Spoken language; empty means auto-detect                                                                                                             |
| `DEEPSEEK_MODEL`   | `deepseek-flash`               |                                                                                                                                                      |
| `STORAGE_DIR`      | `./storage`                    | Uploaded videos and rendered clips                                                                                                                   |
| `WORK_DIR`         | system temp folder             | The worker's scratch folder (downloads, audio, renders before they are stored); wiped when the worker starts                                         |
| `STORAGE_DRIVER`   | `disk`                         | `disk` keeps files in `STORAGE_DIR`; `r2` keeps them in the Cloudflare R2 bucket below (see "Stored files")                                          |
| `R2_*`             |                                | Account id, bucket, and the key pair of an R2 API token limited to that bucket with object read and write                                            |

The worker container does not read the whole `.env`: `docker-compose.yml` passes it only the variables it uses
(Whisper, DeepSeek, storage driver and R2 keys, quota and concurrency). A new setting the worker
needs goes there too.
It runs as the unprivileged `bun` user (uid 1000); on Linux, `./storage` must be writable by that uid
(`sudo chown -R 1000:1000 storage` once, if an older root worker created files there).
To update yt-dlp, change its version and checksum in `Dockerfile.worker`.

## Stored files

Keys are the relative paths the database holds (`videos/<id>/source.mp4`, `avatars/<user>.png`), so
both drivers read the same rows. With `r2`:

- File routes check the owner as always, then redirect to a signed link (an hour for the owner, ten
  minutes for a shared clip), so the bytes go from R2 to the browser, never through the app.
- Uploads go straight from the browser to a signed PUT link that only takes the declared size. The
  bucket's CORS rule allows `PUT` with `content-type` and `if-none-match` from the app's origin.
  Add each origin that serves the app (`cf r2 buckets cors update`).
- The CSP allows the account's `r2.cloudflarestorage.com` endpoint; signed links do not work on a
  custom domain.

Switching a running install from `disk` to `r2`:

1. Fill the `R2_*` settings and run `bun run storage:check-r2`; every line must say `ok`.
2. Run `bun run storage:copy-to-r2` (safe to repeat; files already in the bucket are skipped).
3. Stop the worker, run the copy once more for anything written meanwhile, set `STORAGE_DRIVER=r2`,
   and restart the app and the worker.
4. Keep `STORAGE_DIR` until the app has run on R2 for a while, then remove it.

## How it is built

### Format edits with the customer's Claude

After connecting once, the customer picks a format, uploads the raw videos and prepares a batch.
When transcription finishes, they paste one request into their conversation. The authenticated
MCP connector resolves the exact batch title within their account. A general queue lookup does
not acknowledge a batch. The requested batch includes its editing instructions, tool name,
adjustments, audio guidance and references.

Each supported local skill has a short server edition in
`.agents/skills/<name>/references/connector.md`. Keep it aligned with the skill rules and the
worker's plan schema. Vite bundles these files into the server. Local scripts, fonts, music and
workstation instructions stay out of the Docker build. Yap and the retired Hacking format have
their instructions in `src/modules/mcp/server/edit-skills.server.ts`.

Claude selects the takes and can pass them to `get_video_transcript` to preview word times after
cuts. It submits the plan through the format tool. The worker renders it with FFmpeg and the
customer watches or downloads the result in Minhas edições.

### Application structure

- TanStack Start (React + Nitro), TanStack Query and Form, Tailwind v4 + shadcn/ui
- PostgreSQL + Drizzle ORM, Better Auth (email and password)
- pg-boss job queue in PostgreSQL; a separate worker process does the heavy work
- [speaches](https://github.com/speaches-ai/speaches) serves faster-whisper with an OpenAI-compatible API

```
src/
  routes/                  routing only; composes screens from modules
  modules/
    shell/                 app layout, sidebar, home and account pages
    overview/              the Painel numbers and charts
    studio/                the clip editor (captions, trim, render)
    admin/                 accounts, videos and audit for admins
    videos/                the library, new videos, the video page
    processing/            the video pipeline the worker runs
    highlights/            DeepSeek prompt and clip selection
    clips/                 captions (ASS) and rendering with FFmpeg
    transcription/         audio extraction, Whisper, WebVTT captions
    preferences/           default clip count, length and language
    video-records/         the video row, its statuses and transitions
    auth/                  accounts and sessions (Better Auth)
  shared/                  UI kit, server infrastructure, errors, theme
  db/                      database client and schema index
scripts/worker.ts          the worker entry point (runs in its container)
e2e/                       Playwright flows with an axe check
```

Long steps report progress and an estimated time left, and any video can be cancelled while it's processing. Each step of the pipeline saves its result, so **Retry** on a failed video continues where it
stopped instead of starting over (the same goes for **Resume** after cancelling, including a half-finished YouTube download). If the worker restarts in the middle of a job, the video is
queued again automatically.

## Performance

Everything runs on the CPU (faster-whisper has no AMD GPU support, and Docker on Windows
cannot pass an AMD GPU through). Measured on 8 cores:

| Video                   | Transcription | AI selection | Render        | Total               |
| ----------------------- | ------------- | ------------ | ------------- | ------------------- |
| 10 min upload, 720p     | 47s           | 3s           | 9s (4 clips)  | ~1 min              |
| 17 min YouTube, 1080p60 | 45s           | 3s           | 70s (5 clips) | ~2.5 min + download |

What makes it fast:

- Audio is split into 2-minute chunks and 3 are transcribed at once (speaches runs 4 workers of
  2 threads, see `docker-compose.yml`). 10 minutes of audio went from 165s to 51s.
- YouTube downloads prefer H.264, which decodes much faster than AV1/VP9 when rendering, and
  fetch 4 fragments at once.
- Clip encoding uses a shared pool sized by the worker's available CPUs. With eight CPUs, up to
  three clips encode at once. Saving finished clips can overlap the next encode.

Use the Compose environment to tune the worker for the server's CPU budget.

| Setting                                           | Default                            | What it controls                                                                                       |
| ------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `WORKER_CONCURRENCY`                              | 1 in production, 2 locally         | Videos per worker. Each account can process one video at a time across replicas.                       |
| `FFMPEG_CPU_BUDGET`                               | 3 in production, visible CPUs      | CPU count used to size the encoding pool. Set it when the container has a lower CPU time quota.        |
| `CLIP_RENDER_CONCURRENCY`                         | Automatic                          | Parallel FFmpeg runs (clips and format edits) shared by all jobs in one worker process.                |
| `DATABASE_POOL_SIZE`                              | 15 web, 14 worker in production    | Connections of the app's pool. pg-boss keeps its own pool of up to 10 in each process.                 |
| `CLIP_RENDER_THREADS`                             | Automatic                          | Video decoder and encoder threads per FFmpeg process. The filter chain uses one thread.                |
| `CLIP_RENDER_MAX_FPS`                             | Empty                              | Set to `30` to cap exports at 30 fps. Leave empty to use the source frame rate.                        |
| `TRANSCRIPTION_CONCURRENCY`                       | 3                                  | Parallel audio requests shared by all videos in one worker process.                                    |
| `WHISPER__NUM_WORKERS` and `WHISPER__CPU_THREADS` | 3 × 1 in production, 4 × 2 locally | How the Whisper service divides CPU threads across requests.                                           |
| `WHISPER__USE_BATCHED_MODE`                       | `false`                            | Switches Whisper to batched inference. Validate word error rate and caption timing before enabling it. |

On six logical CPUs, the `small` model in `int8` took 19 seconds with three workers and two
threads each, versus 46 seconds with two workers and three threads each. Both had a 6.85% word
error rate on 24 Brazilian Portuguese recordings from the [Google FLEURS test
split](https://huggingface.co/datasets/google/fleurs/blob/main/data/pt_br/test.tsv).
Batched inference raised the word error rate to 11.78%, with differences in word timestamps.

On the same CPU budget, two simultaneous renders produced four 10-second vertical clips with
subtitles in 7.4 seconds at 60 fps and 5.5 seconds with the optional 30 fps cap. A single render
lane took 12.3 seconds at 60 fps. The test used a synthetic 1080p60 source and local files.

With two videos waiting, concurrent processing finished the pair in 57 to 61 seconds versus
66 to 78 seconds one at a time. It took 49 to 53 seconds to produce the first clip of the first
video, versus 32 to 34 seconds one at a time. The test used the same Whisper samples, a simulated
highlight selection delay, and local rendering. Compare these trade-offs with production traffic
before tuning the number of worker slots.

Use the worker's JSON logs to compare settings under comparable load. `Job started` records
the wait after the job became eligible in `queueWaitMs`. `First clip ready` records the time
from requesting processing to storing the first clip in `timeToFirstClipMs`.
`Clip rendered and stored` separates FFmpeg's `encodeDurationMs` from the storage driver's
`storageDurationMs`. Compare the 95th percentile of first-clip latency and count
`Video processing completed` events per hour before increasing video concurrency.

## Production

Dokploy deploys `docker-compose.production.yml` as a Compose service. Each deploy builds the
images, runs `migrate` (Drizzle migrations and the pg-boss schema, as the database owner) and
then starts `web` and `worker`. The web server connects as `nelcota_app`, a role that reads and
writes rows but cannot create, alter or drop anything. The worker connects as `nelcota_worker`,
the same role minus Better Auth's sessions, accounts, verification tokens, signing keys and OAuth
tokens. Media lives in R2; no port but Traefik's is published.

Set these in the service's environment: `POSTGRES_PASSWORD`, `APP_DATABASE_PASSWORD`,
`WORKER_DATABASE_PASSWORD`, `BETTER_AUTH_URL` (the https origin), `BETTER_AUTH_SECRET`,
`R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `DEEPSEEK_API_KEY`,
`TURNSTILE_SITE_KEY` and
`TURNSTILE_SECRET_KEY` (the web server refuses to start in production without them). Optional:
`WHISPER_MODEL`, `WHISPER_LANGUAGE`, `WORKER_CONCURRENCY` (default 1)
and `STORAGE_QUOTA_GIGABYTES`. Generate passwords and the secret with `openssl rand -hex 32`.
To enable Asaas checkout, set `ASAAS_API_KEY` and `ASAAS_WEBHOOK_TOKEN`. Production defaults to
`https://api.asaas.com`. Set `ASAAS_API_URL` to use the sandbox with its keys. Configure Asaas to send
checkout, subscription, and payment events to `/api/webhooks/asaas`.

Two Compose services deploy from CI: `main` to cortes.nelcota.com and `editoroculto` to
editoroculto.com.br. Configure each with GitHub or custom Git as its source, disable Dokploy's
automatic trigger, and keep no GitHub push webhook: a push deploys only after the checks pass. Set
the GitHub Actions variables `DOKPLOY_URL`, `DOKPLOY_COMPOSE_ID` (main's service) and
`DOKPLOY_EDITOR_OCULTO_COMPOSE_ID` (editoroculto's), and the secret `DOKPLOY_API_KEY` with access
to read and update both services, start deployments, and read their status. After the checks, the
deploy job pins the service to a protected tag (`deploy/production/<commit>` for main,
`deploy/production/editoroculto-<commit>` for editoroculto) and verifies the deployed commit.

The app reads the client address from `CF-Connecting-IP`, so web traffic reaches the server only
through a Cloudflare Tunnel: a `cloudflared` container on `dokploy-network` forwards the app's
hostname to Traefik over HTTP (the Dokploy domain has HTTPS off; Cloudflare serves the
certificate). Docker publishes Traefik on 80/443 past ufw, so the `block-direct-web` systemd unit
drops new connections to those ports in the `DOCKER-USER` chain. Only SSH is open.

Keep it that way on any new server: the origin must accept web traffic only from Cloudflare (the
Tunnel, or a firewall that allows only Cloudflare's IP ranges). The sign-in rate limits key on
`CF-Connecting-IP`, and anyone who reaches the origin directly can set that header to any address
and skip both the limits and Cloudflare's WAF rules.

### Hubla external membership

In the web service, set `HUBLA_PRODUCT_ID` to the Editor Oculto product ID and
`HUBLA_WEBHOOK_TOKEN` to the `x-hubla-token` from **Integrations > Automations > Webhook >
Authentication**.
Keep the token in the deployment environment. Neither setting goes to the worker. When both
settings are present, using the editor and its Claude connector requires an active Hubla purchase
or paid Asaas access. The gallery, previous edits and downloads remain available to their owners.
New sign-ups must verify their email. If production used the email-verification bypass in the past,
confirm the ownership of affected accounts before enabling this integration.

Deploy and apply the migrations before configuring Hubla. Add a webhook rule for
`POST <BETTER_AUTH_URL>/api/webhooks/hubla`, select the Editor Oculto product, and choose
**Recommended integration** under **How to send your data**. Enable **Invoice payment succeeded**
(`invoice.payment_succeeded`) and **Invoice refunded** (`invoice.refunded`). The Hubla rule test
checks HTTP delivery without changing access. Use a controlled checkout and full refund to verify
access with the same verified email in Editor Oculto.

An approved purchase can arrive before the account exists. The buyer signs in or creates an
account with the email used at checkout. A full refund revokes access from its own invoice. Other
valid purchases and existing paid Asaas access still count. Each invoice is recorded once, so a
late approval cannot restore a refunded purchase.

The monthly subscription (R$ 49,90) is also sold through Hubla: the subscribe button opens the
checkout link in `SUBSCRIPTION_CHECKOUT_URL` (`src/modules/billing/model/subscription-plan.ts`).
Set `HUBLA_SUBSCRIPTION_PRODUCT_ID` to that product's ID and select it in the same webhook rule.
Each paid invoice, the first one and every renewal, gives access for one month plus the grace
days, so a canceled or unpaid subscription ends on its own. Asaas still renews and cancels the
subscriptions opened there before.

### Editor Oculto trial access

With the Hubla access requirement enabled, set `EDITOR_TRIAL_EMAILS` in the web service to a
comma-separated list of the cohort's addresses and `EDITOR_TRIAL_EXPIRES_AT` to the cutoff in ISO
8601 with a timezone, such as
`2027-01-15T18:00:00-03:00`. Set both values together. Each participant signs in with their
listed, verified email. Until the cutoff, they can use the editor and its Claude connector
without a purchase. Removing an address and redeploying the web service ends
that account's trial early. Confirm ownership of any legacy account created while email
verification was bypassed before adding it to the trial.

## Limits

- Uploads up to 5 GB; videos up to 3 hours.
- Clips between 15 and 90 seconds (the AI aims for 20–60).
- Vertical framing is a center crop; it does not follow faces yet.
