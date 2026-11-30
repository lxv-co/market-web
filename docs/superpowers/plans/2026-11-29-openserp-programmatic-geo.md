# OpenSERP Programmatic + Competitor-Alternative Pages (Phase 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use `subagent-driven-development` (recommended) or `executing-plans` to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Phase 1 of `docs/superpowers/specs/2026-11-29-openserp-programmatic-geo-design.md`: an offline Bun OpenSERP collector + LibSQL store + Angular v21 SSR rendering of strictly-gated `programmatic_pages` + `competitor_pages` at `/guides/:slug`, `/vs/:competitor`, and (1-v-many) `/alternatives/:competitor`. Phase 2 `geo_snapshots` is a separate later plan.

**Architecture:** `scripts/collect-seo.ts` (Bun) reads `data/keywords.json` + `data/competitors.json`, researches via real `karust/openserp` v2.2.0, and writes **draft** LibSQL rows (`status:'draft'`); it never auto-publishes. `src/server/openserp.ts` is a thin typed client (real endpoints, v2 envelope, `serp_features`, throttle/backoff, per-engine fallback, `OPENSERP_BASE_URL` trimmed root, `Authorization: Bearer` only when `OPENSERP_API_KEY` non-empty). `src/server/seo-pages.ts` reads/validates/publishes; `src/server/seo-pages-api.ts` exposes JSON; Angular SSR pages render only `status:'published'` + `substantiated` + `word_count≥500`, else real **HTTP 404** (`RESPONSE_INIT`); `SeoMetaService` + `StructuredDataService` emit canonical + safe JSON-LD; `/sitemap.xml`/`/sitemap.txt` include only published, **untranslated English-only** pages without `?lang=`/`de|es|fr` `hreflang`; `?lang=*` canonicalizes to clean English. Offline; never request-time OpenSERP.

**Tech Stack:** Angular **v21** zoneless SSR (`@angular/build:application`, `RenderMode.Server`, `provideServerRendering`), **Hono v4**, **@libsql/client** (parameterized, `_schema_version`), **Bun** + `bun test`, **Vitest** for Angular, **karust/openserp v2.2.0**, TypeScript strict. **Bun** (no `npm`/`npx`). Kebab-case; OnPush; signals; `@if/@for`; no `@angular/animations`; no `ngModel`/`FormsModule`; **Tabler `app-tabler-icon`**; **Comfortaa + Lexend**.

**Spec:** `docs/superpowers/specs/2026-11-29-openserp-programmatic-geo-design.md` (approved §4.12 a–d).

## Global Constraints

