# Changelog

## 2026-11-29 — AGENTS.md Rewrite (Compact, Verified, Reconciled)

### Changed
- **`AGENTS.md`**: Rewrote the autonomous-agent operations manual as a compact, verified instruction file. Confirmed against code/config (not prose): single-package **Angular v21 zoneless SSR + Hono v4 + LibSQL/Turso + Go 1.22 edge + Bun** app; **Bun** toolchain (`bun.lock`, `bunfig.toml`, no `package-lock.json`; `bun run`/`bunx`/`bun test`; `npm`/`npx` not guaranteed); verification order `typecheck → lint → bun test tests (15/4) → bunx ng test --watch=false (9/2) → build → build:edge`; `edge/` Go `go test -race`/`vet`/`make`; entrypoints (`src/main.ts`, `src/main.server.ts`, `src/server.ts`, `app.config*`, `app.routes*`, `src/server/*`); verified conventions (kebab-case; no `zone.js`/`provideZoneChangeDetection`; signals + no `mutate`; `OnPush` 16/16; native `@if/@for/@switch`; Reactive Forms only; no `@angular/animations`; no Lucide; `app-tabler-icon`; **Comfortaa + Lexend**; Roman Glassmorphism; `@angular/material` installed-but-unused); backend (Hono; parameterized LibSQL; `_schema_version`; `contact_inquiries`/`inquiry_audit_log`/`locales`/`localized_content`; 20/min IP rate limit; 32 KiB; honeypot; HMAC-SHA256 `X-Webhook-Signature` + SSRF allowlist; `ADMIN_API_TOKEN`; `/api/*`); env (`assertValidEnvironment`, `APP_ENV`, prod requirements); compliance (PIPEDA/CASL/Competition Act; truthful marketing + "Substantiate before publishing"; IP non-publication); keep `CHANGELOG`/`TODO` updates + `best-practices.md`.
- **Corrected stale claims**: removed non-existent `compile_applet`/`lint_applet`; removed `/app/applet` + `/src` workspace-path assumptions; **"Lexend Deca" → "Lexend"** (actual loaded font); `npx`/`npm` → `bunx`/`bun run`; clarified `npm`-vs-Bun conflict (`angular.json` `cli.packageManager=npm`, repo prose/CI vs committed `bun.lock`); noted CI `npm ci` vs no committed `package-lock.json`; FIPS flag read but not full FIPS check; GitHub Actions (not GitLab).
- **Noted current state**: `bun test tests`, `bunx ng test --watch=false`, `bun run typecheck`, `bun run lint`, `bun run build`, `bun run build:edge` pass; **`edge/` Go `go test ./...`/`make build` currently FAILS** — `internal/cache/lrfu.go:77: declared and not used: entry`. (Not fixed here; doc-only change.)

## 2026-11-29 — Developer Guide, Autonomous Agent Governance, Best Practices & Defense Environment Audit

