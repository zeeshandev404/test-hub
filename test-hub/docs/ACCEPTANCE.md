# Acceptance Checklist — Status at delivery

Verified by: `npm test` (9 Vitest tests), `npm run typecheck` (all workspaces), `npm run build` (83 web routes), live smoke test of API + web (health, homepage, job page, sitemap, admin login/metrics, guess generation).

## Implemented and working
- [x] Professional homepage (hero, search, exams, agencies, departments, subjects, guess generator, daily quiz, typing, past papers, how-it-works, FAQ)
- [x] Responsive desktop/mobile UI, mobile drawer, touch-friendly exam interface
- [x] Global navigation (7 sections) and categorized global search
- [x] Registration/login, email verification, forgot/reset, rotating refresh tokens, RBAC
- [x] Student dashboard (tests, average, best, subject performance, weak subjects, bookmarks, saved papers, typing, streak days, recommendation, export, delete account)
- [x] Secure admin panel (role-gated API + UI, live metrics, CRUD for 12 content modules, audit logs)
- [x] Testing agency directory (PPSC, FPSC, NTS, OTS, PTS, ETEA, CTS, SPSC; admin can add more)
- [x] Department directory (14 seeded; admin can add more)
- [x] Job preparation pages (18 posts; overview, eligibility note, pattern, syllabus distribution, mock test, past papers, related jobs, SEO URLs)
- [x] Subject-wise preparation (10 subjects, full topic trees) and topic-wise MCQs with explanations, difficulty, bookmarks
- [x] Past papers library (filters, detail page, PDF preview/download/print, answer key, source, solved/verified flags, admin upload) — intentionally seeded empty
- [x] CSV/Excel MCQ import (template, preview, validation, duplicate detection, error report, draft insert)
- [x] Online examination engine (timer, palette, mark-for-review, auto-save, auto-submit, negative marking, randomized questions/options, server scoring, subject breakdown, review)
- [x] Guess paper generator (job + custom modes, exact 100% validation with auto-correct, largest-remainder allocation, no duplicates, honest shortfalls, multiple versions, print/PDF, save)
- [x] Syllabus paste + PDF extraction (AI when configured; labelled rule-based fallback; editable review)
- [x] English + Urdu typing tests (levels, durations, live WPM/accuracy, personal best, history, leaderboard API)
- [x] AI educational assistant + study plan (provider abstraction, graceful unconfigured state, usage logging)
- [x] Current affairs + articles (editor-published, source-referenced)
- [x] SEO: SSG/ISR, dynamic metadata, canonicals, sitemap, robots, breadcrumbs/FAQ schema, clean URLs, 404 handling
- [x] GA4 + Search Console verification readiness; internal analytics events + admin charts
- [x] AdSense readiness: env publisher ID, ads.txt, admin slot manager, safe placements, exam exclusion, no fake ads
- [x] Legal/policy pages (About, Contact, Privacy, Terms, Editorial, Copyright, Content Sources)
- [x] API documentation (OpenAPI JSON + docs page), consistent envelopes, pagination, rate limiting, helmet/CORS, NoSQL-injection sanitisation, file validation
- [x] 24+ Mongoose models with indexes/text indexes; seed system distinguishing demonstration vs verified content
- [x] Automated tests (Vitest) + Playwright smoke specs; production build; deployment/env docs

## Requires your external accounts/credentials (documented, not faked)
- [ ] MongoDB Atlas URI (until then: seeded in-memory demo mode)
- [ ] Real email provider (Resend) for verification/reset mail in production
- [ ] AI API key for AI syllabus analysis/assistant (rule-based fallbacks work without it)
- [ ] S3/Cloudinary adapter credentials for multi-instance file storage (local disk works single-instance)
- [ ] Google OAuth client ID if you want Google sign-in (endpoint reports unconfigured honestly)
- [ ] GA4 measurement ID, Search Console verification, AdSense publisher/slot IDs after approval
- [ ] A verified MCQ bank + genuine past papers (import/upload via admin) — demonstration MCQs are labelled
- [ ] Custom domain + hosting (Vercel web, Render/Railway API guides in DEPLOYMENT.md)

## Known limitations to plan next
- Admin content editor is JSON-based (full field control) rather than a WYSIWYG rich-text editor.
- Scanned-image syllabus PDFs need OCR; the API says so instead of guessing.
- Notifications are in-app; email notification campaigns are prepared via the email abstraction but not scheduled.
- Rs. 100 JazzCash guess-paper payments are built (orders/payments/entitlements, signed hosted checkout, verified callback, admin sales view, refund policy page); live selling waits on the owner's JazzCash merchant credentials. See docs/PAYMENTS-JAZZCASH.md. Premium memberships remain future scope.
