/**
 * Typed server-only client for karust/openserp v2.2.0.
 *
 * Contract (verified against docs/openapi.yaml v2.2.0):
 *  - GET  /{engine}/search   engine = google|yandex|baidu|bing|duck|ecosia (`duck`=DuckDuckGo)
 *  - GET  /mega/search, GET /mega/engines
 *  - GET|POST /extract, POST /extract/batch
 *  - GET  /health, GET /ready
 *  - format=json, features=true
 *  - base URL = OPENSERP_BASE_URL trimmed of trailing '/', used as path-prefix root
 *    (local OSS http://127.0.0.1:7000 no /v1; OpenSERP Cloud https://api.openserp.org/v1 -> /v1/...)
 *  - OPENSERP_API_KEY optional; Authorization: Bearer <key> ONLY when non-empty; never logged/returned
 *  - v2 envelope {query,meta,results,serp_features,pagination}; errors {error,code,message,reason}
 *  - throttle + retry/backoff on 429/502/503/504 + meta.engines_failed; per-engine fallback
 *
 * Server-only. No secrets in source. No fake endpoints.
 */

export type OpenSerpEngine = 'google' | 'yandex' | 'baidu' | 'bing' | 'duck' | 'ecosia';

export const OPENSERP_ENGINES: readonly OpenSerpEngine[] = [
  'google',
  'yandex',
  'baidu',
  'bing',
  'duck',
  'ecosia',
];

/** Per-engine fallback order when the requested engine fails. */
const FALLBACK_ENGINES: readonly OpenSerpEngine[] = ['google', 'bing', 'duck', 'ecosia', 'yandex', 'baidu'];

export const OPENSERP_DEFAULT_BASE_URL = 'http://127.0.0.1:7000';

export type OpenSerpExtractMode = 'auto' | 'fast' | 'rendered';

/** SERP block type. Real v2.2.0 enum; `(string & {})` keeps forward-compat without `any`. */
export type OpenSerpResultType =
  | 'organic'
  | 'ad'
  | 'featured_snippet'
  | 'knowledge_panel'
  | 'people_also_ask'
  | 'video'
  | 'image'
  | 'news'
  | 'shopping'
  | 'local'
  | 'answer_box'
  | 'ai_summary'
  | 'related_questions'
  | 'related_searches'
  | 'sitelinks'
  | 'videos'
  | 'images_inline'
  | 'calculator'
  | 'weather'
  | 'dictionary'
  | (string & {});

export interface OpenSerpPosition {
  absolute: number;
}

export interface OpenSerpDomainInfo {
  tld?: string;
  sld?: string;
  category?: string;
}

export interface OpenSerpClassification {
  content_type?: string;
  source_hint?: string;
}

/** Extracted target-page content. `format:'markdown'`, `content`, or `page_content`. */
export interface OpenSerpExtracted {
  format: 'markdown' | 'text';
  content: string;
  title?: string;
  mode_used?: string;
  fetched_at?: string;
  error?: string;
}

export interface OpenSerpResult {
  id: string;
  rank: number;
  type: OpenSerpResultType;
  title: string;
  url: string;
  display_url: string;
  snippet: string;
  domain: string;
  favicon: string;
  position: OpenSerpPosition;
  engine: string;
  domain_info?: OpenSerpDomainInfo;
  classification?: OpenSerpClassification;
  extracted?: OpenSerpExtracted;
}

export interface OpenSerpFeatureLink {
  title?: string;
  url: string;
}

export interface OpenSerpFeatureItem {
  title?: string;
  text?: string;
  link?: string;
}

export interface OpenSerpSerpFeature {
  id: string;
  engine: string;
  type: OpenSerpResultType;
  extracted_at: string;
  title?: string;
  text?: string;
  links?: OpenSerpFeatureLink[];
  items?: OpenSerpFeatureItem[];
  source_result_ids?: string[];
  position?: OpenSerpPosition;
  confidence?: number;
}

export interface OpenSerpEngineError {
  engine: string;
  error: string;
  message?: string;
}