- Repo `/home/titan/orca/market-web`; single-package; not a monorepo; `app-root`; `RenderMode.Server` `**`; no `zone.js`; no `provideZoneChangeDetection`. 
- `src/server/env-validator.ts` `assertValidEnvironment()`; add `OPENSERP_BASE_URL` (default `http://127.0.0.1:7000`, trim trailing `/`) + `OPENSERP_API_KEY` (optional, server-only, never logged/returned); `.env.example`. 
- **karust/openserp v2.2.0 real endpoints only**: `GET /{engine}/search`,`GET /{engine}/image`,`POST /{engine}/parse`,`GET /mega/search`,`GET /mega/image`,`GET /mega/engines`,`GET/POST /extract`,`POST /extract/batch`,`GET /health`,`GET /ready`. engine `google|yandex|baidu|bing|duck|ecosia`; **`duck`**=DuckDuckGo (**not `/duckduckgo/search`**); `duckduckgo`/`ddg` ok in mega `engines`. **Phase-1 engines `google,bing,duck`** (+optional). `format=json`. `features=true`. `extract=N`. No fake endpoints; schema-accurate mocks. 
- `OPENSERP_BASE_URL` trimmed root; local OSS no `/v1`; **Cloud `https://api.openserp.org/v1`**→`/v1/...`; `Authorization: Bearer` **only if `OPENSERP_API_KEY` non-empty**; no inbound key on vanilla; `security:[]`. 
- **v2 envelope** `{query,meta,results,serp_features,pagination}`; `meta.{request_id,requested_at,took_ms,engines_failed,engine_errors,version,partial,total_results}`; `pagination.{page,has_more,next_start}`. `Result` requires `id,rank,type,title,url,display_url,snippet,domain,favicon,position,engine`; `type` not `ad` bool; `snippet` not `description`. `serp_features[]` `{id,engine,type,text,links,source_result_ids,position,confidence,extracted_at}` incl `ai_summary`,`answer_box`. errors `{error,code,message,reason}` 400/403/429/502/503/504/500. **throttle + retry/backoff + per-engine fallback.** 
- **Extraction**: `extract=N` / `/extract` / `/extract/batch`; `extracted.{format:'markdown',content}` / `page_content`; `mode=auto|fast|rendered`. (Bun fallback optional; authored prose is source-of-truth; never publish raw scraped snippets.) 
- **LibSQL**: `@libsql/client`; parameterized `db.execute({sql,args})`,`db.batch(...,'write')`,`?`; no string SQL concat; `CREATE TABLE/INDEX IF NOT EXISTS`; `_schema_version` **CURRENT_SCHEMA_VERSION 2→3**; append-only. local-only WAL + `busy_timeout=5000`. `LIBSQL_URL`/`TURSO_DATABASE_URL`; default `file:./data/enterprise-i18n.db`. 
- **`programmatic_pages`** `(id, slug UNIQUE, title, category, keyword, audience, authored_sections_json, unique_data_json, faqs_json, sources_json, meta_json, status, word_count, created_at, updated_at)`. **`competitor_pages`** `(id, slug UNIQUE, competitor_name, domain, category, summary, authored_sections_json, facts_json, comparison_json, faqs_json, sources_json, status, word_count, created_at, updated_at)`. `status:'draft'|'published'`. 
- **Seed** `data/keywords.json` + `data/competitors.json` (committed, not secret; not `data/*.db`); imported to LibSQL. **Published-count quota 0** in committed data; seed **2–3 `draft`**; never expose placeholder; **nothing auto-published**; human verifies + publishes. 
- **Publishing gate (recompute at read)**: `status==='published'` + `substantiated` + **word_count = total rendered authored+substantiated words (excl. chrome/JSON-LD; no raw scraped; no duplicated blocks; inclusive ≥500; target 500–1,000+; `MIN_WORDS=500`)**. `/guides/`≥500+sources. `/vs/`≥500+**≥1 substantiated competitor fact + ≥1 verified own fact** (`category` match). `/alternatives/`≥500+**≥2 substantiated same-`category` competitors + ≥1 substantiated fact each**. Unsubstantiated facts filtered. **Draft/below-min/missing → real HTTP 404 + sitemap exclusion.** Never render `"Substantiate before publishing"`. 
- **Substantiation `sourceUrl`**: competitor facts → **external authoritative primary OR credible 3rd-party; never our domain**; own facts → **public first-party own live route/repo OR external**; no superlatives; `substantiated:true` = manual assertion. No proprietary IP (wellsite coords/UWIs, thermodynamics, fluid ratios, dispatch). No self-serving `Review`. 
- **Routes**: `/vs/:competitor`, `/guides/:slug`, `/alternatives/:competitor`; lazy `loadComponent`; `app-root`; keep `l/:slug`,`legal/:slug`,`sitemap`. `/alternatives/` only 1-v-many; not `/vs`+`/alternatives` near-dup. 
- **JSON-LD**: safe `JSON.stringify` escaping `<>&`; `BreadcrumbList`+`WebPage`+**`Article`** (+`FAQPage` genuine per-page)+`SoftwareApplication` only verified `Offer`. No self-serving `Review`, no unpriced `Product`. (Existing global `Organization/LocalBusiness/ProfessionalService/WebSite/...` + global `FAQPage` unchanged.) 
- **i18n**: **English-only body Phase-1**; `?lang=` chrome works; canonical strips query (`?lang=*`→clean English canonical); `normalizeUrlPath`. **Do NOT emit `de/es/fr` `hreflang` or `?lang=` sitemap for untranslated SEO pages**; `x-default`→English; per-locale `hreflang` **only for actually-translated bodies**; schema `slug UNIQUE`, no `locale`, **extensible**. `SUPPORTED_LOCALES`. (Overrides `AGENTS.md` bilingual prose; verified no per-page translations.) 
- **`RESPONSE_INIT`** (`@angular/core`, `InjectionToken<ResponseInit|null>`, optional inject) set `status:404`. `REQUEST` (`@angular/core`, optional). `SeoMetaService.RouteSeoOverride` `{title,description,canonicalPath,breadcrumbName}`. 
- **Truthful marketing / no `Substantiate before publishing` on public pages / `*"Substantiate before publishing"*` for internal only.** Update `CHANGELOG.md` + `TODO.md`. 
- **Do NOT `git commit` unless explicitly authorized** (repo policy: no commits unless asked); `git commit` steps in tasks are *conditional* — stage but don't commit. 
- **Gates**: `bun test tests`, `bunx ng test --watch=false`, `bun run typecheck`, `bun run lint`, `bun run build`, `bun run build:edge`, Lighthouse-100. **No touch `edge/` Go; pre-existing `internal/cache/lrfu.go:77` out of scope.** Kebab-case. No secrets. 

