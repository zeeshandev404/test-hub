# Test Hub — Deployment Guide

Test Hub is a monorepo with two long-running Node processes plus a database:

| Piece | What | Port | Start command |
|---|---|---|---|
| Web | Next.js (`apps/web`) | `3000` (or `$PORT`) | `next start` |
| API | Express (`apps/api`) | `$PORT`, default `4000` | `node apps/api/dist/index.js` |
| DB | MongoDB Atlas **M0 free** (external, always) | — | `MONGODB_URI` env var |

Health check: `GET https://<api-domain>/health` must return
`"database":"mongodb"`. If it says `"in-memory-demo"`, `MONGODB_URI` is missing
and nothing is being saved — fix that before anything else.

**Zero-cost rule:** every path below runs on free tiers or hosting already paid
for. No paid plan is required anywhere (`render.yaml` is pinned to `plan: free`).
The only unavoidable deduction in the whole system is JazzCash's per-transaction
commission on the Rs. 100 guess paper (see `docs/PAYMENTS-JAZZCASH.md`).

**Secrets rule:** env var *names* are documented here; *values* go only into the
hosting panel / server `.env`. Never into git, chat, or screenshots.

Owner-only steps (accounts, documents, content) are listed in
`docs/OWNER-CHECKLIST.md`. This file is the technical how-to for each path.

---

## Which path?

| Your situation | Path |
|---|---|
| Hostinger **VPS** (or any VPS) | **A — Docker on VPS** (recommended if you have it: everything in one place, no sleep) |
| Hostinger **Cloud / Node.js hosting** with Node app support | **B — Hostinger Node apps** (two apps), or web on Hostinger + API on Render free |
| Hostinger **Shared** (no Node app support, or very limited) | **B2 — web on Vercel free + API on Render free**; keep Hostinger for domain/email only. Shared PHP-style hosting cannot run this app properly — see honest limits in B |
| No paid hosting at all | **C — Vercel free (web) + Render free (API) + Atlas free** |
| Any other Linux server | **D — generic VPS** (= path A, or bare Node + systemd notes) |

In **all** paths the database is MongoDB Atlas free M0. Never try to run MongoDB
on shared hosting; it isn't offered and the API expects an external `MONGODB_URI`.

First boot (any path): the API seeds authorities, departments, subjects, topics,
jobs, syllabi, roles and clearly-labelled demonstration MCQs into empty
collections. It never overwrites existing data. Set `ADMIN_EMAIL` +
`ADMIN_PASSWORD` before first boot to create the admin account, log in once,
then **delete `ADMIN_PASSWORD`** from env and redeploy/restart.

---

## Environment variables (all paths)

Templates: root `.env.example` (Docker/VPS), `apps/api/.env.example`,
`apps/web/.env.example`. `NEXT_PUBLIC_*` values are **baked into the web bundle
at build time** — changing one means rebuilding/redeploying the web, not just
restarting it. They are public; never put a secret in them.

### API (server-side, secret unless noted)