export interface OpenSerpMeta {
  request_id: string;
  requested_at: string;
  took_ms: number;
  engines_failed: string[];
  engine_errors: OpenSerpEngineError[];
  version: string;
  partial?: boolean;
  total_results?: number;
}

export interface OpenSerpPagination {
  page: number;
  has_more: boolean;
  next_start: number;
}

export interface OpenSerpQuery {
  text: string;
  engines_requested: string[];
  lang?: string;
  region?: string;
}

export interface OpenSerpEnvelope {
  query: OpenSerpQuery;
  meta: OpenSerpMeta;
  results: OpenSerpResult[];
  serp_features: OpenSerpSerpFeature[];
  pagination: OpenSerpPagination;
  /** mega-only clusters */
  clusters?: unknown[];
}

/** Real karust/openserp v2.2.0 `ExtractResult`, plus `extracted`/`page_content`. */
export interface OpenSerpExtractResult {
  url?: string;
  title?: string;
  description?: string;
  /** clean markdown body */
  markdown?: string;
  /** plain text body */
  text?: string;
  /** `extracted.{format:'markdown',content}` */
  extracted?: OpenSerpExtracted;
  /** `page_content` markdown (e.g. /extract/batch items) */
  page_content?: string;
  format?: string;
  content?: string;
  canonical?: string;
  lang?: string;
  headings?: unknown[];
  links?: unknown[];
  schema_org?: unknown[];
  og_tags?: Record<string, string>;
  meta?: Record<string, unknown>;
  /** batch-item metadata; failed items carry `source` + `error` */
  metadata?: Record<string, string>;
}

/** karust/openserp v2.2.0 error `{error,code,message,reason}` + HTTP `status`. */
export class OpenSerpError extends Error {
  readonly error: string;
  readonly code: string | number;
  readonly reason?: string;
  readonly status?: number;
  readonly requestId?: string;

  constructor(params: {
    error: string;
    code: string | number;
    message: string;
    reason?: string;
    status?: number;
    requestId?: string;
    cause?: unknown;
  }) {
    super(params.message, params.cause !== undefined ? { cause: params.cause } : undefined);
    this.name = 'OpenSerpError';
    this.error = params.error;
    this.code = params.code;
    this.reason = params.reason;
    this.status = params.status;
    this.requestId = params.requestId;
  }
}

export interface OpenSerpSearchParams {
  text?: string;
  lang?: string;
  region?: string;
  /** 1-100 */
  limit?: number;
  start?: number;
  /** `extract=N` (0-5; true=1, false=0); `extract_mode` implies extract=true */
  extract?: boolean | number;
  extract_mode?: OpenSerpExtractMode;
  site?: string;
  date?: string;
  /** `format=json` always sent; `features=true` always sent */
  format?: 'json';
  features?: boolean;
  resolve_urls?: boolean;
}

export interface OpenSerpMegaSearchParams extends OpenSerpSearchParams {
  /** engines; `duckduckgo`/`ddg` accepted in mega `engines`; `duck`=DuckDuckGo */
  engines?: string[];
  mode?: 'balanced' | 'any' | 'fast';
  dedupe?: boolean;
  merge?: boolean;
}

export interface OpenSerpExtractParams {
  mode?: OpenSerpExtractMode;
  /** alias accepted; emitted as `mode` */
  extract_mode?: OpenSerpExtractMode;
  preserve_structure?: boolean;
  clean?: boolean;
  use_llms_txt?: boolean;
  min_runes?: number;
  lang?: string;
}

export interface OpenSerpClientOptions {
  minIntervalMs?: number;
  maxRetries?: number;
}

/** Normalize OPENSERP_BASE_URL: default local OSS; trim trailing `/`; keep path-prefix root. */
export function normalizeBaseUrl(raw: string | undefined): string {
  if (raw === undefined || raw === null) return OPENSERP_DEFAULT_BASE_URL;
  const trimmed = raw.trim();
  if (trimmed === '') return OPENSERP_DEFAULT_BASE_URL;
  return trimmed.replace(/\/+$/, '');
}

