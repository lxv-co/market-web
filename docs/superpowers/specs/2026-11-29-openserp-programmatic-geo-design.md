# Design: OpenSERP-powered programmatic pages, competitor-alternative pages, and (Phase 2) AI-Overview / GEO tracking

Date: 2026-11-29
Status: Draft for review → approval → `writing-plans`
Repo: `/home/titan/orca/market-web` — single-package **Angular v21 zoneless SSR + Hono v4 + LibSQL/Turso + Go 1.22 edge + Bun** app (`ai-studio-angular-app`, LXV Inc. Λ Ξ V).

---

## 1. Intent and why

Add at-scale SEO content while keeping the existing repo invariants and **truthful, substantiated marketing**:

1. **Programmatic pages** — many unique, non-thin SSR pages from a structured seed source (`data/keywords.json` → LibSQL), `/guides/:slug`, 500–1,000+ unique words each, schema + sitemap, no boilerplate.
2. **Competitor-alternative pages** — `/vs/:competitor` (1-v-1) and optional `/alternatives/:competitor` (1-v-many roundup), `data/competitors.json` → LibSQL, **only substantiated facts**, no self-serving reviews.
3. **Phase 2: AI-Overview / GEO tracking** — scheduled `geo_snapshots`, pluggable provider, diff cited sources + AI-Overview presence over time. (Phase 1 does not ship GEO.)

**Powered by OpenSERP = `karust/openserp` (OSS Go binary), REST contract verified from cloned `main` + `docs/openapi.yaml` v2.2.0.** Used **offline at content time**, never on the request path.

---

## 2. Goals / non-goals / anti-goals

**Goals**
- Offline Bun collector `scripts/collect-seo.ts` → real OpenSERP → vetted → LibSQL → SSR.
- Phase 1 ships `programmatic_pages` + `competitor_pages`; Phase 2 `geo_snapshots`.
- Strict publishing gate; SEO-safe JSON-LD; sitemap + hreflang; existing perf/SEO 100 stays green.
- No secrets in source; `OPENSERP_API_KEY` server-only.

**Non-goals**
- Not a request-time SERP proxy; not scraping secret/private content; not building an external GEO SaaS; not renaming existing `l/:slug` routes.
- Phase 1 does **not** ship GEO tracking; Phase 2 is separate.

**Anti-goals (failure even if "works")**
- Thin/duplicate pages; rendering raw scraped SERP snippets as body; rendering `"Substantiate before publishing"`; fabricating competitor facts/pricing; emitting self-serving `Review`/unpriced `Product`; intent cannibalization (`/vs` + `/alternatives` near-duplicates); breaking `bun test tests`/`bunx ng test`/`lint`/`build`/Lighthouse-100; leaking `OPENSERP_API_KEY`; calling OpenSERP on request path; touching `edge/` Go (pre-existing break is out of scope).

---

## 3. Constraints (repo + tool, verified)

**Repo (AGENTS.md / best-practices.md / code):**
- Angular v21 zoneless SSR; `RenderMode.Server`; `@angular/build:application`, `outputMode:server`, `src/server.ts`; `provideServerRendering(withRoutes)`; `app-root`; `assertValidEnvironment()`.
- Kebab-case; single responsibility; `app` prefix; **OnPush**; signals `set/update`, no `mutate`; `@if/@for/@switch`; **Reactive Forms only**; **no `@angular/animations`**; **no `zone.js`**; no Lucide → **Tabler `app-tabler-icon`**; **Comfortaa + Lexend**; Roman Glassmorphism.
- `SeoMetaService`, `StructuredDataService`, dynamic `/sitemap.xml`,`/sitemap.txt`,`/robots.txt`, `hreflang`, canonical; JSON-LD `@graph`.
- LibSQL `@libsql/client`; **parameterized** `db.execute({sql,args})`,`db.batch`; idempotent `CREATE … IF NOT EXISTS`; `_schema_version`; append to `inquiry_audit_log` (n/a); local-only WAL/`busy_timeout`. Server-side only secrets; `src/server/env-validator.ts`. 
- **Truthful marketing / Competition Act**: substantiate; *"Substantiate before publishing"*; **IP safety**: no proprietary wellsite/thermodynamic/fluid/dispatch data. **PIPEDA/CASL**. 
- Gates: `bun test tests`, `bunx ng test --watch=false`, `bun run typecheck`, `bun run lint`, `bun run build`, `bun run build:edge`, Lighthouse-100. `.github/workflows/lighthouse.yml`. Bun. No `npm`/`npx`. `docs/` not kebab-required (new `docs/superpowers/specs/...`).
- **Update `CHANGELOG.md` + `TODO.md`.** 