## Review Focus

1. **Draft vs published + minimums**: `status:'draft'`, missing `substantiated`, `word_count<500`, `/vs` missing substantiated own+competitor, `/alternatives` <2 same-category substantiated, missing `sourceUrl` → **HTTP 404 + sitemap exclusion + JSON-LD omission**; **`status:'published'` test-DB fixtures render HTTP 200**. 
2. **OpenSERP schema accuracy + no fake endpoints**: mocks match v2.2.0 (`snippet`,`type`,`id`,`display_url`,`position`,`engine`, envelope, `serp_features`, `extracted`, errors); real `/duck/search` not `/duckduckgo`; no `/extract` mock if not called; throttle/backoff/fallback. 
3. **i18n/hreflang**: `?lang=*` canonical→clean English; untranslated SEO pages emit **no** `de/es/fr` `hreflang`/`?lang=` sitemap; per-locale only when translated; `x-default`. 
4. **Safe JSON-LD**: no self-serving `Review`, no unpriced `Product`, `SoftwareApplication` only with verified `Offer`, `FAQPage` genuine, `<>&` escaped; `Article`+`BreadcrumbList`. 
5. **Offline + no auto-publish + no secrets**: collector never on request path, never publishes; `OPENSERP_API_KEY` optional + only sent if non-empty + never logged; base trim; truthful/IP-safe; `_schema_version` + idempotent SQL; `bun test`+`ng test`+`lint`+`build`+Lighthouse stay green; `edge/` Go untouched. 

---

## File Structure

Create: `data/keywords.json`, `data/competitors.json`, `src/server/openserp.ts`, `src/server/seo-pages.ts`, `src/server/seo-pages-api.ts`, `src/server/seo-pages-migration.ts`, `src/app/core/seo-page.store.ts`, `src/app/core/seo-page.resolver.ts`, `src/app/pages/guides-page.ts`, `src/app/pages/competitor-comparison-page.ts`, `src/app/pages/competitor-alternatives-page.ts`, `scripts/collect-seo.ts`, `tests/openserp.test.ts`, `tests/seo-pages.test.ts`, `tests/seo-pages-api.test.ts`, `tests/collect-seo.test.ts`, `src/app/pages/guides-page.spec.ts`, `src/app/pages/competitor-comparison-page.spec.ts`, `src/app/pages/competitor-alternatives-page.spec.ts`, `src/app/core/seo-page.store.spec.ts`. Modify: `src/server/env-validator.ts`, `src/server/enterprise-api.ts`, `src/server/libsql-i18n.ts`, `src/app/app.routes.ts`, `src/app/core/seo-meta.service.ts`, `src/app/core/structured-data.service.ts`, `src/app/app.spec.ts`, `.env.example`, `CHANGELOG.md`, `TODO.md`. (No `edge/`.)

---

## Phase 0 — Baseline

### Task 0: Verify green baseline
- [ ] **Step 1:** `cd /home/titan/orca/market-web && bun test tests` → 15 pass/4; `bunx ng test --watch=false` → 9 pass/2; `bun run typecheck`; `bun run lint`. Expected PASS. 
- [ ] **Step 2:** Confirm `edge/` Go already fails `go test ./...` (`internal/cache/lrfu.go:77`); **do not touch**. 
- [ ] **Step 3:** Commit nothing (baseline).

---

## Phase 1 — Contracts & schema

