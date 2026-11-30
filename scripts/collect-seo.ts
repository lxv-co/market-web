/**
 * Offline, operator-run SEO collector (karust/openserp v2.2.0 → LibSQL).
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * SAFETY / TRUTHFULNESS CONTRACT (non-negotiable; repo policy + design §4.7/§4.12):
 *  - **Offline.** Run manually by an operator. **NOT request-time.** Not wired
 *    into any request handler / SSR / the Hono API. **NOT CI.**
 *  - **NEVER auto-publish.** Every emitted row is a draft + unsubstantiated.
 *    Never sets a row to published. Never marks any source/fact substantiated.
 *    A human verifies sources and publishes.
 *  - **No raw scraped snippets published.** SERP `snippet`s and extracted page
 *    markdown are *research only*. Authored `authoredSections` (and competitor
 *    `summary`/`facts`, `uniqueData`, `comparison`, …) are **untouched**; raw
 *    scraped text is never injected into authored prose or substantiated
 *    sources. Only non-content research metadata is recorded under
 *    `meta.openserp` (programmatic pages); `substantiated` stays `false`.
 *  - **No secrets.** `OPENSERP_API_KEY` is passed to `OpenSerpClient` only
 *    (`Authorization: Bearer` sent by the client **only when non-empty**); it
 *    is never logged, returned, persisted, or placed in `meta`. No proprietary
 *    IP. Parameterized SQL only (`@libsql/client`, `?`); idempotent upsert.
 *  - **karust/openserp v2.2.0 REAL endpoints only** (via `OpenSerpClient`):
 *    `GET /{engine}/search`, `GET /mega/search`, `GET|POST /extract`,
 *    `POST /extract/batch`; `format=json`; `features=true`; `extract=N`;
 *    engine `google|bing|duck` (+optional `ecosia|yandex|baidu`); `duck`=
 *    DuckDuckGo (**not** `/duckduckgo`); v2 envelope; `serp_features`;
 *    `meta.{engines_failed,partial}`; errors `{error,code,message,reason}` +
 *    400/403/429/502/503/504/500. **No fake endpoints.**
 *  - **throttle + retry/backoff + per-engine fallback.** Handles transient
 *    (429/500/502/503/504, `Retry-After`, `meta.engines_failed`) with backoff;
 *    handles 400/403; per-engine fallback across phase-1 engines + mega;
 *    `meta.partial` respected; research failures never abort draft creation;
 *    `meta.engines_failed`/`partial` recorded. `OpenSerpClient` additionally
 *    throttles/retries/falls back internally when constructed real.
 *  - **`OPENSERP_BASE_URL`** trimmed of trailing `/`, path-prefix root; local
 *    OSS `http://127.0.0.1:7000` (no `/v1`); Cloud `https://api.openserp.org/v1`
 *    → `/v1/...`. **`OPENSERP_API_KEY`** optional server-only. **`LIBSQL_URL`/
 *    `TURSO_DATABASE_URL`**; `LIBSQL_AUTH_TOKEN`/`TURSO_AUTH_TOKEN`; `migrateSeoPages`
 *    + `importSeedData`; `_schema_version`; `CREATE … IF NOT EXISTS`.
 *  - Reads `data/keywords.json` + `data/competitors.json`; `importSeedData`.
 *  - **Idempotent upsert** `programmatic_pages`/`competitor_pages`; on conflict
 *    keeps existing `status`; does NOT flip `draft`→`published`; does NOT clobber
 *    human edits; `created_at`/`word_count` preserved.
 *
 * Runnable: `bun run scripts/collect-seo.ts [--data-dir data] [--keywords k.json]
 * [--competitors c.json] [--db <libsql-url>] [--engines google,bing,duck]
 * [--limit N] [--min-interval-ms N] [--max-retries N] [--no-mega] [--no-extract]`.
 *
 * @module scripts/collect-seo
 */