/** `Authorization: Bearer <key>` ONLY when apiKey is non-empty. Never logs/returns the key. */
export function authHeaders(apiKey: string | undefined): Record<string, string> {
  if (apiKey === undefined || apiKey === null) return {};
  if (apiKey.trim() === '') return {};
  return { Authorization: `Bearer ${apiKey.trim()}` };
}

const TRANSIENT_STATUSES: ReadonlySet<number> = new Set([429, 502, 503, 504]);
const RETRY_BASE_MS = 50;
const RETRY_MAX_MS = 2_000;
const DEFAULT_MAX_RETRIES = 2;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, Math.max(0, ms));
  });
}

function backoffMs(attempt: number): number {
  return Math.min(RETRY_MAX_MS, RETRY_BASE_MS * 2 ** Math.max(0, attempt - 1));
}

function retryAfterMs(res: Response): number | undefined {
  const header = res.headers.get('retry-after');
  if (!header) return undefined;
  const seconds = Number(header);
  if (!Number.isNaN(seconds)) return Math.max(0, seconds * 1000);
  const date = Date.parse(header);
  if (!Number.isNaN(date)) return Math.max(0, date - Date.now());
  return undefined;
}

function isTransient(status: number): boolean {
  return TRANSIENT_STATUSES.has(status);
}

async function safeJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function num(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

function normalizeMeta(value: unknown): OpenSerpMeta {
  const o = asRecord(value);
  const meta: OpenSerpMeta = {
    request_id: str(o['request_id']),
    requested_at: str(o['requested_at']),
    took_ms: num(o['took_ms']),
    engines_failed: stringArray(o['engines_failed']),
    engine_errors: Array.isArray(o['engine_errors'])
      ? (o['engine_errors'] as OpenSerpEngineError[])
      : [],
    version: str(o['version']),
  };
  if (typeof o['partial'] === 'boolean') meta.partial = o['partial'];
  if (typeof o['total_results'] === 'number') meta.total_results = o['total_results'];
  return meta;
}

function normalizePagination(value: unknown): OpenSerpPagination {
  const o = asRecord(value);
  return {
    page: num(o['page'], 1),
    has_more: typeof o['has_more'] === 'boolean' ? o['has_more'] : false,
    next_start: num(o['next_start']),
  };
}

function normalizeQuery(value: unknown): OpenSerpQuery {
  const o = asRecord(value);
  const query: OpenSerpQuery = {
    text: str(o['text']),
    engines_requested: stringArray(o['engines_requested']),
  };
  if (typeof o['lang'] === 'string') query.lang = o['lang'];
  if (typeof o['region'] === 'string') query.region = o['region'];
  return query;
}

function normalizeEnvelope(body: unknown): OpenSerpEnvelope {
  const o = asRecord(body);
  const envelope: OpenSerpEnvelope = {
    query: normalizeQuery(o['query']),
    meta: normalizeMeta(o['meta']),
    results: Array.isArray(o['results']) ? (o['results'] as OpenSerpResult[]) : [],
    serp_features: Array.isArray(o['serp_features'])
      ? (o['serp_features'] as OpenSerpSerpFeature[])
      : [],
    pagination: normalizePagination(o['pagination']),
  };
  if (Array.isArray(o['clusters'])) envelope.clusters = o['clusters'] as unknown[];
  return envelope;
}

function enginesFailed(env: OpenSerpEnvelope): string[] {
  return Array.isArray(env.meta.engines_failed) ? env.meta.engines_failed : [];
}

function toOpenSerpError(status: number, body: unknown): OpenSerpError {
  const o = asRecord(body);
  const errorClass = str(o['error'], status >= 500 ? 'server_error' : 'client_error');
  const code =
    typeof o['code'] === 'string' || typeof o['code'] === 'number' ? o['code'] : status;
  const message = str(o['message'], `OpenSERP request failed with status ${status}`);
  const reason = typeof o['reason'] === 'string' ? o['reason'] : undefined;
  const requestId = typeof o['request_id'] === 'string' ? o['request_id'] : undefined;
  return new OpenSerpError({ error: errorClass, code, message, reason, status, requestId });
}

function appendParams(url: URL, params: Record<string, unknown> | undefined, skip: Set<string>): void {
  if (!params) return;
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || skip.has(key)) continue;
    if (typeof value === 'string') {
      url.searchParams.set(key, value);
    } else if (typeof value === 'number' || typeof value === 'boolean') {
      url.searchParams.set(key, String(value));
    } else if (Array.isArray(value)) {
      url.searchParams.set(key, value.join(','));
    }
    // objects are not emitted as query params
  }
}