### Task 1: `src/server/openserp.ts` — typed `karust/openserp` v2.2.0 client
**Files:** Create `src/server/openserp.ts`; Test `tests/openserp.test.ts`. 
**Interfaces — Produces:** 
- types `OpenSerpResult`,`OpenSerpSerpFeature`,`OpenSerpEnvelope`,`OpenSerpExtracted`,`OpenSerpExtractResult`,`OpenSerpError`. 
- `normalizeBaseUrl(raw: string | undefined): string` (default `http://127.0.0.1:7000`, strip trailing `/`). 
- `authHeaders(apiKey: string | undefined): Record<string,string>` (`{}` or `{Authorization:`Bearer ${k}`}` only if `k?.trim()` non-empty). 
- `class OpenSerpClient { constructor(baseUrl, apiKey?, fetchImpl?, opts?: {minIntervalMs?, maxRetries?}) ; search(engine, params): Promise<OpenSerpEnvelope>; megaSearch(params): Promise<OpenSerpEnvelope>; extract(url, params?): Promise<OpenSerpExtractResult>; extractBatch(urls, params?): Promise<OpenSerpExtractResult[]>; }`. `engine` = `google|bing|duck|ecosia|yandex|baidu`. 
- real paths `/{engine}/search`,`/mega/search`,`/extract`,`/extract/batch`; `features=true`; `format=json`; `text`,`lang`,`region`,`limit`,`start`,`extract`,`extract_mode`,`site`,`date`. throttle + retry/backoff on 429/502/503/504 + `engines_failed`; **no fake endpoints**. **Consumes:** `process.env`. 

- [ ] **Step 1: Write failing tests** `tests/openserp.test.ts`: `normalizeBaseUrl` trims trailing `/`, default; local no `/v1`, Cloud `https://api.openserp.org/v1`→`/v1/...`; `authHeaders` empty→`{}`, non-empty→Bearer; `fetchImpl` stub returns schema-accurate v2.2.0 envelope (`results` w/ `id,rank,type,title,url,display_url,snippet,domain,favicon,position,engine`, `serp_features` `ai_summary`+`answer_box`, `meta`, `pagination`); assert calls real `/google/search`,`/bing/search`,`/duck/search`,`/mega/search`,`/extract`,`/extract/batch`, **not** `/duckduckgo`; `features=true`; retry on 429→success; per-engine fallback; errors `{error,code,reason}`; `OPENSERP_API_KEY` only sent if non-empty. 
- [ ] **Step 2:** run `bun test tests/openserp.test.ts -v`; FAIL (not defined). 
- [ ] **Step 3: Implement** `src/server/openserp.ts`. 
- [ ] **Step 4:** `bun test tests/openserp.test.ts`; PASS. 
- [ ] **Step 5:** `git add ... && git commit -m "feat(seo): karust/openserp v2.2.0 typed client"`. 

### Task 2: `src/server/seo-pages.ts` — types + publishing gate + word count
**Files:** Create `src/server/seo-pages.ts`; Test `tests/seo-pages.test.ts`. 
**Interfaces — Produces:** `MIN_WORDS=500`,`ALTERNATIVES_MIN_COMPETITORS=2`,`type SeoStatus='draft'|'published'`,`AuthoredSection`,`SeoSource`,`SeoFact`,`Faq`,`ProgrammaticPage`,`CompetitorPage`,`CompetitorAlternatives`. `countWords(text:string):number`,`renderedWordCount(page):number`,`substantiatedFacts(facts:SeoFact[]):SeoFact[]`,`isOwnDomain(url,ownHosts)`,`isCompetitorSourceOk(url,ownHosts)`,`isPublishedProgrammatic(p):boolean`,`isPublishedCompetitor(c):boolean`,`isPublishedAlternatives(alts:CompetitorPage[]):boolean`,`filterPublished`. 
**Consumes:** repo truthful/IP policy. 

- [ ] **Step 1: Write failing tests** `tests/seo-pages.test.ts`: `countWords`/unique-not-required-but-no-duplicated-blocks; `renderedWordCount` excl chrome/JSON-LD/raw-scraped; inclusive `MIN_WORDS=500`, target 500–1000; `substantiatedFacts` keeps only `substantiated:true`+`sourceUrl`; `/guides` needs ≥500+source; `/vs` needs `published`+`substantiated`+≥500+**≥1 substantiated competitor + ≥1 verified own** + category match + competitor `sourceUrl` external-never-ours + own `sourceUrl` public-first-party-or-external; `/alternatives` needs `published`+≥500+**≥2 substantiated same-`category` + ≥1 fact each**; draft→not published. 
- [ ] **Step 2:** run `bun test tests/seo-pages.test.ts`; FAIL. 
- [ ] **Step 3: Implement.** 
- [ ] **Step 4:** PASS. 
- [ ] **Step 5:** `git commit -m "feat(seo): publishing gate + word count"`. 