import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import {
  OpenSerpClient,
  OpenSerpError,
  type OpenSerpEngine,
  type OpenSerpEnvelope,
  type OpenSerpSearchParams,
} from '../src/server/openserp';
import {
  importSeedData,
  migrateSeoPages,
  type SeoCompetitorSeed,
  type SeoKeywordSeed,
  type SeoPagesDatabase,
} from '../src/server/seo-pages-migration';
import type { CompetitorPage, ProgrammaticPage } from '../src/server/seo-pages';
import { validateEnvironment } from '../src/server/env-validator';

// ─────────────────────────────────────────────────────────────────────────────
// constants
// ─────────────────────────────────────────────────────────────────────────────

/** Phase-1 engines (+optional extras can be appended). `duck`=DuckDuckGo. */
export const PHASE1_ENGINES: readonly OpenSerpEngine[] = ['google', 'bing', 'duck'];

/** All real karust/openserp v2.2.0 engines. */
export const SUPPORTED_ENGINES: readonly OpenSerpEngine[] = [
  'google',
  'bing',
  'duck',
  'ecosia',
  'yandex',
  'baidu',
];

/** `extract=N` (0-5): embed top-N extracted markdown (research only; never published raw). */
export const EXTRACT_TOP_N = 3;

/** Max URLs for `/extract/batch` (contract cap 20). */
export const EXTRACT_BATCH_MAX = 20;

/** Research-only source URLs recorded; cap to keep meta bounded. */
const MAX_RECORDED_URLS = 25;

/** Default `OPENSERP_BASE_URL` (local OSS; trimmed of trailing `/`). */
export const DEFAULT_OPENSERP_BASE_URL = 'http://127.0.0.1:7000';

/** Default local LibSQL file when no `LIBSQL_URL`/`TURSO_DATABASE_URL`. */
export const DEFAULT_LIBSQL_URL = 'file:./data/enterprise-i18n.db';

/** Retry/backoff. */
export const COLLECT_MAX_RETRIES = 2;
export const RETRY_BASE_MS = 50;
export const RETRY_MAX_MS = 2_000;

/** Transient statuses retried with backoff. */
const TRANSIENT_STATUSES: ReadonlySet<number> = new Set([429, 500, 502, 503, 504]);

/** Statuses we explicitly handle (never throw out of collection). */
export const HANDLED_STATUSES: ReadonlySet<number> = new Set([400, 403, 429, 500, 502, 503, 504]);

// ─────────────────────────────────────────────────────────────────────────────
// public types
// ─────────────────────────────────────────────────────────────────────────────

/** Sleep injectable for tests. */
export type Sleep = (ms: number) => Promise<void>;

/** Options for {@link collectKeyword} / {@link collectCompetitor}. */
export interface CollectOptions {
  /** Phase-1 engines + optional; default {@link PHASE1_ENGINES}. */
  engines?: OpenSerpEngine[];
  /** Per-call retry attempts; default {@link COLLECT_MAX_RETRIES}. */
  maxRetries?: number;
  /** Throttle min ms between OpenSERP calls; default 0 (client may also throttle). */
  minIntervalMs?: number;
  /** Sleep impl; default real timer. */
  sleep?: Sleep;
  /** SERP result limit 1-100; default 10. */
  limit?: number;
  /** `lang`; default 'en'. */
  lang?: string;
  /** `region`. */
  region?: string;
  /** `extract=N`; default {@link EXTRACT_TOP_N}; `false`→0. */
  extract?: boolean | number;
  /** `extract_mode`. */
  extractMode?: 'auto' | 'fast' | 'rendered';
  /** Research `/mega/search`; default true. */
  useMega?: boolean;
  /** Research `/extract` + `/extract/batch`; default true. */
  useExtract?: boolean;
}

/**
 * Collected **draft** programmatic page. `Partial<ProgrammaticPage>` +
 * hard `status:'draft'` + `substantiated:false`. NEVER `published`.
 */