| Name | Required | Notes |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `PORT` | host sets it | API listens on `$PORT`, default `4000`. On Render/Hostinger Node apps the platform injects it — don't hardcode |
| `TRUST_PROXY` | no | Leave unset behind Caddy/Nginx/Render/Hostinger (correct client IPs for rate limiting); `false` only if the API is exposed directly |
| `MONGODB_URI` | yes | Atlas connection string incl. db name (`.../testhub?...`). Without it: in-memory demo, data lost on restart |
| `JWT_SECRET` | yes | Long random string (`openssl rand -hex 32`). Changing it logs everyone out |
| `REFRESH_TOKEN_SECRET` | yes | Different long random string |
| `FRONTEND_URL` | yes | Exact public origin of the web, e.g. `https://yourdomain.pk` (CORS + email links). Comma-separate multiple origins. Scheme+domain must match exactly |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | first boot | Creates admin once; then remove `ADMIN_PASSWORD` |
| `EMAIL_PROVIDER` | no | `console` (log only, default) or `resend` for real mail |
| `RESEND_API_KEY`, `EMAIL_FROM` | with resend | Free Resend tier; `EMAIL_FROM` domain must be verified in Resend (DNS records) |
| `AI_PROVIDER` | no | `openai-compatible` |
| `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | no | **Free-tier key only** (Gemini: `https://generativelanguage.googleapis.com/v1beta/openai`; Groq: `https://api.groq.com/openai/v1`). No key = rule-based fallbacks, Rs. 0. See `docs/AI.md` |
| `STORAGE_PROVIDER` | no | `local` (uploads on disk/volume). Other values return an honest 501 until an adapter is enabled in code |
| `GOOGLE_CLIENT_ID` | no | Optional Google sign-in; empty = endpoint reports unconfigured |
| `JAZZCASH_MERCHANT_ID`, `JAZZCASH_PASSWORD`, `JAZZCASH_INTEGRITY_SALT` | for payments | From JazzCash sandbox/merchant dashboard. See `docs/PAYMENTS-JAZZCASH.md` |
| `JAZZCASH_ENV` | for payments | `sandbox` while testing, `production` when live |
| `JAZZCASH_RETURN_URL` | for payments | `https://<api-domain>/api/payments/jazzcash/return` — must match the URL registered in the JazzCash dashboard |
| `API_PUBLIC_URL` | for payments | `https://<api-domain>` |
| `PAYMENTS_TEST_MODE` | **never in prod** | Local testing only; auto-disabled in production. Do not set on live hosting |

### Web (public, build-time)

| Name | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | yes | `https://yourdomain.pk` (canonicals, sitemap, SEO) |
| `NEXT_PUBLIC_API_URL` | yes | `https://api.yourdomain.pk` (no trailing slash) |
| `NEXT_PUBLIC_GA_ID` | no | GA4 measurement ID |
| `NEXT_PUBLIC_ADSENSE_CLIENT_ID` | no | `ca-pub-…` after AdSense approval (`docs/ADSENSE.md`) |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | no | Search Console verification token |

Where to set them: **Hostinger** hPanel → Node.js app → Environment variables
(VPS: root `.env` file) · **Render** service → Environment · **Vercel** project →
Settings → Environment Variables.

---

## Path A — Hostinger VPS with Docker (recommended on a VPS)

Uses the repo's `Dockerfile` (targets `api`/`web`) + `docker-compose.yml`.
Containers bind to `127.0.0.1:3000` (web) and `127.0.0.1:4000` (API); a reverse
proxy in front provides the domain + HTTPS. Uploads persist in the
`api-uploads` Docker volume; data lives in Atlas.

1. **DNS first** (so HTTPS can be issued): point `yourdomain.pk` and
   `www` A records, and `api.yourdomain.pk` A record, at the VPS IP.
2. SSH into the VPS, install Docker if the Hostinger template didn't include it
   (`curl -fsSL https://get.docker.com | sh` on Ubuntu/Debian).
3. Get the code and configure:
   ```bash
   git clone https://github.com/zeeshandev404/test-hub.git
   cd test-hub
   cp .env.example .env
   nano .env        # fill real values; NEXT_PUBLIC_API_URL=https://api.yourdomain.pk etc.
   ```
4. Build and start (first build takes a few minutes; Next.js build wants
   ~1–2 GB RAM — on a 1 GB VPS add a 2 GB swap file first or the build may be
   killed):
   ```bash
   docker compose up -d --build
   docker compose ps          # both services "healthy"
   curl http://127.0.0.1:4000/health
   ```
5. **Reverse proxy + HTTPS — Caddy (easiest, automatic Let's Encrypt):**
   install Caddy, then `/etc/caddy/Caddyfile`:
   ```
   yourdomain.pk, www.yourdomain.pk {
       reverse_proxy 127.0.0.1:3000
   }
   api.yourdomain.pk {
       reverse_proxy 127.0.0.1:4000
   }
   ```
   `systemctl reload caddy`. Certificates are obtained/renewed automatically
   once DNS points at the VPS.
   **Nginx alternative:** two `server` blocks proxying to 3000/4000, then
   `certbot --nginx -d yourdomain.pk -d www.yourdomain.pk -d api.yourdomain.pk`
   for free Let's Encrypt HTTPS. Set `client_max_body_size 20m;` on the API
   block so past-paper PDF uploads aren't rejected.
6. Verify: `https://api.yourdomain.pk/health` → `"database":"mongodb"`, open the
   site, log in as admin, then remove `ADMIN_PASSWORD` from `.env` and
   `docker compose up -d` again.
7. **Update/redeploy later:**
   ```bash
   git pull
   docker compose up -d --build     # rebuilds changed images, restarts
   docker image prune -f            # optional: reclaim disk
   ```
   Changed a `NEXT_PUBLIC_*` value? The `--build` above already rebakes it.

## Path B — Hostinger Shared/Cloud with Node.js app support

Hostinger's Cloud and some shared plans offer "Node.js app" in hPanel (via
Passenger). Test Hub needs **two** long-running processes (web + API), so:

- **B1, two Node apps (if the plan allows ≥2 apps):**
  - App 1 (API): application root = repo root, startup file
    `apps/api/dist/index.js`, after building (below). Domain:
    `api.yourdomain.pk` subdomain. Env vars: the API table above. The platform
    injects `PORT`; the API honours it.
  - App 2 (web): application root = `apps/web`, startup command effectively
    `next start` — Passenger usually wants a startup *file*; if it can't run
    `next start` directly, this plan can't host the Next.js server cleanly and
    B2 is the honest option.
  - Build step: shared hosting rarely gives a real shell/CI. Build **locally or
    in GitHub**, then upload the repo including `packages/shared/dist`,
    `apps/api/dist`, `apps/web/.next` and run `npm install --omit=dev` in
    hPanel's Node app screen (or upload `node_modules` — large, slow, fragile).
    Set `NEXT_PUBLIC_*` **before** building the web.
- **B2, split (often the pragmatic choice):** web on **Vercel free**, API on
  **Render free** (Path C), Hostinger keeps the domain + email. Point DNS at
  Vercel as it instructs. Zero extra cost, no shared-hosting Node limits.

**Honest limits of shared/cloud Node hosting:**
- Some plans kill/idle-stop long-running processes, cap CPU/RAM per app, and
  limit concurrent processes — a Next.js server + API can hit these under real
  traffic. Symptoms: random 503s, slow first load after idle.
- Build memory: `next build` may exceed plan RAM; build elsewhere and upload
  artifacts (B1 note above).
- No Docker, no custom reverse proxy, no system packages. HTTPS is Hostinger's
  free SSL (enable in hPanel → SSL) — fine.
- MongoDB must be external Atlas (true on every path).
- Uploads go to the app's disk (`uploads/` under the API working directory);
  they survive redeploys only if you don't overwrite that folder — back it up.
- If hPanel shows **no Node.js option at all**, the plan cannot run Test Hub.
  Use Path C and keep Hostinger for domain/email, or upgrade to a VPS (Path A).
  Do not try to force it via `.htaccess`/PHP tricks.

## Path C — Fully free: Vercel (web) + Render free (API) + Atlas free

Step-by-step with screenshots-level detail: `docs/PRODUCTION-SETUP.md`. Summary:

1. Atlas M0 free cluster + user + `0.0.0.0/0` network access (Render IPs are dynamic).
2. Render → New → Blueprint → this repo. `render.yaml` creates `test-hub-api` on
   **`plan: free`** with `/health` checks; fill the `sync: false` env vars in the
   dashboard. `JWT_SECRET`/`REFRESH_TOKEN_SECRET` are auto-generated.
3. Vercel → import repo → **Root Directory `apps/web`** (`apps/web/vercel.json`
   already sets monorepo install/build commands) → set `NEXT_PUBLIC_API_URL` to
   the Render URL and `NEXT_PUBLIC_SITE_URL` to the Vercel/custom domain.
4. Set Render's `FRONTEND_URL` to the final web origin; redeploy API.
5. Custom domain: add it in Vercel, create the DNS records Vercel shows at your
   registrar (Hostinger DNS panel if the domain lives there). HTTPS is automatic
   on both Vercel and Render. Optionally add `api.yourdomain.pk` as a Render
   custom domain and point `NEXT_PUBLIC_API_URL`/`JAZZCASH_RETURN_URL` at it.