**Pre-existing, out of scope:** `edge/` Go `internal/cache/lrfu.go:77: declared and not used: entry` breaks `go test ./...`/`make build`; don't block on `build:edge` unless `edge/` is touched.

**OpenSERP `karust/openserp` v2.2.0 (verified):**
- Base `OPENSERP_BASE_URL`, **trimmed of trailing `/`**, used as **path prefix root**. Local OSS default `http://127.0.0.1:7000` (no `/v1`); **OpenSERP Cloud `https://api.openserp.org/v1`** → endpoints `/v1/...`. `OPENSERP_BASE_URL` (not `OPENSERP_API_KEY`) locates server. 
- `OPENSERP_API_KEY` **optional/unused local OSS**; send `Authorization: Bearer …` **only when non-empty** (reverse proxy / Cloud); **no inbound key** on vanilla; `security: []`. Server-only. 
- **Search** `GET /{engine}/search?text&lang&region&limit(1-100)&start&features&extract&extract_mode&resolve_urls&site&date&format` ; engine `google|yandex|baidu|bing|duck|ecosia` (**`duck`**=DuckDuckGo; `duckduckgo`/`ddg` also accepted in mega `engines`; `/duck/search` dedicated, not `/duckduckgo/search`); `format=json|markdown|text|ndjson`. 
- **Mega** `GET /mega/search?text&engines&mode=balanced|any|fast&dedupe&merge&features&extract…`; `GET /mega/engines`. 
- **Extraction** `GET/POST /extract`, `POST /extract/batch` (≤20 URLs); `extract=N`(1-5) embeds top-N `extracted.markdown`; `mode=auto|fast|rendered`; `use_llms_txt`. (Decision §4.) 
- **Parse** `POST /google/parse`, `/bing/parse`. **Health** `/health`,`/ready`. **Ops** `/stats*`. `/openapi.yaml`,`/docs`. Proxy headers `X-Use-Proxy`,`X-Proxy-URL`,…; `X-Tenant`. 
- **v2 envelope**: `{query,meta,results,serp_features,pagination}`; `meta.{request_id,requested_at,took_ms,engines_failed,engine_errors,version,partial,total_results}`; `pagination.{page,has_more,next_start}`. 
- **Result** requires `id,rank,type,title,url,display_url,snippet,domain,favicon,position,engine`; `type∈{organic,ad,featured_snippet,knowledge_panel,people_also_ask,video,image,news,shopping,local,answer_box,ai_summary,related_questions,related_searches,sitelinks,…}`; `position.absolute`; `snippet` (not `description`); `type` (not `ad` bool); `extracted` optional. 
- **`serp_features[]`**: `{id,engine,type,text,links,source_result_ids,position,confidence,extracted_at}`; incl `ai_summary`,`answer_box`. **`features=true`** default. 
- Errors `{error,code,message,reason}` + status 400/403/429/502/503/504/500. 
- **karust/openserp is a point-in-time scrape**; `ai_summary` not guaranteed; not historical; not LLM-answer scraping; SERPs may block/captcha → backoff + fallback engine; version drift. 

---

## 4. Decisions (parts decided)

### 4.1 Extraction (adjustment #1, user-approved)
- **Use OpenSERP native extraction directly**: `extract=N` and/or `POST /extract` / `POST /extract/batch`, reading `extracted.{format:'markdown',content}` / `page_content`, returning clean Markdown. Mocks are **schema-accurate v2.2.0** (not fake endpoints). 
- **Lightweight Bun fallback retained**: `fetch` + minimal HTML→text/Markdown extraction in `scripts/collect-seo.ts` if OpenSERP extraction errors/is absent; authored prose remains source of truth. Bun-side extraction alone is *not* required. 
- Published body uses **authored prose sections** + verified facts; raw scraped snippets are **research only**. 

### 4.2 Base URL compatibility (adjustment #2, user-approved)
- `OPENSERP_BASE_URL` trimmed of trailing `/`, **path-prefix root**; endpoints appended. Local OSS `http://127.0.0.1:7000`. **Cloud `https://api.openserp.org/v1`** → `/v1/{engine}/search`,`/v1/mega/search`,`/v1/extract`,…. (Vanilla OSS has no `/v1`.) `OPENSERP_API_KEY` only adds `Authorization: Bearer` when set; never logged/returned. `.env.example`. 