### Task 3: LibSQL schema + seed import
**Files:** Create `src/server/seo-pages-migration.ts`; Create `data/keywords.json`,`data/competitors.json`; Modify `src/server/libsql-i18n.ts`; Test `tests/seo-pages.test.ts`. 
**Interfaces — Produces:** `SEO_PAGES_SCHEMA_SQL`, `migrateSeoPages(db)`, `importSeedData(db, {keywords,competitors})`. 
- [ ] **Step 1:** seed `data/keywords.json` + `data/competitors.json`: **2–3 `status:'draft'`,`substantiated:false`, realistic examples from LXV Λ Ξ V / this market-web domain; 0 published; authored `authoredSections` placeholders clearly draft; no real unverified facts.** 
- [ ] **Step 2: Write failing test:** `migrateSeoPages` creates `programmatic_pages`,`competitor_pages` (+indexes) idempotently + bumps `_schema_version` to 3; `importSeedData` inserts **drafts** parameterized; read back. 
- [ ] **Step 3:** `CREATE TABLE/INDEX IF NOT EXISTS`, `_schema_version`, `CURRENT_SCHEMA_VERSION` 2→3; parameterized. 
- [ ] **Step 4:** PASS. 
- [ ] **Step 5:** `git commit`. 

### Task 4: `src/server/env-validator.ts` + `.env.example`
**Files:** Modify `src/server/env-validator.ts`,`.env.example`. 
- [ ] **Step 1:** add `OPENSERP_BASE_URL` (optional, default `http://127.0.0.1:7000`, trim) + `OPENSERP_API_KEY` (optional, server-only); `EnterpriseConfig.openserpBaseUrl`,`openserpApiKey`. 
- [ ] **Step 2:** `.env.example` `OPENSERP_BASE_URL="http://127.0.0.1:7000"`, `OPENSERP_API_KEY=""`. 
- [ ] **Step 3:** `bun test tests/env-validator.test.ts`,`bun run typecheck`,`lint`. 
- [ ] **Step 4:** `git commit`. 

---

## Phase 2 — Offline collector (operator-run; not CI/prod; no auto-publish)

### Task 5: `scripts/collect-seo.ts`
**Files:** Create `scripts/collect-seo.ts`; Test `tests/collect-seo.test.ts`. 
**Consumes:** `OpenSerpClient`, `migrateSeoPages`, `importSeedData`, `data/*.json`. 
**Produces:** `main(argv)`, `collectKeyword(client, kw)`, `collectCompetitor(client, comp)`. 
- [ ] **Step 1: Write failing test** with mock `OpenSerpClient` (schema-accurate v2.2.0): seed read; `/google/search`,`/bing/search`,`/duck/search`,`/mega/search`,`extract`; throttle/backoff; per-engine fallback on one engine error/CAPTCHA; `meta.engines_failed`,`partial`; output **`status:'draft'`,`substantiated:false`**; **never `published`**; authored prose untouched; no raw scraped publishing; `OPENSERP_BASE_URL`,`OPENSERP_API_KEY`; idempotent upsert. 
- [ ] **Step 2:** run `bun tests/collect-seo.test.ts`; FAIL. 
- [ ] **Step 3: Implement** `scripts/collect-seo.ts` `bun run scripts/collect-seo.ts`. **Not** request-time; **not** CI. 
- [ ] **Step 4:** PASS. 
- [ ] **Step 5:** `git commit`. 

---

## Phase 3 — Server API

### Task 6: `src/server/seo-pages-api.ts`
**Files:** Create `src/server/seo-pages-api.ts`; Modify `src/server/enterprise-api.ts`; Test `tests/seo-pages-api.test.ts`. 
**Consumes:** `seo-pages`. 
- [ ] **Step 1: Write failing test** `tests/seo-pages-api.test.ts`: `GET /api/seo/guides/:slug`,`/api/seo/vs/:competitor`,`/api/seo/alternatives/:competitor` return **published** gated records or **404 `{error}`**; drafts not exposed publicly; **admin-only draft preview** (`/api/admin/seo/...`, `ADMIN_API_TOKEN` `timingSafeEqual`). 
- [ ] **Step 2:** FAIL. 
- [ ] **Step 3: Implement** Hono routes in `createEnterpriseHonoApp`. 
- [ ] **Step 4:** PASS. 
- [ ] **Step 5:** `git commit`. 