export class OpenSerpClient {
  private readonly baseUrl: string;
  private readonly apiKey: string | undefined;
  private readonly fetchImpl: typeof fetch;
  private readonly minIntervalMs: number;
  private readonly maxRetries: number;
  private lastRequestAt = 0;

  constructor(
    baseUrl: string,
    apiKey?: string,
    fetchImpl?: typeof fetch,
    opts?: OpenSerpClientOptions,
  ) {
    this.baseUrl = normalizeBaseUrl(baseUrl);
    this.apiKey = apiKey;
    this.fetchImpl = fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.minIntervalMs = opts?.minIntervalMs ?? 0;
    this.maxRetries = opts?.maxRetries ?? DEFAULT_MAX_RETRIES;
  }

  /** GET /{engine}/search */
  async search(engine: OpenSerpEngine, params: OpenSerpSearchParams = {}): Promise<OpenSerpEnvelope> {
    const order: OpenSerpEngine[] = [
      engine,
      ...FALLBACK_ENGINES.filter((e) => e !== engine),
    ];

    let lastError: unknown;
    for (const candidate of order) {
      const url = this.buildUrl(`/${candidate}/search`, params as Record<string, unknown>, {
        format: true,
        features: true,
      });
      try {
        const env = await this.requestEnvelope(url, { method: 'GET' }, /* retryEnginesFailed */ true);
        if (enginesFailed(env).includes(candidate)) {
          lastError = new OpenSerpError({
            error: 'all_engines_failed',
            code: 'all_engines_failed',
            message: `OpenSERP engine '${candidate}' failed`,
            status: 502,
          });
          continue; // per-engine fallback
        }
        return env;
      } catch (err) {
        lastError = err;
        continue; // per-engine fallback
      }
    }

    if (lastError instanceof OpenSerpError) throw lastError;
    throw new OpenSerpError({
      error: 'all_engines_failed',
      code: 'all_engines_failed',
      message: lastError instanceof Error ? lastError.message : 'OpenSERP search failed',
      cause: lastError,
    });
  }

  /** GET /mega/search */
  async megaSearch(params: OpenSerpMegaSearchParams = {}): Promise<OpenSerpEnvelope> {
    let engines: string[] | undefined = params.engines ? [...params.engines] : undefined;
    let attempt = 0;

    for (;;) {
      const effective: OpenSerpMegaSearchParams = engines === undefined ? params : { ...params, engines };
      const url = this.buildUrl('/mega/search', effective as Record<string, unknown>, {
        format: true,
        features: true,
      });
      const env = await this.requestEnvelope(url, { method: 'GET' }, /* retryEnginesFailed */ false);
      const failed = enginesFailed(env);

      if (failed.length > 0 && attempt < this.maxRetries) {
        const base = engines ?? [...OPENSERP_ENGINES];
        const remaining = base.filter((e) => !failed.includes(e));
        if (remaining.length > 0 && (engines === undefined || remaining.length < base.length)) {
          engines = remaining; // per-engine fallback: drop failed engines
          attempt += 1;
          await sleep(backoffMs(attempt));
          continue;
        }
      }
      return env;
    }
  }