### 4.3 Data source & seed
- **`data/keywords.json`** + **`data/competitors.json`** (committed, hand-vetted; **not** secrets; not `data/*.db` which is gitignored) → imported into LibSQL. `data/` at repo root. 
- `keywords.json` item: `{ slug, title, category, keyword, audience?, categorySlug?, authoredSections: [{heading, body}], faqs?: [{q,a,sources?}], uniqueData?: {…}, sources?: [{claim, sourceUrl, substantiated}], status }`. 
- `competitors.json` item: `{ slug, name, domain, category, summary, authoredSections: [...], facts: [{claim, sourceUrl, substantiated}], comparisonRows?: [...], faqs?, sources?, status, sameCategoryCompetitors?: string[] }`. 
- **2–3 starter entries seeded as `status:'draft'`, `substantiated:false`, clearly example, from this repo's own domain** (e.g. LXV Inc. Λ Ξ V / this `market-web` site vs. generic alternatives), until facts are manually verified. 

### 4.4 Status / publishing gate
- `status: 'draft' | 'published'` on `programmatic_pages`, `competitor_pages`. **Drafts excluded from rendering, dynamic sitemap, and JSON-LD.** 
- **Real HTTP 404** in Angular SSR for missing `slug`/`competitor`, draft, unsubstantiated, or **< minimum word count** (500; aim 500–1,000+ unique). Never render `"Substantiate before publishing"`. 
- Only `substantiated:true` facts + verified `sourceUrl` render; `/vs/` facts default unsubstantiated→draft. 
- **`status:'published'` gating (approved):** nothing `draft` rendered/sitemap/JSON-LD; `substantiated` own+competitor facts; `word_count`≥500; real **HTTP 404**; **hreflang only for translated bodies**; `?lang=`→canonical for untranslated SEO pages. 
- **Never** publish proprietary IP (wellsite coords/UWIs, thermodynamic setpoints, fluid ratios, dispatch algorithms) or unverified claims. 

### 4.5 URL patterns (intent-cannibalization safe)
- `/vs/:competitor` → **1-v-1** comparison. 
- `/guides/:slug` → programmatic guides. 
- `/alternatives/:competitor` → **only 1-v-many roundup** of **multiple substantiated competitors in same `category`**; not emitted from a single `/vs` row; `/vs/X` + `/alternatives/X` not near-duplicates. 
- Keep existing `l/:slug`,`legal/:slug`,`sitemap`. Canonical per page; `hreflang`. 

### 4.6 JSON-LD (safe)
`@graph` incl `BreadcrumbList` + `Article`/`WebPage`; `FAQPage` **only** genuine Q&As; `SoftwareApplication` **only** verified + `Offer` pricing; **no self-serving `Review`; no unpriced `Product`** on `/vs/`. `Organization`/`WebSite` retained. (`structured-data.service`.) 

### 4.7 OpenSERP usage in `scripts/collect-seo.ts` (Phase 1, real only)
- Bun script; `OPENSERP_BASE_URL`,`OPENSERP_API_KEY`. `fetch`. **Throttle + retry/backoff**; per-engine fallback; respect `meta.engines_failed`; handle 400/403/429/502/503/504; `meta.partial`; `pagination`. 
- **Only real `karust/openserp` endpoints**: `/google/search`,`/bing/search`,`/duck/search`,`/mega/search`, + extraction `extract=N`/`/extract`/`/extract/batch` (§4.1). **No fake endpoints in mocks.** 
- Research keywords/competitors + SERP + AI-Overview signal; produce/refresh draft records; **never auto-publish**. **Not on request path.** 

### 4.8 LibSQL schema (parameterized; `_schema_version`; `CREATE … IF NOT EXISTS`)
- `programmatic_pages(id, slug UNIQUE, title, category, keyword, audience, authored_sections_json, unique_data_json, faqs_json, sources_json, meta_json, status, word_count, created_at, updated_at)`.
- `competitor_pages(id, slug UNIQUE, competitor_name, domain, category, summary, authored_sections_json, facts_json, comparison_json, faqs_json, sources_json, status, word_count, created_at, updated_at)`.
- `seo_sources(...)` optional; `geo_snapshots(...)` Phase 2. 