### Task 7: sitemap + canonical/hreflang for untranslated SEO pages
**Files:** Modify `src/server/enterprise-api.ts`, `src/app/core/seo-meta.service.ts`. 
- [ ] **Step 1:** `SITEMAP_PATHS` → include **published** `/vs/*`,`/guides/*`,`/alternatives/*` (query LibSQL, async); **no drafts**; make `/sitemap.xml`,`/sitemap.txt` async. 
- [ ] **Step 2:** **untranslated English-only SEO pages:** no `?lang=` sitemap URLs + no `de/es/fr` `hreflang`; `x-default`→English; existing behavior for existing pages unchanged. 
- [ ] **Step 3:** `SeoMetaService.RouteSeoOverride` add `emitLangAlternates?`,`translatedLocales?`; `syncMetadata` emit `?lang=` `hreflang` **only when translated**; canonical already strips query (`?lang=*`→clean English); `x-default`. 
- [ ] **Step 4:** tests (`tests/seo-pages-api.test.ts` + `src/app/app.spec.ts`). 
- [ ] **Step 5:** `bun test tests`, `bunx ng test`, `typecheck`, `lint`, `git commit`. 

---

## Phase 4 — Angular SSR pages

### Task 8: `src/app/core/seo-page.store.ts` + `seo-page.resolver.ts`
**Files:** Create `src/app/core/seo-page.store.ts`,`src/app/core/seo-page.resolver.ts`; Test `src/app/core/seo-page.store.spec.ts`. 
**Consumes:** `HttpClient`, API `/api/seo/*`. **Produces:** `SeoPageStore`, `guideResolver`,`vsResolver`,`alternativesResolver` (`ResolveFn`). 
- [ ] **Step 1:** failing test; store returns published page or `null`. 
- [ ] **Step 2/3:** implement; resolver **sets `RESPONSE_INIT.status=404`** + renders 404 on missing/draft; **published test fixture renders 200**. 
- [ ] **Step 4:** PASS. **Step 5:** `git commit`. 

### Task 9: `guides-page.ts`
**Files:** Create `src/app/pages/guides-page.ts`,`guides-page.spec.ts`. `app-root` sibling; `app` prefix; OnPush; signals; `@if/@for`; `app-tabler-icon`; Comfortaa/Lexend; `SeoMetaService`+`StructuredDataService`. 
- [ ] **Step 1:** failing spec (`status:'published'` → **200** render authored ≥500 + `Article`; draft/missing → **404**; `FaqSection`-style FAQ; substantiated sources; canonical; no "Substantiate before publishing"). 
- [ ] **Step 2/3/4/5.** 

### Task 10: `competitor-comparison-page.ts` (`/vs/:competitor`)
**Files:** Create `src/app/pages/competitor-comparison-page.ts`,`competitor-comparison-page.spec.ts`. 
- [ ] `/vs/` **1-v-1**; render only published; comparison table; **substantiated** competitor + own facts + `sourceUrl` rules; canonical `/vs/:competitor`; **no self-serving `Review`/unpriced `Product`**; **`SoftwareApplication` only verified `Offer`**; `FAQPage` genuine; 200 vs 404; not duplicate `/alternatives`. 

### Task 11: `competitor-alternatives-page.ts` (`/alternatives/:competitor`)
**Files:** Create `src/app/pages/competitor-alternatives-page.ts`,`competitor-alternatives-page.spec.ts`. 
- [ ] **1-v-many roundup**; render only published `/alternatives/` (≥2 substantiated same-`category`); **not** emitted from single `/vs` row; not near-dup; canonical; JSON-LD `Article`+`BreadcrumbList`(+`FAQPage`); 200 vs 404. 

### Task 12: `app.routes.ts`
**Files:** Modify `src/app/app.routes.ts`. 
- [ ] add `{path:'vs/:competitor',loadComponent,resolve}`, `{path:'guides/:slug',...}`, `{path:'alternatives/:competitor',...}`; `RenderMode.Server` unchanged; **`**`→''** kept; note `/vs`+`/alternatives` not both for single row. `bunx ng test`,`typecheck`,`lint`,`git commit`. 

---

## Phase 5 — SEO output