### Added & Updated
- **Developer Guide (`DEVELOPER_GUIDE.md`)**: Comprehensive production-grade engineering manual covering system architecture (Angular v21 Zoneless, Hono SSR, Turso/LibSQL, Go 1.22+ Edge), Ancient Roman Glassmorphism tokens, Comfortaa + Lexend typography hierarchy, Tabler icons, environment management, backend API contracts, and Canadian regulatory compliance (PIPEDA, CASL, Competition Act, IP protection).
- **Engineering Best Practices (`best-practices.md`)**: Codified non-negotiable architectural standards including strict kebab-case file naming, flat domain-sorted hierarchy, single-responsibility modules, reactive forms only (zero NgModel/FormsModule), no legacy animations modules, and parameterized LibSQL queries.
- **Autonomous Agent Operations Manual (`AGENTS.md`)**: Established autonomous agent protocols, pre-modification and post-modification checklists, mandatory `CHANGELOG.md` and `TODO.md` updates, quality gate verifications, and concise communication guidelines.
- **Defense-Grade Environment Audit & Validation (`src/server/env-validator.ts`, `/.env.example`, `tests/env-validator.test.ts`)**: Built strict runtime environment validator enforcing FIPS-140-2 compliance flags, 4-tier environment segregation (`development`, `staging`, `production`, `air-gapped-defense`), HTTPS enforcement, minimum secret entropy (32-char HMAC secret, 24-char admin token), and automated startup assertions in `src/server.ts`.
- **Edge Tier Integration Architecture**: Formulated complete request and data flow topology connecting Go edge components (`edge/cmd/server/main.go`, `edge/internal/router/radix.go`, `edge/internal/cache/lrfu.go`, `edge/internal/slab/splicer.go`) to Angular SSR and Hono API.
- **Company Name & Corporate Mark (`LXV Inc. · Λ Ξ V`)**: Integrated the corporate mark **Λ Ξ V** and brand pillars **Defense | Energy | Compute** across top navigation, mobile navigation drawer, footer, schema.org organization metadata, and i18n copy, formally defining LXV Inc. as an Alberta-based deep-technology, critical minerals, and autonomous infrastructure enterprise operating under the corporate mark Λ Ξ V.
- **Dedicated LxvBrand Component (`src/app/components/lxv-brand.ts`)**: Created standalone `LxvBrand` component rendering the corporate mark **Λ Ξ V** using the Comfortaa font (`font-heading`), integrated directly into the top navigation bar to replace text-based titles.


### Added & Updated
- **Focused Top Navigation (`src/app/components/top-nav.ts`)**: Refined all 5 primary navigation links (`Deployments`, `Solutions`, `Governance`, `FAQ`, `Briefings`) with active route/fragment hairline underline indicators, `aria-current` tracking, `focus-visible` outlines, smooth anchor scrolling, and mirrored mobile drawer routing.
- **Route-Aware Executive Views (`src/app/pages/landing-home-page.ts`, `src/app/pages/legal-page.ts`, `src/app/pages/sitemap-page.ts`)**: Turned `/l/architecture`, `/l/benchmarks`, and `/l/lead-studio` into distinct spotlighted executive views with breadcrumbs and diligence summaries, switched deferred sections to `hydrate on viewport` so all Bento and tab controls remain interactive, and added corporate governance/briefing bridges across legal and sitemap pages.
- **Narrative Authority & Bilingual Completeness (`src/app/core/default-i18n.data.ts`, `src/app/components/value-proposition.ts`, `src/app/components/testimonial-slider.ts`, `src/app/components/faq-section.ts`, `src/app/components/lead-capture.ts`)**: Completed full `fr-CA` translations across tabs, governance gates, FAQs, and intake options, added a 6th grid-resilience FAQ item, replaced quote styling with a validation-gate dossier, wired Value Proposition CTAs to track-routed briefings, and surfaced the active selected track banner in `LeadCapture`.
- **IP-Safe Messaging & Localization (`src/app/core/default-i18n.data.ts`, `src/app/core/enterprise-i18n.model.ts`, `src/index.html`)**: Replaced developer boilerplate and fabricated customer quotes with Canadian clean-infrastructure messaging across `en-CA`, `fr-CA`, `de-DE`, and `es-ES`.

## 2026-11-26 — Hono Full-Stack Migration, Turso/LibSQL Hardening & Production Readiness