### 4.9 Server + Angular wiring
- `src/server/seo-pages.ts` read; `src/server/enterprise-api.ts`; admin-only draft preview. `src/server/env-validator.ts` add `OPENSERP_BASE_URL` + `OPENSERP_API_KEY` (optional). 
- New lazy `loadComponent` routes `/vs/:competitor`,`/guides/:slug`,(`/alternatives/:competitor`); `RenderMode.Server`; `SeoMetaService` + `StructuredDataService`; `app-tabler-icon`; **OnPush**, signals, `@if/@for`, **no `@angular/animations`**, no `ngModel`; SSR **404**; dynamic sitemap excludes drafts. 

### 4.10 Phase 2 `geo_snapshots` (later, separate)
- **Current karust/openserp CAN surface `serp_features` `ai_summary`/`answer_box` + cited `links`/`source_result_ids`** (Google, when supported). But it's point-in-time, not guaranteed, not history, not LLM scraping. 
- **Pluggable provider interface** anyway: `AiOverviewProvider`. **`OpenSerpAiOverviewProvider`** first; `PlaywrightProvider`; `ExternalGeoApiProvider`. `snapshotAiOverview(query, opts): Promise<AiOverviewSnapshot>`; `{citedDomains,citedUrls,aiSummaryPresent,raw,capturedAt,provider}`. 
- `geo_snapshots` table + scheduled job; **diff** presence + cited sources vs our domain vs competitors; **not** claim causation; snapshot cadence. 

### 4.11 Approaches considered
- **A (chosen):** offline OpenSERP → LibSQL → SSR; no request-time SERP; strict publish gate. 
- **A + C (chosen phasing):** ship `programmatic_pages`+`competitor_pages`, then `geo_snapshots`. 
- **Rejected B:** request-time SSR calling OpenSERP per page + cache (latency, SERP volatility, thin-content + truthfulness risk, Lighthouse/SEO hit). 
- Rejected relying on OpenSERP `ai_summary` alone for GEO (not history, not guaranteed, not LLM scraping → pluggable provider). 
- Rejected rendering scraped SERP snippets as page body (thin/duplicate). 

---

### 4.12 Builder-check reconciliation (fresh-reviewer questions answered)
The fresh builder-check returned 4 ranked questions. Sorted per process:

**Answered already / policy-consistent:** no auto-publish; never render scraped snippets as body; no fabricated/unsubstantiated facts; no self-serving `Review`; no unpriced `Product`; `OPENSERP_API_KEY` server-only; **no `OPENSERP_BASE_URL` currently set; no `.env.example`; `karust/openserp` not currently running; `OPENSERP_API_KEY` name exists in `.env` (value not read)**; repo already has `GEMINI_API_KEY`/`OPENAI_API_KEY`/`ANTHROPIC_API_KEY` + `runLeadAnalysis`; real current repo i18n = `?lang=` chrome + `localized_content`, **no per-page translations**, `hreflang ?lang=` + `x-default`, `SUPPORTED_LOCALES`; `FAQPage` must be per-page genuine (current global `FAQPage` exists on landing, unrelated); `UNIQUE slug`. 

**My calls (marked; builder may revisit):**