### Task 13: `SeoMetaService` + `StructuredDataService`
**Files:** Modify `src/app/core/seo-meta.service.ts`,`src/app/core/structured-data.service.ts`. 
- [ ] `resolveRouteSeo` handle `/vs/`,`/guides/`,`/alternatives/` (canonical; `emitLangAlternates=false`; `breadcrumbName`); `StructuredDataService` add per-page `Article`,`BreadcrumbList`,`FAQPage`(genuine),`SoftwareApplication`(verified `Offer`); **no `Review`, no unpriced `Product`**; safe `<>&` escaping; `robots index,follow`. `bunx ng test`,`git commit`. 

---

## Phase 6 — Wiring, docs, full verification

### Task 14: env already (Task 4); `src/server.ts`
- [ ] ensure `assertValidEnvironment()`; `createEnterpriseHonoApp()`; nothing else. 

### Task 15: `CHANGELOG.md` + `TODO.md`
- [ ] dated `2026-11-29`, domain-sorted; check off `SEO-PROG-001` Phase 1 + roadmap Phase 2 `geo_snapshots`. 

### Task 16: Full verification
- [ ] `bun run typecheck`, `bun run lint`, `bun test tests`, `bunx ng test --watch=false`, `bun run build`, `bun run build:edge`, Lighthouse-100 (`npm run`→`bun run` in CI per repo). **No `edge/` change.** All green. 

---

## Phase 2 (separate later plan, NOT in this plan)
`geo_snapshots` scheduled diffing; pluggable `AiOverviewProvider`; **`OpenSerpAiOverviewProvider` first** using real `serp_features ai_summary/answer_box` + `links`/`source_result_ids`; `PlaywrightProvider`,`ExternalGeoApiProvider`. karust/openserp `ai_summary` is **point-in-time, not guaranteed, not history, not LLM scraping**. (Spec §4.10.)

---

## Self-Review

**Spec coverage:** OpenSERP v2.2.0 real contract + no fake mocks + native Markdown extraction + Bun fallback + throttle/fallback + `OPENSERP_BASE_URL` trim + optional Bearer + Cloud `/v1` + server-only key → T1,T5. `data/keywords.json`+`data/competitors.json`→LibSQL; authored prose ≥500; `status`; `substantiated`; **0 published quota + 2–3 draft**; human-published; no auto-publish → T3,T5. Publishing gate + `MIN_WORDS=500` + `word_count` recompute + `/guides`/`/vs`/`/alternatives` minimums + `sourceUrl` domain rule + no `Substantiate before publishing` + 404 + sitemap exclusion → T2,T6,T7,T8,T9-11. `/vs`+`/guides`+1-v-many `/alternatives` + cannibalization → T10-12. JSON-LD `BreadcrumbList`+`Article`/`WebPage`+`FAQPage`+`SoftwareApplication`(verified `Offer`)+no `Review`/unpriced `Product`+safe escape → T13. i18n English-only + `?lang=` chrome + safe hreflang + canonical `?lang=*`→English + no `de/es/fr` for untranslated + `x-default` + override AGENTS + extensible → T7,T13. **Tests published→200 + draft→404 + sitemap + JSON-LD + Lighthouse-100 + published test-DB fixtures** → T8-13,T16. Offline not request-time; no secrets → T5,T6. `_schema_version` 2→3 + idempotent + parameterized → T3. Gates → T16. `CHANGELOG`/`TODO` → T15. `edge/` Go pre-existing out of scope. `RESPONSE_INIT` 404 + `REQUEST`. `RenderMode.Server`. Repo invariants. 

**Step scan:** each step one action + checkable; no `TBD`; signatures pinned (`RESPONSE_INIT`,`REQUEST`,`RouteSeoOverride`,`OpenSerp*`,`isPublished*`,`CURRENT_SCHEMA_VERSION=3`,`MIN_WORDS=500`,`ALTERNATIVES_MIN_COMPETITORS=2`,real endpoints); commits. 

**Type consistency:** `ProgrammaticPage`,`CompetitorPage`,`SeoFact`,`SeoSource`,`SeoStatus`,`MIN_WORDS`,`isPublished*`,`OpenSerpClient`,`OpenSerpEnvelope`,`normalizeBaseUrl`,`authHeaders`,`RouteSeoOverride`,`RESPONSE_INIT`,`RenderMode.Server`,`SUPPORTED_LOCALES`,`CURRENT_SCHEMA_VERSION`. 

**Review Focus:** § above, each has a test in owning task. 

**Proportion:** comparable to spec; no transcripts. 

## Execution Handoff
Plan saved. (Phase 1 only; Phase 2 separate.)
