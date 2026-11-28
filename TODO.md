# Project TODO

- [x] **TASK-001..015**: Zoneless Angular v21, Verdigris design tokens, inline Tabler SVGs, and deterministic lead capture studio
- [x] **EDGE-001**: Lock-free O(1) static + Radix-tree router (`edge/internal/router/radix.go`) & HTTP/2 `103 Early Hints`
- [x] **EDGE-002**: POSIX `syscall.Mmap` (`//go:build unix`) + portable `os.ReadFile` (`//go:build !unix`) loader
- [x] **EDGE-003**: Pooled `bytes.Buffer` zero-copy (`unsafe.Slice`) SSR slab splicer & CVE-2026-54267 escaping
- [x] **EDGE-004**: 64-shard LRFU in-memory cache + Fan-out/Fan-in worker pool + `slog` panic recovery & context deadlines
- [x] **EDGE-005**: Security headers (`CSP` nonce + Trusted Types, `HSTS`, `Permissions-Policy`, `COOP`, bfcache `Cache-Control`) & non-root `Dockerfile`
- [x] **BUN-001**: `scripts/build-edge.ts` (`Bun.build` tree-shaken ESM + `brotliCompressSync` quality 11 + `Bun.gzipSync`)
- [x] **NG-001**: `LandingRouteAndStateStore` Partial Resume binary decoder + `@defer (hydrate never / on interaction)` + `NgOptimizedImage`
- [x] **ENT-001**: `SeoMetaService` + `StructuredDataService` multi-entity Schema.org `@graph` (`Organization`, `LocalBusiness`, `ProfessionalService`, `BreadcrumbList`, `FAQPage`)
- [x] **ENT-002**: LibSQL edge localization store (`locales`, `localized_content`, `contact_inquiries`) + `SlidingWindowRateLimiter`
- [x] **ENT-003**: Enterprise Value Propositions, B2B Testimonial Carousel, WAI-ARIA FAQ, 3-step Data-Driven Intake Form, Legal (`/legal/:slug`), Cookie Consent & Offline Service Worker
- [x] **TEST & BENCH**: Vitest Zoneless unit tests + Bun edge & LibSQL tests + Go `_test.go` / `_bench_test.go` suites
- [x] **ENT-004**: Autonomous Lead Capture & Intake Studio UI/UX Overhaul (Presets, real-time completion progress bar, LibSQL receipt cards, Roman Glassmorphism polish)
- [x] **CI-GO**: Run `cd edge && make test && make bench && make lint` in CI with Go 1.22+ and `golangci-lint` installed
- [x] **ENT-005**: Public-facing consultation UX, timeline & NDA workflow, honeypot anti-spam, status lookup (`/api/contact/status`), webhook dispatch, and token-protected admin inquiry management (`/api/admin/inquiries`)
- [x] **HONO-001**: Full Express-to-Hono migration (`src/server.ts`, `enterprise-api.ts`, `lead-service.ts`), `Server-Timing`, `ETag`, `timeout`, `secureHeaders`, and SSRF-safe HMAC webhook forwarding
- [x] **TURSO-001**: Turso Cloud & Embedded Replica compatibility, `_schema_version`, atomic `db.batch` seeding, `inquiry_audit_log`, and `/api/admin/metrics` + `/api/admin/sync`
- [x] **DOCS-001**: Production `README.md`, updated `.env.example`, and fixed full-stack CI + Lighthouse workflow (`.github/workflows/lighthouse.yml`)
- [x] **LANDING-001**: IP-safe Canadian clean-infrastructure positioning, buyer-track hero routing, NDA data-room & CASL-compliant briefing UX, and `en-CA`/`fr-CA` compliance notices
- [x] **NAV-001 / VIEW-001**: Focused top-nav active route/fragment indicators, dedicated executive view framing across `/l/architecture`, `/l/benchmarks`, `/l/lead-studio`, `/legal/:slug`, `/sitemap`, and full `fr-CA` localization