1. **Phase-1 scope & authoring.** Phase 1 = **infrastructure + strict publishing gate + 2–3 realistic seeded `draft` examples**; **nothing auto-published**; "ship `programmatic_pages` + `competitor_pages`" = render *published* gated records + pipeline. **Approved:** **human-authored + human-published JSON** (`status:'draft'`→`'published'` only after **manual review**); optional **LLM-assisted draft** stays `'draft'` until **human-verified**; repo LLM keys server-side. **Published-count quota = 0** in committed `data/*.json`; seed **2–3 `'draft'`** (not `published`); production never exposes placeholder pages. **Test requirement (approved):** automated **SSR + sitemap + JSON-LD + Lighthouse-100** tests seed **`status:'published'`** fixtures in the **test DB** so the full **HTTP 200 render path** is verified alongside **HTTP 404 draft / below-minimum gates**. 
2. **Substantiation + thresholds (approved).** `substantiated:true` = **manual human assertion**; unsubstantiated `facts[]` **filtered out**; page **draft→HTTP 404** below minimums. **`word_count` recomputed ≥500** + stored. **Minimums (approved):** `/guides/` ≥500 rendered authored+substantiated words (target 500–1,000+) + sources for factual claims; `/vs/` ≥500 + **≥1 substantiated competitor fact + ≥1 verified own fact**; `/alternatives/` ≥500 + **≥2 substantiated same-`category` competitors with ≥1 substantiated fact each**; no duplicate. **`sourceUrl` domain rule (approved):** **Competitor facts** → `sourceUrl` MUST be **external authoritative primary source** (competitor's official docs/pricing/changelog) **or credible independent third party; never our own domain**. **Own-product facts** → `sourceUrl` **or verified repo/route reference** MAY point to **our own live public product/pricing/docs routes or public repository as first-party primary evidence**; **exclude unverified marketing superlatives**. No self-serving `Review`; no unpriced `Product`. 
3. **OpenSERP availability & target.** Phase 1 ships **tooling + schema-accurate v2.2.0 mocks + hand-seeded drafts**; live `scripts/collect-seo.ts` is an **operator-run step** requiring **`karust/openserp serve`** + `OPENSERP_BASE_URL` (+ optional `OPENSERP_API_KEY`); **not required for unit tests**; producing real collected **+ vetted published** data is **not auto**; **not currently provisioned**. Target **local OSS default** (`http://127.0.0.1:7000`, no `/v1`); **OpenSERP Cloud optional** (`https://api.openserp.org/v1`, `Authorization: Bearer`); **engines `google`,`bing`,`duck`** (+optional `ecosia`,`yandex`,`baidu`); `mega` optional; research `lang=en`(+`region`); `features=true`; extraction §4.1; throttle/backoff/fallback; SSRF restrict collector egress; no secrets. 
4. **i18n scope (approved).** **English-only body content Phase 1**; **override repo `AGENTS.md` bilingual prose** for Phase-1 SEO pages (still **overriding (c) conflict**; verified code has no per-page translations, only `?lang=` chrome + `localized_content`, locales `en/de/es/fr`); **schema kept extensible** for future locale variants; **`?lang=` chrome remains functional**; `FAQPage` genuine per-page; **no per-locale content variants Phase 1**; per-locale translations non-goal. **SEO hreflang/canonical (approved):** on **untranslated English-only `/guides/:slug`,`/vs/:competitor`,`/alternatives/:competitor`**, **do NOT emit `de`/`es`/`fr` `hreflang` or `?lang=` sitemap URLs when only UI chrome changes**; **canonicalize `?lang=*` requests on untranslated SEO pages to the clean canonical English URL**; **emit per-locale `hreflang` ONLY for locales with actual translated page-body content**. `x-default` → English canonical. 
   - **Conflict recorded:** repo `AGENTS.md` prose *"Bilingual `en-CA`/`fr-CA` (+`de-DE`,`es-ES`)"* vs verified no-per-page-translation code; **approved to follow verified code for Phase 1**. 

**Theirs (only you can answer; changes what gets built) — one message, most important first:**
a. **Authoring & substantiation ownership/scale:** accept my Phase-1 (infra + gate + 2–3 drafts, no auto-publish, human publishes; optional LLM-assisted-draft still human-verified) — or do you require N real published pages / a specific authoring + source-verification process? 
b. **OpenSERP target:** local OSS `karust/openserp serve` (you will run it + `OPENSERP_BASE_URL`) vs **OpenSERP Cloud** `https://api.openserp.org/v1` + `OPENSERP_API_KEY`; and is live collection in scope now or tooling+mocks+drafts only? 
c. **i18n intent:** accept English-only Phase-1 + `?lang=` chrome + retained `hreflang`, **overriding** repo `AGENTS.md` "bilingual en-CA/fr-CA (+de-DE/es-ES)" prose vs verified no-per-page-translations code? 
d. **Substantiation policy/thresholds:** accept my definitions + minimums in (2), esp. no self-serving own-claims + min facts for `/vs/`/`/alternatives/`, or set different rules? 

**Resolved (user approved §4.12 + a–d); → `writing-plans`.**

## 5. Left to the builder
Implementation order, exact `RESPONSE_INIT`/status mechanics for SSR 404, LibSQL migration SQL + seeding, `seo-meta`/`structured-data` wiring, sitemap regen, throttling params, admin review UX, test fixtures (v2.2.0 mocks). Follow `writing-plans`. 

## 6. Verification
`bun test tests`, `bunx ng test --watch=false`, `bun run typecheck`, `bun run lint`, `bun run build`, `bun run build:edge`, Lighthouse-100; new tests (mock OpenSERP v2.2.0; draft→404; sitemap exclusion; word-count; JSON-LD rules; no-fake-endpoints). `edge/` Go break out of scope. Update `CHANGELOG.md` + `TODO.md`.
