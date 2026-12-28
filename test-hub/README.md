# Test Hub

Pakistan's competitive-examination preparation platform: PPSC / FPSC / SPSC / KPPSC / BPSC / AJKPSC / NTS / OTS / PTS / ETEA / CTS job preparation (NCCIA, FIA, Police, FBR, NADRA and more), past papers library, subject-wise MCQs, Rs. 100 JazzCash guess papers (5-question free preview, server-side unlock), computer-based mock tests, English & Urdu typing lab, student dashboard, admin panel with sales reporting, SEO architecture and Google AdSense readiness. Built to run at zero cost: free MongoDB Atlas, free hosting tiers, rule-based guess papers (optional free-tier AI key).

## Architecture

```
apps/web        Next.js 15 (App Router) + React 19 + TypeScript + Tailwind — SSG/ISR public pages
apps/api        Node + Express + TypeScript REST API — auth, exam engine, guess papers, admin, AI
packages/shared Shared types, catalogue seed, distribution/scoring/typing logic (unit-tested)
docs/           Deployment, AdSense, AI, typing rules, acceptance checklist
```

Database: **MongoDB Atlas via Mongoose** (24+ models in `apps/api/src/models.ts`). If `MONGODB_URI` is empty the API runs on a seeded in-memory store so the whole product can be evaluated immediately — data resets on restart. Set the URI for production persistence; reference data seeds itself once.

## Quick start

```bash
npm install
cp apps/api/.env.example apps/api/.env     # set JWT secrets; optionally MONGODB_URI + ADMIN_*
cp apps/web/.env.example apps/web/.env.local
npm run dev        # API on :4000, web on :3000
```

Open http://localhost:3000. API docs: http://localhost:4000/api/docs · Health: http://localhost:4000/health

Create the first admin by setting `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `apps/api/.env` before first boot, then remove the password from env.

## Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Run API + web together |
| `npm run build` | Production build (shared → API → web) |
| `npm test` | Vitest suite: distribution, scoring, typing, syllabus parsing, API flows |
| `npm run seed` | Seed/verify reference data and print counts |
| `npm run typecheck` | TypeScript across all workspaces |
| `npm run test:e2e -w @testhub/web` | Playwright smoke tests (needs dev servers + `npx playwright install`) |

## What works out of the box

- Homepage, job directory (agency/department/post), subject library with topic MCQs + explanations
- Guess papers: job papers are Rs. 100 via JazzCash Hosted Checkout (free 5-question preview without answers, entitlement-gated full paper with answers/explanations, HMAC-verified idempotent callbacks, refund policy page); custom-syllabus generator free; syllabus paste/PDF analysis (free-tier AI when configured, labelled rule-based fallback), exact percentage allocation, honest shortfall reporting, print/PDF
- Exam engine: timer, palette, mark-for-review, auto-save, auto-submit, negative marking, server-side scoring, answer keys never sent during an active test
- Typing lab: English + Urdu (RTL), live WPM/accuracy, personal best, history, leaderboard API
- Auth: register/login, email verification, forgot/reset, rotating refresh tokens, RBAC (student/moderator/admin), data export, account deletion
- Admin: live metrics, content CRUD for all modules, CSV/Excel MCQ import with preview/validation/duplicate detection, past-paper PDF upload, ad manager, analytics, audit logs
- SEO: SSG/ISR, dynamic metadata, canonicals, sitemap.xml, robots.txt, breadcrumbs + FAQ structured data, clean URLs
- AdSense-ready: publisher ID via env, slot manager in admin, ads.txt route, no ads in exams/typing, **no fake ads when unconfigured**

## Honest-data rules (by design)

- Seeded MCQs are original **demonstration** questions, labelled in the UI and `contentOrigin: "demonstration"`. Import a verified bank via Admin → MCQ import.
- **No past papers are seeded** — historical papers must be uploaded by an admin with source/permission.
- No fake statistics, testimonials, ratings or analytics anywhere.
- Guess papers are predicted practice papers; the UI and API say so.

## External configuration still required for production

MongoDB Atlas URI, JWT secrets, JazzCash merchant credentials, email provider (optional), free-tier AI key (optional), AdSense publisher/slot IDs after approval, domain/hosting. **Owner: start with `docs/OWNER-CHECKLIST.md`** (simple Roman Urdu, step by step). Deployment paths — Hostinger (shared/cloud/VPS), free Vercel + Render, generic VPS/Docker — are in `docs/DEPLOYMENT.md`; JazzCash in `docs/PAYMENTS-JAZZCASH.md`; AdSense in `docs/ADSENSE.md`; AI in `docs/AI.md`.

AdSense approval, Google rankings and revenue are **not** guaranteed by this codebase; it is built to be review-ready and policy-compliant.