Free-tier realities: Render free spins down after ~15 min idle (first request
then takes ~1 min — students will notice; a free uptime pinger hitting
`/health` every 10 min reduces this but check Render's current free terms).
Vercel hobby is fine for this scale. Atlas M0 is 512 MB — plenty for MCQs/orders;
watch it as past-paper metadata grows (PDFs themselves are files, not DB rows).

## Path D — Generic VPS without Docker

Same as Path A minus containers: Node 20 LTS, clone, `npm ci && npm run build`,
then run both processes under systemd (or PM2) with env from a root `.env`/unit
`EnvironmentFile`, Caddy/Nginx in front as in Path A step 5. Update =
`git pull && npm ci && npm run build && systemctl restart test-hub-api test-hub-web`.
Docker (Path A) is preferred: identical environment, one-command rollback by
rebuilding the previous commit.

---

## Domain & DNS basics

- `yourdomain.pk` + `www` → web host; `api.yourdomain.pk` → API host.
- VPS: A records to the server IP. Vercel/Render: use exactly the A/CNAME
  records their dashboards show.
- DNS changes take minutes to a few hours. HTTPS (Let's Encrypt via
  Caddy/certbot, or platform-managed on Vercel/Render/Hostinger) only issues
  after DNS resolves to the right place — set DNS first, then enable SSL.
- After the domain is final, update **all** of: `FRONTEND_URL`,
  `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_API_URL` (+ rebuild web),
  `API_PUBLIC_URL`, `JAZZCASH_RETURN_URL` and the JazzCash dashboard return URL.

## Backups

- **Database:** Atlas M0 has limited/no automated backup — take a manual
  `mongodump` with your connection string on a schedule you control (e.g.
  weekly from your PC) and keep copies outside Atlas. Test a restore once
  (`mongorestore` into a scratch database) so the backup is proven, not assumed.
- **Uploads:** VPS — back up the `api-uploads` volume
  (`docker run --rm -v test-hub_api-uploads:/data -v "$PWD":/backup alpine tar czf /backup/uploads.tgz -C /data .`);
  shared hosting — download the API `uploads/` folder. On Render free, local
  disk is **ephemeral**: uploaded PDFs vanish on redeploy/restart. If past-paper
  uploads matter before a VPS, that's a real limitation of the free path —
  plan uploads around it or move the API to the VPS.
- **Secrets:** keep a copy of env values in a password manager. Losing
  `JWT_SECRET` just logs users out; losing JazzCash/Atlas credentials means
  re-issuing them from those dashboards.

## Post-deploy verification (every path)

```bash
node scripts/check-production.mjs https://api.yourdomain.pk https://yourdomain.pk
```
All checks PASS, including `"database":"mongodb"`. Then manually: register a
student, log in as admin (then remove `ADMIN_PASSWORD`), import a small MCQ CSV,
run a JazzCash sandbox purchase if configured, submit
`https://yourdomain.pk/sitemap.xml` in Google Search Console. Only after real
content is live, apply for AdSense (`docs/ADSENSE.md`).

## Troubleshooting

| Symptom | Likely cause |
|---|---|
| `/health` says `in-memory-demo` | `MONGODB_URI` missing/misspelled on the API host |
| API logs `bad auth` | Wrong DB password in URI, or password contains `@ # /` — URL-encode it or regenerate an alphanumeric one |
| API times out connecting to Atlas | Atlas Network Access doesn't allow the host (`0.0.0.0/0` for dynamic-IP hosts) |
| Web loads, data empty, CORS errors | `FRONTEND_URL` ≠ actual web origin (scheme + domain must match exactly) |
| Web still calls old API URL after env change | `NEXT_PUBLIC_*` is build-time: rebuild/redeploy the web |
| Login works, refresh fails after redeploy | JWT secrets changed — don't regenerate them casually |
| First request very slow | Render free sleep, or shared-hosting idle stop — expected on free/shared |
| PDF upload fails with 413 | Reverse-proxy body limit — raise `client_max_body_size` (Nginx) |
| JazzCash return fails / paper not unlocked | `JAZZCASH_RETURN_URL` ≠ dashboard URL, or env not `production` with live credentials (`docs/PAYMENTS-JAZZCASH.md`) |
| Docker build killed / OOM on small VPS | Add swap (Path A step 4) or build images elsewhere and pull |