  /** POST /extract */
  async extract(url: string, params?: OpenSerpExtractParams): Promise<OpenSerpExtractResult> {
    const body: Record<string, unknown> = { url, ...this.extractBody(params) };
    const target = this.buildUrl('/extract', {}, { format: true });
    const res = await this.fetchWithRetry(target, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...authHeaders(this.apiKey) },
      body: JSON.stringify(body),
    });
    return (await safeJson(res)) as OpenSerpExtractResult;
  }

  /** POST /extract/batch (max 20 URLs after dedup) */
  async extractBatch(urls: string[], params?: OpenSerpExtractParams): Promise<OpenSerpExtractResult[]> {
    const deduped = Array.from(new Set(urls));
    const body: Record<string, unknown> = { urls: deduped, ...this.extractBody(params) };
    const target = this.buildUrl('/extract/batch', {}, { format: true });
    const res = await this.fetchWithRetry(target, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...authHeaders(this.apiKey) },
      body: JSON.stringify(body),
    });
    const parsed = await safeJson(res);
    return Array.isArray(parsed) ? (parsed as OpenSerpExtractResult[]) : [];
  }

  // ── internals ──────────────────────────────────────────────────────────────

  private extractBody(params?: OpenSerpExtractParams): Record<string, unknown> {
    if (!params) return {};
    const body: Record<string, unknown> = {};
    const mode = params.mode ?? params.extract_mode;
    if (mode !== undefined) body['mode'] = mode;
    if (params.preserve_structure !== undefined) body['preserve_structure'] = params.preserve_structure;
    if (params.clean !== undefined) body['clean'] = params.clean;
    if (params.use_llms_txt !== undefined) body['use_llms_txt'] = params.use_llms_txt;
    if (params.min_runes !== undefined) body['min_runes'] = params.min_runes;
    if (params.lang !== undefined) body['lang'] = params.lang;
    return body;
  }

  private buildUrl(
    path: string,
    params: Record<string, unknown>,
    forced: { format?: boolean; features?: boolean },
  ): string {
    const url = new URL(`${this.baseUrl}${path}`);
    appendParams(url, params, new Set(['format', 'features']));
    if (forced.format) url.searchParams.set('format', 'json');
    if (forced.features) url.searchParams.set('features', 'true');
    return url.toString();
  }

  private async throttle(): Promise<void> {
    if (this.minIntervalMs <= 0) return;
    const now = Date.now();
    const wait = this.minIntervalMs - (now - this.lastRequestAt);
    if (wait > 0) await sleep(wait);
  }

  private async fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
    let attempt = 0;
    for (;;) {
      await this.throttle();
      this.lastRequestAt = Date.now();

      let res: Response;
      try {
        res = await this.fetchImpl(url, init);
      } catch (cause) {
        if (attempt < this.maxRetries) {
          attempt += 1;
          await sleep(backoffMs(attempt));
          continue;
        }
        throw new OpenSerpError({
          error: 'network_error',
          code: 'network_error',
          message: cause instanceof Error ? cause.message : 'OpenSERP network error',
          cause,
        });
      }

      if (res.ok) return res;

      const body = await safeJson(res);
      const err = toOpenSerpError(res.status, body);
      if (isTransient(res.status) && attempt < this.maxRetries) {
        attempt += 1;
        await sleep(retryAfterMs(res) ?? backoffMs(attempt));
        continue;
      }
      throw err;
    }
  }

  private async requestEnvelope(
    url: string,
    init: RequestInit,
    retryEnginesFailed: boolean,
  ): Promise<OpenSerpEnvelope> {
    const headers = { ...(init.headers ?? {}), ...authHeaders(this.apiKey) };
    let attempt = 0;

    for (;;) {
      const res = await this.fetchWithRetry(url, { ...init, headers });
      let body: unknown;
      try {
        body = await res.json();
      } catch (cause) {
        throw new OpenSerpError({
          error: 'invalid_response',
          code: 'invalid_response',
          message: 'OpenSERP returned a non-JSON response',
          cause,
        });
      }
      const env = normalizeEnvelope(body);

      // retry/backoff on meta.engines_failed (transient HTTP handled in fetchWithRetry)
      if (retryEnginesFailed && enginesFailed(env).length > 0 && attempt < this.maxRetries) {
        attempt += 1;
        await sleep(backoffMs(attempt));
        continue;
      }
      return env;
    }
  }
}