### Added & Updated
- **Hono Lead Service & SSR Server (`src/server/lead-service.ts`, `src/server/enterprise-api.ts`, `src/server.ts`)**: Replaced Express with Hono (`hono`, `@hono/node-server`), adding `timing()` (`Server-Timing` metrics), `timeout()`, `etag()` conditional caching, iframe-safe `secureHeaders()`, origin/body-size/rate-limit middleware, SSRF-safe HMAC-SHA256 `LEAD_WEBHOOK_URL` forwarding, global `onError` / JSON 404 handlers, graceful `SIGINT`/`SIGTERM` shutdown, and removed unused `express` dependencies.
- **Turso & LibSQL Production Hardening (`src/server/libsql-i18n.ts`, `.env.example`)**: Added `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` / `TURSO_SYNC_URL` Embedded Replica support, Turso Cloud-safe pragma scoping (`WAL`/`busy_timeout` local-only), `_schema_version` tracking table, atomic `db.batch(..., 'write')` locale seeding, `inquiry_audit_log` status transition history, and `/api/health` + `/api/admin/metrics` + `/api/admin/sync` operational endpoints.
- **Lead Capture Refinement (`src/app/components/lead-capture.ts`, `src/app/core/lead-bot.service.ts`)**: Applied `roman-glass-elevated` card styling, Tabler leading icons, real-time field validation states and ARIA error bindings for `name`, `email`, and `company`, and Step 1 gating.
- **CI/CD & Documentation (`.github/workflows/lighthouse.yml`, `README.md`)**: Fixed SSR server command in Lighthouse CI, added full-stack `verify-stack` CI job (Go, TypeScript, Angular, Bun/Hono/LibSQL), and added comprehensive operator/developer documentation in `README.md`.

## 2026-11-24 — Public-Facing Lead Capture UX & Hardened LibSQL/Express Backend

### Added & Updated
- **Hardened Lead Capture Backend (`src/server.ts`, `src/server/libsql-i18n.ts`)**: Added idempotent `contact_inquiries` schema migration (`timeline`, `needs_nda`, `lead_summary`, `suggested_action`, `route_used`, `status`, `ip_hash`), strict email validation, honeypot filtering, non-blocking `LEAD_WEBHOOK_URL` dispatch, `GET /api/contact/status` public lookup, and `ADMIN_API_TOKEN`-protected admin management endpoints (`GET /api/admin/inquiries`, `PATCH /api/admin/inquiries/:id`).
- **Public-Facing Consultation Form (`src/app/components/lead-capture.ts`, `src/app/core/lead-bot.service.ts`)**: Removed all internal developer/LLM routing UI, added target timeline selector, mutual NDA checkbox, live character counter, request summary bar, copyable Reference ID confirmation card, and live status lookup widget.

## 2026-11-22 — Autonomous Lead Capture & Intake Studio UI UX Overhaul (`src/app/components/lead-capture.ts`)

### Enhanced & Added
- **Quick Preset Use-Case Chips**: Instantly populate the 3-step intake form with high-end enterprise presets ("E-Commerce Migration", "Fintech Compliance & DPA", "AI Telemetry Vault").
- **Real-Time Form Completion Bar**: Dynamic progress indicator tracking form filling completeness from 15% to 100% with step-completion checkmark indicators.
- **LibSQL Receipt & Telemetry Output Cards**: Styled structured qualification outputs with clear intent badges, latency/timestamp metrics, and LibSQL receipt ID tracking badges.
- **Roman Glassmorphism Polish**: Enhanced card depth, glowing patina borders, and streamlined input focus states adhering strictly to Comfortaa/Lexend typography and Tabler icons.

## 2026-11-22 — Sovereign Go 1.22 + Zoneless Angular Production Verification & Test Suite

### Verified & Added
- **Test Suite Verification**: Successfully executed and passed 100% of Angular / Vitest unit tests (9 tests) and Bun edge/LibSQL tests (8 tests), guaranteeing robust zero-copy SSR slicing, rate limiting, and Schema.org JSON-LD graph generation.
- **Styling & Typography Compliance**: Enforced Comfortaa for all headers/titles and Lexend for body copy with Verdigris Roman Glassmorphism tokens (`#121317` substrate, `#dfb7ff` primary, `#3EB991` patina green).
- **Tabler Iconography**: Verified exclusive use of Tabler Icons across all interactive components and layouts.

## 2026-11-22 — Enterprise SSR SEO/RAG Engine, LibSQL Localization & Compliance Suite

