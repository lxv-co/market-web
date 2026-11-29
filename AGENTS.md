# AGENTS.md

LXV Inc. "Sovereign AI & Autonomous Platform" (`ai-studio-angular-app`) — a single-package (not a monorepo) **Angular v21 zoneless SSR + Hono + LibSQL/Turso** app with a **Go 1.22 edge module** and a **Bun** edge pipeline. Brand mark **Λ Ξ V** / LXV Inc. Read `best-practices.md` (and this file) before editing; `DEVELOPER_GUIDE.md` + `README.md` go deeper. Where prose conflicts with code/config, trust code. (`best-practices.md`/`DEVELOPER_GUIDE.md` still contain stale bits: "Lexend Deca" → actually **Lexend**; `compile_applet`/`lint_applet` don't exist; `npm`/`npx` → use Bun.)

## Commands

**Package manager: Bun** (`bun.lock`, `bunfig.toml`; no `package-lock.json`; `angular.json` `cli.packageManager` says `npm`, but Bun is the committed toolchain and repo prose/CI show `npm`/`npx` equivalents). `bun install`. Run scripts `bun run <script>`, CLI `bunx <tool>`. `npm`/`npx` may be blocked.

Verify in this order (mirrors `.github/workflows/lighthouse.yml`; GitHub Actions, no GitLab here):

- `bun run typecheck` — `tsc --noEmit`. Strict TS (`strict`, `strictTemplates`, `noImplicitOverride`, `noPropertyAccessFromIndexSignature`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `isolatedModules`, `experimentalDecorators`, `skipLibCheck`, target ES2022, module preserve); `tsconfig.app.json` + `tsconfig.spec.json` (`vitest/globals`).
- `bun run lint` — `ng lint` angular-eslint over `src/**/*.ts|html`; `app` prefix; component selectors kebab-case, directive selectors camelCase; template + a11y rules.
- `bun test tests` — Bun server/edge suite `tests/*.test.ts` (alias `bun run test:server`; currently **15 pass / 4 files**; `bun test tests/lead-service.test.ts` for one file). `bunfig.toml` sets 90% line/fn coverage thresholds when `--coverage`.
- `bunx ng test --watch=false` — Angular **Vitest** `@angular/build:unit-test` (`npx ng test --watch=false` equiv; currently **9 pass / 2 files**: `app.spec.ts`, `lead-bot.service.spec.ts`).
- `bun run build` — `ng build` production → `dist/app` (SSR `dist/app/server/server.mjs`; budgets; `@angular/build:application`, `outputMode: server`).
- `bun run build:edge` — `scripts/build-edge.ts` (`Bun.build` + brotli/gzip) → `dist/edge`.
- Serve SSR: `PORT=3000 bun run serve:ssr:app` (`node dist/app/server/server.mjs`; **default PORT 4000**). Dev `bun run dev` (`ng serve --port=3000 --host=0.0.0.0`; `DISABLE_HMR` disables live reload). `bun run start` = `ng serve`.
- Verify health before editing: `bun test tests` + `bunx ng test --watch=false`. `compile_applet`/`lint_applet` do **not** exist; production build is `bun run build`.

CI order (Go first, then): `typecheck → lint → build → build:edge → test:server`. CI uses `npm ci` on GitHub (but no `package-lock.json` is committed) + Bun for `test:server`/`build:edge`. Lighthouse CI requires 100 perf/a11y/best-practices/SEO, FCP ≤ 300ms, on `/` and `/l/architecture`.

## `edge/` Go module

Separate `go 1.22` module `github.com/sovereign-edge/landing-engine`. `cd edge && make test` (`go test -race -covermode=atomic -v ./...`), `make vet`, `make build` (`bin/sovereign-edge`), `make bench`, `make lint` (golangci-lint, `edge/.golangci.yml`); CI also builds `cmd/canonical` (`go build ./cmd/canonical`) + `cmd/server`. Binaries `cmd/server`, `cmd/canonical`; `internal/{cache,httpedge,pipeline,router,seo,slab}`. **Repo-local Go skills** in `.agents/skills/`. Run a single package `go test ./internal/router`, single test `-run`. **Currently `go test ./...` / `make build` FAILS**: `internal/cache/lrfu.go:77: declared and not used: entry` (unused `entry, ok := s.items[key]`).

## Architecture / entrypoints

- Not a monorepo. `src/app` Angular v21; `src/app/components`, `src/app/core`, `src/app/pages`. `src/server` Hono+LibSQL backend. `src/assets`, `public/` (static → assets), output `dist/`.
- `src/main.ts` browser bootstrap; `src/main.server.ts` SSR `bootstrapApplication` + `BootstrapContext`; `src/server.ts` full-stack Node+Hono entry: `assertValidEnvironment()`, `createEnterpriseHonoApp()`, `AngularNodeAppEngine`, `serveStatic`, `app.all('*')` SSR + `x-angular-ssr-miss`, `reqHandler` (`createNodeRequestHandler`), `isMainModule`, `serve`, SIGINT/SIGTERM shutdown.
- `app.config.ts` providers (`provideBrowserGlobalErrorListeners`, `provideRouter` + `withComponentInputBinding` + `withInMemoryScrolling`, `provideClientHydration(withIncrementalHydration(), withEventReplay())`, `ErrorHandler`→`ErrorBoundaryService`); `app.config.server.ts` `provideServerRendering(withRoutes(serverRoutes))`; **no zone provider**.
- Routes `app.routes.ts`: `''`, `l/:slug`, `legal/:slug`, `sitemap`, `**`→`''`, lazy `loadComponent`; SSR `app.routes.server.ts` `RenderMode.Server` for `**`; root `<app-root>`. App component `src/app/app.ts`.
- `src/server/enterprise-api.ts` `createEnterpriseHonoApp()` (Hono v4 `@hono/node-server`; `timing`/`etag`/`secureHeaders`/body-limit/origin/rate-limit; `/api/*`; `/robots.txt`,`/sitemap.xml`,`/sitemap.txt`,`/api/health`,`/api/locales`,`/api/i18n/:locale`; `/api/admin/*` bearer). `src/server/lead-service.ts` `createLeadHonoRoutes()` (`/api/contact`,`/api/leads`,`/api/lead-analyze`,`/api/contact/status`; `sanitizeField`,`validateWebhookUrl`,`forwardLeadToWebhook`,`runLeadAnalysis`,`extractClientIp`,`createRateLimitMiddleware`,`leadOriginGuardMiddleware`). `libsql-i18n.ts` schema+migrations+i18n+LibSQL. `rate-limiter.ts`. `env-validator.ts`.
- i18n locales seeded `en`,`de`,`es`,`fr`. `src/app/core` services/stores (`seo-meta`,`structured-data`,`locale.store`,`consent`,`lead-bot`,`landing-route-state.store`,`error-boundary`). SEO + JSON-LD `@graph`; CSP nonce; `partial-resume` binary; `app-tabler-icon`.

## Frontend conventions (verified)

- **Zoneless**; no `zone.js`, no `provideZoneChangeDetection`. **Signals** `signal`/`computed`; `set`/`update`, no `mutate`. `ChangeDetectionStrategy.OnPush` on every component (16/16). Native control flow `@if`/`@for`/`@switch`; no `*ngIf`/`*ngFor`. `@defer` + incremental hydration.
- **Reactive Forms only**; no `ngModel`, no `FormsModule`; `ReactiveFormsModule`. 
- **No `@angular/animations` / `@angular/platform-browser/animations`**; CSS transitions, Tailwind, `motion`. Respect `prefers-reduced-motion`.
- **Kebab-case** files/dirs; single responsibility; flat domain-sorted; component classes PascalCase; no redundant `.component.ts`/`.service.ts`. `app` selector prefix.
- **Typography: Comfortaa (headings/titles) + Lexend (body/inputs/readouts)** — NOT "Lexend Deca". Google Fonts in `src/index.html`; `src/styles.css`. Tailwind CSS v4 (`@import "tailwindcss"`, `@tailwindcss/postcss`). **Roman Glassmorphism** `.roman-glass`, `src/styles.css` tokens; tabular nums. (Full tokens → `best-practices.md`.)
- **Tabler icons exclusively** (`@tabler/icons`, `app-tabler-icon`); no Lucide. (`@angular/material`/`@angular/cdk` are installed but unused.) 
- No JS regex in templates; don't split tags across block braces. `@angular/forms` only via ReactiveForms.

## Backend & data (Hono + LibSQL/Turso)

- LibSQL `@libsql/client`. `LIBSQL_URL`/`TURSO_DATABASE_URL`, `LIBSQL_AUTH_TOKEN`/`TURSO_AUTH_TOKEN`, `LIBSQL_SYNC_URL`/`TURSO_SYNC_URL`, `TURSO_SYNC_INTERVAL`; default `file:./data/enterprise-i18n.db`; remote `libsql://`/`https://` requires token. Embedded replica `db.sync()`; `POST /api/admin/sync`. Local-only `journal_mode=WAL`, `busy_timeout=5000`.
- **Parameterized SQL only**; `db.execute({ sql, args })`, `db.batch(...,'write')`, `?`; no string interpolation/concat. Idempotent `CREATE TABLE/INDEX IF NOT EXISTS`; `_schema_version`; tables `locales`,`localized_content`,`contact_inquiries`,`inquiry_audit_log`. Append status mutations to `inquiry_audit_log`.
- Lead intake: sanitize + length-bound + strip control chars; **32 KiB** body; honeypot; origin guard; **sliding-window 20 req/min/IP**; `POST /api/contact` (`name`,`email`,`company`,`message`,`consentAccepted`,...) → 201 + `receiptId`; `/api/leads`; `GET /api/contact/status`. `inquiry_audit_log` IP hash + timestamp.
- Outbound `LEAD_WEBHOOK_URL`: **HMAC-SHA256** `X-Webhook-Signature: sha256=<hex>` over `${X-Webhook-Timestamp}.${rawBody}` (+`X-Webhook-Event`,`X-Webhook-Delivery`,`X-Webhook-Timestamp`); **SSRF** `LEAD_WEBHOOK_ALLOWED_HOSTS` allowlist + private-IP/metadata block; HTTPS in prod; `LEAD_WEBHOOK_SECRET` ≥32. (App *sends* signed webhooks; receivers should verify HMAC in constant time.) Admin `Authorization: Bearer <ADMIN_API_TOKEN>` (≥24, constant-time `timingSafeEqual`); `/api/admin/inquiries`,`PATCH`,`/api/admin/metrics`. Structured `{ error }`, proper status codes.
- LLM keys **server-side only**: `GEMINI_API_KEY`,`OPENAI_API_KEY`,`ANTHROPIC_API_KEY`,`ADMIN_API_TOKEN`,`LIBSQL_AUTH_TOKEN`,`LEAD_WEBHOOK_SECRET`; never to browser; deterministic fallback if unset.

## Environment & secrets

- **No plain-text secrets**; no hardcoded keys; `.env` not committed; template `.env.example`. Server-only vars not exposed to client. 
- Validate at startup `assertValidEnvironment()` (`src/server/env-validator.ts`, `src/server.ts`); `validateEnvironment`. `NODE_ENV`; `APP_ENV` = `development`|`staging`|`production`|`air-gapped-defense`; `PORT` (1-65535, default 4000); `APP_URL`. **production/air-gapped**: HTTPS `APP_URL`, `LIBSQL_AUTH_TOKEN` for remote, `LEAD_WEBHOOK_SECRET`≥32 + HTTPS webhook, `ADMIN_API_TOKEN`≥24, `GEMINI_API_KEY` required in prod CI; `FIPS_COMPLIANCE_MODE`, `SECURITY_AUDIT_LOGGING`, `SECRET_ROTATION_INTERVAL_DAYS`. (Note: FIPS flag is read, not a full FIPS check.) Fatal throw in prod CI; warnings otherwise.

## Compliance & IP (marketing site)

- **Truthful marketing / Competition Act**: substantiate all performance/claims; mark unverified claims *"Substantiate before publishing"*. 
- **IP safety**: never publish proprietary wellsite coordinates/UWIs, thermodynamic formulas/setpoints, chemical fluid ratios, internal dispatch algorithms. 
- **PIPEDA/Alberta PIPA + CASL**: collect only necessary data; separate inquiry consent from marketing; **never pre-check marketing consent**; opt-in. `consentAccepted` required; optional `caslConsent`; `needsNda`. Bilingual `en-CA`/`fr-CA` (+`de-DE`,`es-ES`); cookie consent `CookieConsentBar`. (Details `DEVELOPER_GUIDE.md`.)

## Conventions & process

- **Update `CHANGELOG.md`** (dated `YYYY-MM-DD`, domain-sorted, every decision/fix/feature) and **`TODO.md`** (check off + roadmap) on every change. Keep existing docs; don't delete. 
- Concise final responses (≤2-3 plain sentences); omit raw logs/snippets; report what ran + what didn't. 
- Kebab-case; no new deps without need; no secrets; verify real behavior (run commands) over guessing. 
- Reference sources: `best-practices.md`, `DEVELOPER_GUIDE.md`, `README.md`, `.env.example`, `.github/workflows/lighthouse.yml`, `edge/Makefile`, `.agents/skills/`. No `compile_applet`/`lint_applet`. `/app/applet` paths are stale; repo root is this dir; `npm`/`npx` → `bun`/`bunx`.