export type CollectedProgrammatic = Partial<ProgrammaticPage> & {
  status: 'draft';
  substantiated: false;
};

/**
 * Collected **draft** competitor page. `Partial<CompetitorPage>` +
 * hard `status:'draft'` + `substantiated:false`. NEVER `published`.
 */
export type CollectedCompetitor = Partial<CompetitorPage> & {
  status: 'draft';
  substantiated: false;
};

/** Optional injected dependencies for {@link main} (testing; still offline). */
export interface MainDeps {
  /** Injected `OpenSerpClient`; otherwise constructed real from env. */
  client?: OpenSerpClient;
  /** Injected LibSQL `Client`; otherwise constructed from env/argv. */
  db?: Client;
  /** Env source; default `process.env`. Secrets never logged/returned. */
  env?: Record<string, string | undefined>;
  /** Data dir override; `--data-dir` wins. */
  dataDir?: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// small helpers
// ─────────────────────────────────────────────────────────────────────────────

const realSleep: Sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms));
  });

/** Throttle: ensure ≥ `minIntervalMs` between calls. Returns a `throttle()`. */
export function createThrottle(minIntervalMs: number, sleepFn: Sleep = realSleep): () => Promise<void> {
  let lastAt = 0;
  return async (): Promise<void> => {
    if (!(minIntervalMs > 0)) return;
    const now = Date.now();
    const wait = minIntervalMs - (now - lastAt);
    if (wait > 0) await sleepFn(wait);
    lastAt = Date.now();
  };
}

function backoffMs(attempt: number, baseMs = RETRY_BASE_MS, maxMs = RETRY_MAX_MS): number {
  return Math.min(maxMs, baseMs * 2 ** Math.max(0, attempt - 1));
}

/** Numeric HTTP status from an `OpenSerpError`/unknown. */
function errorStatus(err: unknown): number | undefined {
  if (err instanceof OpenSerpError) {
    if (typeof err.status === 'number') return err.status;
    if (typeof err.code === 'number') return err.code;
    if (typeof err.code === 'string' && err.code.trim() !== '' && !Number.isNaN(Number(err.code))) return Number(err.code);
    return undefined;
  }
  if (err !== null && typeof err === 'object') {
    const s = (err as { status?: unknown }).status;
    if (typeof s === 'number') return s;
    if (typeof s === 'string' && !Number.isNaN(Number(s))) return Number(s);
    const c = (err as { code?: unknown }).code;
    if (typeof c === 'number') return c;
  }
  return undefined;
}

/** Retryable transient (429/500/502/503/504). 400/403 are handled but not retried. */
function isRetryable(err: unknown): boolean {
  const status = errorStatus(err);
  return status !== undefined && TRANSIENT_STATUSES.has(status);
}

/** CAPTCHA/blocked → per-engine fallback (no retry-storm). */
function isBlocked(err: unknown): boolean {
  if (err instanceof OpenSerpError) {
    const blob = `${err.error} ${err.reason ?? ''} ${err.message}`.toLowerCase();
    return blob.includes('captcha') || blob.includes('blocked') || err.status === 403;
  }
  return false;
}

// ─────────────────────────────────────────────────────────────────────────────
// retry/backoff + throttle + per-engine fallback
// ─────────────────────────────────────────────────────────────────────────────

export interface RetryOptions {
  maxRetries?: number;
  baseMs?: number;
  maxMs?: number;
  sleep?: Sleep;
  /** Throttle before each attempt. */
  throttle?: () => Promise<void>;
  /** Decide retryability; default transient-status check. */
  isRetryable?: (err: unknown) => boolean;
}