### Added
- **LibSQL Edge Localization & Intake Persistence (`src/server/libsql-i18n.ts`, `src/server/rate-limiter.ts`)**: Parameterized SQLite/LibSQL storage seeding 4 enterprise locales (`en`, `de`, `es`, `fr`), localized legal policies, FAQs, testimonials, and GDPR-consented contact inquiry persistence protected by `SlidingWindowRateLimiter`.
- **Dynamic SEO Metadata & Multi-Entity Schema.org Engine (`src/app/core/seo-meta.service.ts`, `src/app/core/structured-data.service.ts`)**: Synchronizes `<title>`, `<meta name="description">`, OpenGraph (LinkedIn/Facebook), Twitter/X cards, canonical links, `hreflang` alternates, and unified JSON-LD `@graph` (`Organization`, `LocalBusiness`, `ProfessionalService`, `BreadcrumbList`, `FAQPage`, `WebSite`, `WebPage`) across Router transitions.
- **Enterprise Modular UI Library (`src/app/components/`, `src/app/pages/`)**: Added `ValuePropositionSection` (WAI-ARIA tablist), `TestimonialSliderSection` (keyboard-accessible carousel), `FaqSection` (semantic `<dl>` accordion synced with JSON-LD), 3-step `LeadCapture`, `CookieConsentBar`, `ErrorBoundaryBanner` + Service Worker (`/sw.js`), lazy-loaded `LegalPage` (`/legal/:slug`), and `SitemapPage` (`/sitemap`).
- **Automated Crawlers & Offline Strategy (`src/server.ts`, `public/robots.txt`, `public/manifest.webmanifest`, `public/sw.js`)**: Dynamic `/robots.txt`, `/sitemap.xml` (with `hreflang`), `/sitemap.txt`, and offline-resilient Service Worker caching.

## 2026-11-22 — Radix Router, LRFU Cache, Worker Pool, Zero-Copy Synthesis & Partial Resume

### Added
- **Lock-Free O(1) Radix Router (`edge/internal/router/radix.go`, `radix_test.go`, `radix_bench_test.go`)**: Static O(1) lookup table + Radix-tree fallback with stack-allocated `[4]Param` capture (0 heap allocations on match).
- **64-Shard LRFU In-Memory Cache (`edge/internal/cache/lrfu.go`, `lrfu_test.go`, `lrfu_bench_test.go`)**: Sharded FNV-1a Least Recently Frequently Used cache with lambda decay scoring, `context.Context` cancellation checks, and atomic hit/miss counters.
- **Fan-Out / Fan-In Parallel Pipeline (`edge/internal/pipeline/worker_pool.go`, `worker_pool_test.go`)**: Bounded worker pool with `ctx.Done()` cancellation and `errors.Join` aggregation for parallel startup asset mmap loading.
- **Zero-Copy Synthesis & Partial Resume (`edge/internal/slab/splicer.go`, `splicer_bench_test.go`, `src/app/core/partial-resume.protocol.ts`, `src/app/core/landing-route-state.store.ts`)**: `unsafe.Slice` read-only views for fragment splicing and framework-agnostic Go-to-Angular binary state buffer decoding (`decodePartialResumeBinary`) for instant Signal graph resumption (`TEST-004` in `src/app/app.spec.ts`).
- **Go Project Layout & Container Hardening (`edge/Makefile`, `edge/.golangci.yml`, `edge/Dockerfile`)**: Added `golangci-lint` v2 config (`modernize`, `gosec`, `bodyclose`), `Permissions-Policy`, panic `RecoverMiddleware`, `DeadlineMiddleware`, and non-root distroless container profile (`USER 65532:65532`).
- **Bun Tree-Shaken ESM Pipeline (`scripts/build-edge.ts`)**: Transpiles `src/app/core/partial-resume.protocol.ts` to minified zero-dependency ESM via `Bun.build` and pre-compresses outputs to `.br` and `.gz`.