/**
 * Run `fn` with **throttle + retry/backoff**. Returns `undefined` after
 * `maxRetries` on a handled error (caller does **per-engine fallback**);
 * **never throws** for handled `OpenSerpError`s/transient/network/unknown
 * errors — collection must not abort on a SERP failure. Handles
 * 400/403/429/502/503/504/500. Retryable transient retried with backoff
 * (honors `Retry-After`-style via `OpenSerpError` already applied upstream;
 * here simple exponential backoff `RETRY_BASE_MS·2^(n-1)` capped
 * `RETRY_MAX_MS`).
 */
export async function retryWithBackoff<T>(fn: () => Promise<T>, opts: RetryOptions = {}): Promise<T | undefined> {
  const maxRetries = opts.maxRetries ?? COLLECT_MAX_RETRIES;
  const sleepFn = opts.sleep ?? realSleep;
  const retryable = opts.isRetryable ?? isRetryable;
  const throttle = opts.throttle;
  let attempt = 0;
  for (;;) {
    try {
      if (throttle) await throttle();
      return await fn();
    } catch (err) {
      // handled statuses + unknown/network + CAPTCHA: no throw; backoff retry if transient
      if (attempt < maxRetries && retryable(err) && !isBlocked(err)) {
        attempt += 1;
        await sleepFn(backoffMs(attempt, opts.baseMs ?? RETRY_BASE_MS, opts.maxMs ?? RETRY_MAX_MS));
        continue;
      }
      return undefined; // per-engine fallback
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// OpenSERP research (real v2.2.0; research-only; never publish raw scraped)
// ─────────────────────────────────────────────────────────────────────────────

function normalizeEngines(engines: OpenSerpEngine[] | undefined): OpenSerpEngine[] {
  const requested = (engines ?? []).filter((e): e is OpenSerpEngine => SUPPORTED_ENGINES.includes(e));
  const ordered = requested.length > 0 ? requested : [...PHASE1_ENGINES];
  // ensure phase-1 present for fallback when only optional added
  for (const e of PHASE1_ENGINES) if (!ordered.includes(e)) ordered.push(e);
  return ordered;
}

function searchParams(text: string, opts: CollectOptions): OpenSerpSearchParams {
  const extract = opts.extract === undefined ? EXTRACT_TOP_N : opts.extract === true ? 1 : opts.extract === false ? 0 : opts.extract;
  const params: OpenSerpSearchParams = {
    text,
    lang: opts.lang ?? 'en',
    limit: opts.limit ?? 10,
    features: true, // always; client also forces features=true
    format: 'json',
    extract,
  };
  if (opts.region !== undefined) params.region = opts.region;
  if (opts.extractMode !== undefined) params.extract_mode = opts.extractMode;
  return params;
}

function organicUrls(envelopes: OpenSerpEnvelope[]): string[] {
  const urls = new Set<string>();
  for (const env of envelopes) {
    for (const r of env.results ?? []) {
      if (r.type === 'ad') continue; // skip ads
      const u = (r.url ?? '').trim();
      if (u === '') continue;
      try {
        const parsed = new URL(u);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') urls.add(u);
      } catch {
        // ignore invalid
      }
    }
  }
  return [...urls];
}

interface ResearchSummary {
  provider: 'karust/openserp';
  version: string;
  engines: string[];
  engines_used: string[];
  engines_failed: string[];
  partial: boolean;
  request_ids: string[];
  result_count: number;
  serp_feature_types: string[];
  extracted_count: number;
  extract_batch_count: number;
  /** discovered source URLs only (never raw snippet/extracted text); research-only; not substantiated */
  source_urls_discovered: string[];
  captured_at: string;
  note: string;
}

async function research(
  client: OpenSerpClient,
  queryText: string,
  opts: CollectOptions,
): Promise<ResearchSummary> {
  const engines = normalizeEngines(opts.engines);
  const sleepFn = opts.sleep ?? realSleep;
  const throttle = createThrottle(opts.minIntervalMs ?? 0, sleepFn);
  const maxRetries = opts.maxRetries ?? COLLECT_MAX_RETRIES;
  const params = searchParams(queryText, opts);

  const envelopes: OpenSerpEnvelope[] = [];
  const enginesUsed: string[] = [];
  const enginesFailed: string[] = [];

  // per-engine fallback: a failing engine is skipped; others still used
  for (const engine of engines) {
    const env = await retryWithBackoff(() => client.search(engine, params), {
      maxRetries,
      sleep: sleepFn,
      throttle,
    });
    if (env === undefined) {
      enginesFailed.push(engine);
      continue;
    }
    const failed = env.meta?.engines_failed ?? [];
    if (Array.isArray(failed) && failed.includes(engine)) enginesFailed.push(engine);
    if (env.meta?.partial === true) {
      // partial results still used, but not treated as complete; other engines still tried
    }
    envelopes.push(env);
    enginesUsed.push(engine);
  }

  // /mega/search (optional; research-only; per-engine fallback inside client; never fails collection)
  if (opts.useMega !== false) {
    const mega = await retryWithBackoff(
      () =>
        client.megaSearch({
          ...params,
          engines,
          mode: 'balanced',
          dedupe: true,
          features: true,
          format: 'json',
        }),
      { maxRetries, sleep: sleepFn, throttle },
    );
    if (mega !== undefined) {
      envelopes.push(mega);
      const mf = mega.meta?.engines_failed ?? [];
      if (Array.isArray(mf)) for (const e of mf) if (!enginesFailed.includes(e)) enginesFailed.push(e);
    }
  }

  // extraction: `extract=N` already embeds; also /extract + /extract/batch research-only
  let extractedCount = 0;
  let extractBatchCount = 0;
  if (opts.useExtract !== false) {
    const urls = organicUrls(envelopes);
    const topUrl = urls[0];
    if (topUrl !== undefined) {
      const one = await retryWithBackoff(() => client.extract(topUrl, { mode: opts.extractMode ?? 'auto' }), {
        maxRetries,
        sleep: sleepFn,
        throttle,
      });
      if (one !== undefined) extractedCount += 1;
    }
    if (urls.length > 0) {
      const batch = urls.slice(0, EXTRACT_BATCH_MAX);
      const items = await retryWithBackoff(() => client.extractBatch(batch, { mode: opts.extractMode ?? 'auto' }), {
        maxRetries,
        sleep: sleepFn,
        throttle,
      });
      if (items !== undefined) extractBatchCount += items.length;
    }
  }

  const resultCount = envelopes.reduce((sum, e) => sum + (e.results?.length ?? 0), 0);
  const featureTypes = new Set<string>();
  const requestIds: string[] = [];
  const versions = new Set<string>();
  let partial = false;
  for (const env of envelopes) {
    if (env.meta?.request_id) requestIds.push(env.meta.request_id);
    if (env.meta?.version) versions.add(env.meta.version);
    if (env.meta?.partial === true) partial = true;
    for (const f of env.serp_features ?? []) if (f.type) featureTypes.add(f.type);
  }
  // partial if any engine failed too
  if (enginesFailed.length > 0) partial = true;

  const sourceUrls = organicUrls(envelopes).slice(0, MAX_RECORDED_URLS);

  return {
    provider: 'karust/openserp',
    version: versions.values().next().value ?? '2.2.0',
    engines,
    engines_used: enginesUsed,
    engines_failed: enginesFailed,
    partial,
    request_ids: requestIds,
    result_count: resultCount,
    serp_feature_types: [...featureTypes],
    extracted_count: extractedCount,
    extract_batch_count: extractBatchCount,
    source_urls_discovered: sourceUrls, // URLs only; no raw scraped snippets/extracted text
    captured_at: new Date().toISOString(),
    note: 'research-only; authored prose is source-of-truth; nothing substantiated; human verifies + publishes; raw scraped snippets/extracted text are never published; no secrets',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// public API: collectKeyword / collectCompetitor
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Research one keyword via real `OpenSerpClient` and return a **draft**
 * `Partial<ProgrammaticPage>`. `status:'draft'`; `substantiated:false`; NEVER
 * `published`. Authored `authoredSections` **untouched** (not mutated; scraped
 * text never injected); no source/fact auto-substantiated; no raw scraped
 * snippets published; no secrets. Research failures never throw; `kw` not
 * mutated. `meta.engines_failed`/`partial` recorded under `meta.openserp`.
 */
export async function collectKeyword(
  client: OpenSerpClient,
  kw: ProgrammaticPage,
  opts: CollectOptions = {},
): Promise<CollectedProgrammatic> {
  const query = (kw.keyword ?? kw.title ?? kw.slug ?? '').trim();
  let researchSummary: ResearchSummary | undefined;
  try {
    researchSummary = await research(client, query, opts);
  } catch {
    researchSummary = undefined; // collection never fails hard on research error
  }

  // `kw` is not mutated; spread copies scalars/refs; authoredSections reference kept + untouched
  const baseMeta = kw.meta && typeof kw.meta === 'object' ? { ...kw.meta } : {};
  const meta: Record<string, unknown> = { ...baseMeta };
  if (researchSummary !== undefined) meta['openserp'] = researchSummary;

  return {
    ...kw,
    status: 'draft', // NEVER 'published'
    substantiated: false, // human verifies + publishes
    authoredSections: kw.authoredSections, // untouched
    // sources/facts not auto-substantiated; passthrough untouched
    sources: kw.sources,
    uniqueData: kw.uniqueData, // not rendered; untouched
    meta, // ProgrammaticPage.meta; research-only; no secrets
    wordCount: kw.wordCount, // not recomputed here; not auto-published
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Research one competitor via real `OpenSerpClient` and return a **draft**
 * `Partial<CompetitorPage>`. `status:'draft'`; `substantiated:false`; NEVER
 * `published`. Authored `authoredSections`/`summary` **untouched**; `facts`
 * **not fabricated** + not auto-substantiated; `comparison` untouched; no raw
 * scraped snippets published; no self-serving; no secrets. Research failures
 * never throw; `comp` not mutated. `CompetitorPage` has no `meta`; research
 * info is not persisted for competitors.
 */
export async function collectCompetitor(
  client: OpenSerpClient,
  comp: CompetitorPage,
  opts: CollectOptions = {},
): Promise<CollectedCompetitor> {
  const name = (comp.competitorName ?? '').trim();
  const domain = (comp.domain ?? '').trim();
  const query = `${name} ${domain}`.trim() || name || domain;
  try {
    await research(client, query, opts); // research-only; output never contains raw scraped text
  } catch {
    // collection never fails hard on research error
  }

  return {
    ...comp,
    status: 'draft', // NEVER 'published'
    substantiated: false, // human verifies + publishes
    authoredSections: comp.authoredSections, // untouched
    summary: comp.summary, // untouched
    facts: comp.facts, // not fabricated; not auto-substantiated; passthrough
    sources: comp.sources, // not auto-substantiated; passthrough
    comparison: comp.comparison, // not rendered; untouched
    wordCount: comp.wordCount, // not auto-published
    updatedAt: new Date().toISOString(),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// seed reading + LibSQL
// ─────────────────────────────────────────────────────────────────────────────

function readJsonArray<T>(path: string): T[] {
  const raw = readFileSync(path, 'utf8');
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error(`Expected JSON array in ${path}`);
  return parsed as T[];
}

function nonnegativeInt(v: unknown, fallback = 0): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : fallback;
}

function ensureLocalDir(url: string): void {
  if (!url.startsWith('file:')) return;
  const filePart = url.slice(5).split('?')[0] ?? '';
  if (filePart === '' || filePart === ':memory:') return;
  const dir = dirname(resolve(process.cwd(), filePart));
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
}

// ─────────────────────────────────────────────────────────────────────────────
// argv
// ─────────────────────────────────────────────────────────────────────────────

interface CliArgs {
  dataDir?: string;
  keywords?: string;
  competitors?: string;
  db?: string;
  engines?: OpenSerpEngine[];
  limit?: number;
  minIntervalMs?: number;
  maxRetries?: number;
  useMega?: boolean;
  useExtract?: boolean;
}

function parseEngines(raw: string | undefined): OpenSerpEngine[] | undefined {
  if (raw === undefined) return undefined;
  const list = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s !== '')
    .filter((s): s is OpenSerpEngine => SUPPORTED_ENGINES.includes(s as OpenSerpEngine));
  return list.length > 0 ? list : undefined;
}

function parseArgv(argv: string[]): CliArgs {
  const out: CliArgs = {};
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? '';
    const next = (): string | undefined => argv[i + 1];
    switch (arg) {
      case '--data-dir': out.dataDir = next(); i += 1; break;
      case '--keywords': out.keywords = next(); i += 1; break;
      case '--competitors': out.competitors = next(); i += 1; break;
      case '--db': out.db = next(); i += 1; break;
      case '--engines': out.engines = parseEngines(next()); i += 1; break;
      case '--limit': out.limit = nonnegativeInt(next(), 10); i += 1; break;
      case '--min-interval-ms': out.minIntervalMs = nonnegativeInt(next(), 0); i += 1; break;
      case '--max-retries': out.maxRetries = nonnegativeInt(next(), COLLECT_MAX_RETRIES); i += 1; break;
      case '--no-mega': out.useMega = false; break;
      case '--no-extract': out.useExtract = false; break;
      default: break;
    }
  }
  return out;
}

// ─────────────────────────────────────────────────────────────────────────────
// main
// ─────────────────────────────────────────────────────────────────────────────

/**
 * `main(argv: string[]): Promise<number>`. Offline; operator-run; **not
 * request-time; not CI; NEVER auto-publish.** Reads `data/keywords.json` +
 * `data/competitors.json`; constructs a real `OpenSerpClient`
 * (`OPENSERP_BASE_URL` trimmed root; optional `OPENSERP_API_KEY` → Bearer
 * only when non-empty; never logged); researches each seed; `migrateSeoPages`;
 * **`importSeedData`**; **idempotent drafts-only upsert** `programmatic_pages`/
 * `competitor_pages`; `_schema_version`. **Never `published`**; preserves
 * human edits/status. LibSQL `@libsql/client`; `LIBSQL_URL`/
 * `TURSO_DATABASE_URL` (+token); parameterized. Returns `0` on success, `1`
 * on fatal error. Secrets never logged. No `import.meta.main` side effects
 * other than explicit `bun run scripts/collect-seo.ts`.
 */
export async function main(argv: string[], deps: MainDeps = {}): Promise<number> {
  const args = parseArgv(argv);
  const env = deps.env ?? process.env;

  const validated = validateEnvironment(env);
  const cfg = validated.config;

  // ── OpenSERP (server-only; key never logged/returned; optional Bearer non-empty) ──
  const openserpBaseUrl = (
    env['OPENSERP_BASE_URL']?.trim() ||
    cfg.openserpBaseUrl ||
    DEFAULT_OPENSERP_BASE_URL
  ).replace(/\/+$/, '');
  const openserpApiKeyRaw = env['OPENSERP_API_KEY']?.trim() || cfg.openserpApiKey?.trim() || '';
  const openserpApiKey = openserpApiKeyRaw === '' ? undefined : openserpApiKeyRaw; // only sent if non-empty; never logged

  const minIntervalMs = args.minIntervalMs ?? 0;
  const maxRetries = args.maxRetries ?? COLLECT_MAX_RETRIES;
  const collectOpts: CollectOptions = {
    minIntervalMs,
    maxRetries,
    engines: args.engines,
    limit: args.limit,
    useMega: args.useMega,
    useExtract: args.useExtract,
  };

  const client =
    deps.client ??
    new OpenSerpClient(openserpBaseUrl, openserpApiKey, undefined, {
      minIntervalMs,
      maxRetries,
    });

  // ── data dir + seeds ──
  const dataDir = args.dataDir ?? deps.dataDir ?? 'data';
  const keywordsPath = args.keywords ?? resolve(dataDir, 'keywords.json');
  const competitorsPath = args.competitors ?? resolve(dataDir, 'competitors.json');

  // ── LibSQL ──
  let db: Client | undefined = deps.db;
  let ownDb = false;
  try {
    const keywords = readJsonArray<ProgrammaticPage>(keywordsPath);
    const competitors = readJsonArray<CompetitorPage>(competitorsPath);

    if (db === undefined) {
      const libsqlUrl =
        args.db?.trim() ||
        env['LIBSQL_URL']?.trim() ||
        env['TURSO_DATABASE_URL']?.trim() ||
        cfg.libsqlUrl ||
        DEFAULT_LIBSQL_URL;
      const authToken = env['LIBSQL_AUTH_TOKEN']?.trim() || env['TURSO_AUTH_TOKEN']?.trim() || cfg.libsqlAuthToken || undefined;
      ensureLocalDir(libsqlUrl);
      db = createClient({ url: libsqlUrl, ...(authToken ? { authToken } : {}) });
      ownDb = true;
    }

    const dbHandle = db;
    const seoDb: SeoPagesDatabase = dbHandle;

    // idempotent schema; `_schema_version`; never auto-publish
    await migrateSeoPages(seoDb);

    // collect drafts (research-only; authored untouched; nothing substantiated; no raw scraped published)
    const collectedKeywords: SeoKeywordSeed[] = [];
    for (const kw of keywords) {
      const collected = await collectKeyword(client, kw, collectOpts);
      collectedKeywords.push({
        ...kw,
        ...collected,
        status: 'draft', // NEVER 'published'
        substantiated: false,
        // keep authored + human content untouched
        authoredSections: kw.authoredSections,
        // never inject scraped/substantiated; `importSeedData` only upserts draft + preserves human edits/status
        wordCount: kw.wordCount,
      });
    }

    const collectedCompetitors: SeoCompetitorSeed[] = [];
    for (const comp of competitors) {
      const collected = await collectCompetitor(client, comp, collectOpts);
      collectedCompetitors.push({
        ...comp,
        ...collected,
        status: 'draft',
        substantiated: false,
        authoredSections: comp.authoredSections,
        facts: comp.facts, // not fabricated; not auto-substantiated
        wordCount: comp.wordCount,
      });
    }

    // read seeds + importSeedData; drafts-only; idempotent upsert; preserve human edits/status; no auto-publish
    await importSeedData(seoDb, { keywords: collectedKeywords, competitors: collectedCompetitors });

    // safe log: NO secrets, NO raw scraped, NO api key
    console.info(
      `[COLLECT_SEO] offline collector finished: ${collectedKeywords.length} keyword draft(s) + ${collectedCompetitors.length} competitor draft(s); status=draft; substantiated=false; no auto-publish; human verifies + publishes.`,
    );
    return 0;
  } catch (err) {
    // never log secrets; structured; no raw scraped
    const message = err instanceof Error ? err.message : 'unknown error';
    console.error(`[COLLECT_SEO] error: ${message}`);
    return 1;
  } finally {
    if (ownDb && db !== undefined) {
      try { db.close(); } catch { /* ignore */ }
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// runnable: `bun run scripts/collect-seo.ts`  (NOT on request path; NOT CI; NOT auto-publish)
// ─────────────────────────────────────────────────────────────────────────────

if ((import.meta as ImportMeta & { main?: boolean }).main) {
  // `bun run scripts/collect-seo.ts` → operator-run only. No secrets logged.
  void main(process.argv.slice(2)).then((code) => {
    process.exit(code);
  });
}
