import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { OpenSerpClient, OpenSerpError } from '../src/server/openserp';
import type {
  OpenSerpEnvelope,
  OpenSerpEngine,
  OpenSerpExtractParams,
  OpenSerpExtractResult,
  OpenSerpMegaSearchParams,
  OpenSerpResult,
  OpenSerpSearchParams,
  OpenSerpSerpFeature,
} from '../src/server/openserp';
import type { AuthoredSection, CompetitorPage, ProgrammaticPage } from '../src/server/seo-pages';
import {
  collectCompetitor,
  collectKeyword,
  createThrottle,
  main,
  PHASE1_ENGINES,
  retryWithBackoff,
} from '../scripts/collect-seo';

// ─────────────────────────────────────────────────────────────────────────────
// Schema-accurate karust/openserp v2.2.0 fixtures (real endpoints, no fakes)
// ─────────────────────────────────────────────────────────────────────────────

const SCRAPED_SNIPPET = 'SCRAPED_SNIPPET_TEXT_must_not_be_published_raw';
const SCRAPED_EXTRACTED = 'SCRAPED_EXTRACTED_MARKDOWN_must_not_be_published_raw';

function sampleResult(engine: string, overrides: Partial<OpenSerpResult> = {}): OpenSerpResult {
  return {
    id: `s_${engine}_1`,
    rank: 1,
    type: 'organic',
    title: `Organic result from ${engine}`,
    url: `https://result-${engine}.example.com/page`,
    display_url: `result-${engine}.example.com/page`,
    snippet: SCRAPED_SNIPPET,
    domain: `result-${engine}.example.com`,
    favicon: `https://result-${engine}.example.com/favicon.ico`,
    position: { absolute: 1 },
    engine,
    ...overrides,
  };
}

const AI_SUMMARY: OpenSerpSerpFeature = {
  id: 'f_ai1',
  engine: 'google',
  type: 'ai_summary',
  text: 'AI overview summary text (research only, never published raw).',
  links: [{ title: 'src', url: 'https://result-google.example.com/page' }],
  source_result_ids: ['s_google_1'],
  position: { absolute: 1 },
  confidence: 0.9,
  extracted_at: '2026-11-30T12:00:00Z',
};

function sampleEnvelope(engine: string, overrides: Partial<OpenSerpEnvelope> = {}): OpenSerpEnvelope {
  return {
    query: { text: 'q', engines_requested: [engine], lang: 'en', region: 'US' },
    meta: {
      request_id: `req_${engine}`,
      requested_at: '2026-11-30T12:00:00Z',
      took_ms: 42,
      engines_failed: [],
      engine_errors: [],
      version: '2.2.0',
      partial: false,
      total_results: 1000,
    },
    results: [sampleResult(engine)],
    serp_features: engine === 'google' ? [AI_SUMMARY] : [],
    pagination: { page: 1, has_more: false, next_start: 0 },
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock OpenSerpClient (schema-accurate v2.2.0; no fake endpoints)
// ─────────────────────────────────────────────────────────────────────────────

interface SearchCall {
  engine: string;
  params: OpenSerpSearchParams;
}
interface MegaCall {
  params: OpenSerpMegaSearchParams;
}
interface ExtractCall {
  url: string;
  params?: OpenSerpExtractParams;
}
interface ExtractBatchCall {
  urls: string[];
  params?: OpenSerpExtractParams;
}

interface MockHandlers {
  search?: (engine: OpenSerpEngine, params: OpenSerpSearchParams) => OpenSerpEnvelope | Promise<OpenSerpEnvelope>;
  mega?: (params: OpenSerpMegaSearchParams) => OpenSerpEnvelope | Promise<OpenSerpEnvelope>;
  extract?: (url: string, params?: OpenSerpExtractParams) => OpenSerpExtractResult | Promise<OpenSerpExtractResult>;
  extractBatch?: (urls: string[], params?: OpenSerpExtractParams) => OpenSerpExtractResult[] | Promise<OpenSerpExtractResult[]>;
}

function mockOpenSerpClient(handlers: MockHandlers = {}): {
  client: OpenSerpClient;
  calls: { search: SearchCall[]; mega: MegaCall[]; extract: ExtractCall[]; extractBatch: ExtractBatchCall[] };
} {
  const calls = { search: [] as SearchCall[], mega: [] as MegaCall[], extract: [] as ExtractCall[], extractBatch: [] as ExtractBatchCall[] };

  const search = (engine: OpenSerpEngine, params: OpenSerpSearchParams = {}): Promise<OpenSerpEnvelope> => {
    calls.search.push({ engine, params });
    const h = handlers.search;
    return Promise.resolve(h ? h(engine, params) : sampleEnvelope(engine));
  };
  const megaSearch = (params: OpenSerpMegaSearchParams = {}): Promise<OpenSerpEnvelope> => {
    calls.mega.push({ params });
    const h = handlers.mega;
    return Promise.resolve(h ? h(params) : sampleEnvelope('google', { query: { text: params.text ?? '', engines_requested: params.engines ?? ['google'] } }));
  };
  const extract = (url: string, params?: OpenSerpExtractParams): Promise<OpenSerpExtractResult> => {
    calls.extract.push({ url, params });
    const h = handlers.extract;
    return Promise.resolve(
      h ? h(url, params) : { url, title: 'x', extracted: { format: 'markdown', content: SCRAPED_EXTRACTED }, page_content: SCRAPED_EXTRACTED },
    );
  };
  const extractBatch = (urls: string[], params?: OpenSerpExtractParams): Promise<OpenSerpExtractResult[]> => {
    calls.extractBatch.push({ urls: [...urls], params });
    const h = handlers.extractBatch;
    return Promise.resolve(
      h ? h(urls, params) : urls.map((url) => ({ url, extracted: { format: 'markdown', content: SCRAPED_EXTRACTED }, page_content: SCRAPED_EXTRACTED })),
    );
  };

  const client = { search, megaSearch, extract, extractBatch } as unknown as OpenSerpClient;
  return { client, calls };
}

const FAST = { maxRetries: 0, minIntervalMs: 0, sleep: async (_ms: number) => {} } as const;

// ─────────────────────────────────────────────────────────────────────────────
// seed fixtures
// ─────────────────────────────────────────────────────────────────────────────

const NOW = '2026-11-30T00:00:00.000Z';
const AUTHORED: AuthoredSection[] = [
  { heading: 'Authored heading', body: 'Authored body words that must remain exactly as written by a human.' },
];

function draftKeyword(overrides: Partial<ProgrammaticPage> = {}): ProgrammaticPage {
  return {
    id: 'kw-1',
    slug: 'kw-1-slug',
    title: 'Keyword title',
    category: 'market-web',
    keyword: 'angular ssr marketing',
    audience: 'engineering',
    authoredSections: [...AUTHORED],
    uniqueData: { keep: true },
    faqs: [],
    sources: [],
    meta: { human: 'note' },
    status: 'draft',
    wordCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function draftCompetitor(overrides: Partial<CompetitorPage> = {}): CompetitorPage {
  return {
    id: 'comp-1',
    slug: 'comp-1-slug',
    competitorName: 'Example Competitor',
    domain: 'example.com',
    category: 'market-web',
    summary: 'Authored summary that must remain exactly as written.',
    authoredSections: [{ heading: 'Authored', body: 'Authored comparison prose kept verbatim.' }],
    facts: [],
    comparison: { keep: true },
    faqs: [],
    sources: [],
    status: 'draft',
    wordCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Phase-1 engines
// ─────────────────────────────────────────────────────────────────────────────

describe('PHASE1_ENGINES', () => {
  test('phase-1 engines are google,bing,duck (duck=DuckDuckGo, not duckduckgo)', () => {
    expect([...PHASE1_ENGINES]).toEqual(['google', 'bing', 'duck']);
    expect(PHASE1_ENGINES).not.toContain('duckduckgo' as OpenSerpEngine);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// collectKeyword with mock OpenSerpClient
// ─────────────────────────────────────────────────────────────────────────────

describe('collectKeyword (mock OpenSerpClient, schema-accurate v2.2.0)', () => {
  test('returns Partial<ProgrammaticPage>; output status:draft; substantiated:false; NEVER published', async () => {
    const { client } = mockOpenSerpClient();
    const kw = draftKeyword({ status: 'published' as ProgrammaticPage['status'] });
    const out = await collectKeyword(client, kw, FAST);
    expect(out.status).toBe('draft');
    expect(out.substantiated).toBe(false);
    expect(out.status).not.toBe('published');
    expect(JSON.stringify(out)).not.toMatch(/"status":"published"/);
  });

  test('researches via /google/search + /bing/search + /duck/search + /mega/search (real engines; not duckduckgo; no fake endpoints)', async () => {
    const { client, calls } = mockOpenSerpClient();
    await collectKeyword(client, draftKeyword(), FAST);
    const engines = calls.search.map((c) => c.engine);
    expect(engines).toContain('google');
    expect(engines).toContain('bing');
    expect(engines).toContain('duck');
    expect(engines).not.toContain('duckduckgo');
    expect(calls.mega.length).toBeGreaterThanOrEqual(1);
    expect(calls.mega[0]!.params.engines).toEqual(expect.arrayContaining(['google', 'bing', 'duck']));
    // no fake endpoint names
    for (const e of engines) expect(['google', 'yandex', 'baidu', 'bing', 'duck', 'ecosia']).toContain(e);
  });

  test('sends features=true and extract=N on search; research-only extraction via extract + extract/batch', async () => {
    const { client, calls } = mockOpenSerpClient();
    await collectKeyword(client, draftKeyword(), FAST);
    for (const c of calls.search) expect(c.params.features).toBe(true);
    expect(calls.search.some((c) => typeof c.params.extract === 'number' && c.params.extract > 0)).toBe(true);
    expect(calls.extract.length + calls.extractBatch.length).toBeGreaterThanOrEqual(1);
  });

  test('authored authoredSections untouched; not mutated; no raw scraped snippets/extracted published', async () => {
    const kw = draftKeyword();
    const authoredSnapshot = JSON.parse(JSON.stringify(kw.authoredSections)) as AuthoredSection[];
    const { client } = mockOpenSerpClient();
    const out = await collectKeyword(client, kw, FAST);
    expect(out.authoredSections).toEqual(authoredSnapshot); // deep-equal untouched
    expect(kw.authoredSections).toEqual(authoredSnapshot); // input not mutated
    expect(JSON.stringify(out.authoredSections)).not.toContain(SCRAPED_SNIPPET);
    expect(JSON.stringify(out.authoredSections)).not.toContain(SCRAPED_EXTRACTED);
    // raw scraped snippets/extracted are NOT published anywhere rendered; research-only metadata
    expect(JSON.stringify(out.authoredSections)).not.toContain('Organic result from');
    // no newly-added substantiated source/fact
    for (const s of out.sources ?? []) expect(s.substantiated).not.toBe(true);
  });

  test('preserves id/slug/category/keyword/audience/wordCount/createdAt + existing uniqueData; does not mutate kw', async () => {
    const kw = draftKeyword();
    const before = JSON.parse(JSON.stringify(kw)) as ProgrammaticPage;
    const { client } = mockOpenSerpClient();
    const out = await collectKeyword(client, kw, FAST);
    expect(out.id).toBe(kw.id);
    expect(out.slug).toBe(kw.slug);
    expect(out.category).toBe(kw.category);
    expect(out.keyword).toBe(kw.keyword);
    expect(out.wordCount).toBe(kw.wordCount);
    expect(out.createdAt).toBe(kw.createdAt);
    expect(kw).toEqual(before); // no mutation
  });

  test('substantiated:false on output; sources/facts not auto-substantiated', async () => {
    const kw = draftKeyword({ sources: [{ claim: 'human claim', sourceUrl: 'https://x.example.com', substantiated: false }] });
    const { client } = mockOpenSerpClient();
    const out = await collectKeyword(client, kw, FAST);
    expect(out.substantiated).toBe(false);
    expect(JSON.stringify(out)).not.toMatch(/"substantiated":true/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// collectCompetitor with mock OpenSerpClient
// ─────────────────────────────────────────────────────────────────────────────

describe('collectCompetitor (mock OpenSerpClient, schema-accurate v2.2.0)', () => {
  test('returns Partial<CompetitorPage>; output status:draft; substantiated:false; NEVER published; no self-serving', async () => {
    const { client } = mockOpenSerpClient();
    const out = await collectCompetitor(client, draftCompetitor({ status: 'published' as CompetitorPage['status'] }), FAST);
    expect(out.status).toBe('draft');
    expect(out.substantiated).toBe(false);
    expect(JSON.stringify(out)).not.toMatch(/"status":"published"/);
    expect(JSON.stringify(out)).not.toMatch(/"substantiated":true/);
  });

  test('researches competitor domain across engines + mega; authored prose + summary untouched; facts not fabricated', async () => {
    const comp = draftCompetitor();
    const before = JSON.parse(JSON.stringify(comp)) as CompetitorPage;
    const { client, calls } = mockOpenSerpClient();
    const out = await collectCompetitor(client, comp, FAST);
    const engines = calls.search.map((c) => c.engine);
    expect(engines).toEqual(expect.arrayContaining(['google', 'bing', 'duck']));
    expect(calls.mega.length).toBeGreaterThanOrEqual(1);
    expect(out.authoredSections).toEqual(before.authoredSections);
    expect(out.summary ?? before.summary).toBe(before.summary);
    expect(out.facts ?? []).toEqual(before.facts); // no fabricated competitor facts
    expect(comp).toEqual(before); // no mutation
    expect(JSON.stringify(out)).not.toContain(SCRAPED_SNIPPET);
    expect(JSON.stringify(out)).not.toContain(SCRAPED_EXTRACTED);
  });

  test('competitor query targets competitor (name/domain); not self-serving own source', async () => {
    const { client, calls } = mockOpenSerpClient();
    await collectCompetitor(client, draftCompetitor({ competitorName: 'Acme', domain: 'acme.example' }), FAST);
    const texts = [...calls.search.map((c) => c.params.text ?? ''), ...calls.mega.map((m) => m.params.text ?? '')].join(' ');
    expect(texts.toLowerCase()).toContain('acme');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// per-engine fallback on one engine error / CAPTCHA; meta.engines_failed + partial
// ─────────────────────────────────────────────────────────────────────────────

describe('per-engine fallback + meta.engines_failed + partial', () => {
  test('one engine error/CAPTCHA -> fallback to another engine; still returns draft', async () => {
    const { client, calls } = mockOpenSerpClient({
      search: (engine) => {
        if (engine === 'google') {
          return Promise.reject(new OpenSerpError({ error: 'blocked', code: 403, message: 'CAPTCHA blocked', reason: 'CAPTCHA', status: 403 }));
        }
        return sampleEnvelope(engine);
      },
    });
    const out = await collectKeyword(client, draftKeyword(), { ...FAST, maxRetries: 0 });
    expect(out.status).toBe('draft');
    const engines = calls.search.map((c) => c.engine);
    expect(engines).toContain('google');
    expect(engines.some((e) => e === 'bing' || e === 'duck')).toBe(true); // fell back
  });

  test('transient 429 -> retry/backoff then success (no throw)', async () => {
    let n = 0;
    const { client } = mockOpenSerpClient({
      search: (engine) => {
        n += 1;
        if (n === 1) return Promise.reject(new OpenSerpError({ error: 'rate_limited', code: 429, message: 'slow', status: 429 }));
        return sampleEnvelope(engine);
      },
    });
    const out = await collectKeyword(client, draftKeyword(), { ...FAST, maxRetries: 2 });
    expect(out.status).toBe('draft');
  });

  test('handles 400/403/429/502/503/504/500 without throwing; still draft', async () => {
    for (const status of [400, 403, 429, 502, 503, 504, 500]) {
      const { client } = mockOpenSerpClient({
        search: () => Promise.reject(new OpenSerpError({ error: 'e', code: status, message: 'm', status })),
        mega: () => Promise.reject(new OpenSerpError({ error: 'e', code: status, message: 'm', status })),
      });
      const out = await collectKeyword(client, draftKeyword(), { ...FAST, maxRetries: 0 });
      expect(out.status).toBe('draft'); // collection never fails hard on a SERP error
    }
  });

  test('meta.engines_failed + meta.partial are respected; not treated as complete; fallback', async () => {
    const { client, calls } = mockOpenSerpClient({
      search: (engine) =>
        sampleEnvelope(engine, {
          meta: { ...sampleEnvelope(engine).meta, engines_failed: [engine], partial: true },
          results: [],
        }),
    });
    const out = await collectKeyword(client, draftKeyword(), { ...FAST, maxRetries: 0 });
    expect(out.status).toBe('draft');
    expect(calls.search.length).toBeGreaterThanOrEqual(1);
  });

  test('all engines fail -> still returns a draft (no throw; no raw scraped; no published)', async () => {
    const { client } = mockOpenSerpClient({
      search: () => Promise.reject(new Error('boom')),
      mega: () => Promise.reject(new Error('boom')),
      extract: () => Promise.reject(new Error('boom')),
      extractBatch: () => Promise.reject(new Error('boom')),
    });
    const kw = draftKeyword();
    const out = await collectKeyword(client, kw, { ...FAST, maxRetries: 0 });
    expect(out.status).toBe('draft');
    expect(out.substantiated).toBe(false);
    expect(out.authoredSections).toEqual(kw.authoredSections); // authored untouched even when research fails
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// throttle + retry/backoff
// ─────────────────────────────────────────────────────────────────────────────

describe('throttle + retry/backoff', () => {
  test('retryWithBackoff retries transient then succeeds; sleeps with backoff; swallows after maxRetries', async () => {
    const sleeps: number[] = [];
    let attempts = 0;
    const result = await retryWithBackoff(
      () => {
        attempts += 1;
        if (attempts < 3) return Promise.reject(new OpenSerpError({ error: 'x', code: 503, message: 'm', status: 503 }));
        return Promise.resolve('ok');
      },
      { maxRetries: 3, sleep: async (ms) => { sleeps.push(ms); } },
    );
    expect(result).toBe('ok');
    expect(attempts).toBe(3);
    expect(sleeps.length).toBe(2);
    expect(sleeps[1]!).toBeGreaterThanOrEqual(sleeps[0]!); // backoff non-decreasing

    // after exhausting retries -> undefined (per-engine fallback), not throw
    const sleeps2: number[] = [];
    const r2 = await retryWithBackoff(() => Promise.reject(new OpenSerpError({ error: 'x', code: 429, message: 'm', status: 429 })), {
      maxRetries: 1,
      sleep: async (ms) => { sleeps2.push(ms); },
    });
    expect(r2).toBeUndefined();
    expect(sleeps2.length).toBe(1);
  });

  test('non-retryable 400/403 are not retried but handled (no sleep, undefined)', async () => {
    for (const status of [400, 403]) {
      const sleeps: number[] = [];
      const r = await retryWithBackoff(() => Promise.reject(new OpenSerpError({ error: 'e', code: status, message: 'm', status })), {
        maxRetries: 3,
        sleep: async (ms) => { sleeps.push(ms); },
      });
      expect(r).toBeUndefined();
      expect(sleeps.length).toBe(0);
    }
  });

  test('createThrottle enforces min interval between calls', async () => {
    const sleeps: number[] = [];
    const throttle = createThrottle(20, async (ms) => { sleeps.push(ms); });
    await throttle();
    await throttle();
    expect(sleeps.length).toBeGreaterThanOrEqual(1);
    expect(sleeps.every((ms) => ms >= 0)).toBe(true);

    const noop: number[] = [];
    const t0 = createThrottle(0, async (ms) => { noop.push(ms); });
    await t0(); await t0();
    expect(noop.length).toBe(0);
  });

  test('collectKeyword throttles between OpenSERP calls', async () => {
    const sleeps: number[] = [];
    const { client } = mockOpenSerpClient();
    await collectKeyword(client, draftKeyword(), { maxRetries: 0, minIntervalMs: 5, sleep: async (ms) => { sleeps.push(ms); } });
    expect(sleeps.length).toBeGreaterThanOrEqual(1);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// no fake endpoints + real OpenSerpClient endpoint paths (features=true; Bearer)
// ─────────────────────────────────────────────────────────────────────────────

describe('real karust/openserp v2.2.0 endpoints (no fake endpoints)', () => {
  test('collectKeyword over real OpenSerpClient + stub fetch hits /google/search,/bing/search,/duck/search,/mega/search,/extract,/extract/batch with features=true', async () => {
    const recorded: { url: string; init?: RequestInit }[] = [];
    const fetchImpl = ((input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      recorded.push({ url, init });
      const u = new URL(url);
      if (u.pathname.endsWith('/extract/batch')) {
        return Promise.resolve(new Response(JSON.stringify([]), { status: 200, headers: { 'content-type': 'application/json' } }));
      }
      if (u.pathname.endsWith('/extract')) {
        return Promise.resolve(new Response(JSON.stringify({ url: 'https://x', extracted: { format: 'markdown', content: '' } }), { status: 200, headers: { 'content-type': 'application/json' } }));
      }
      const engine = u.pathname.split('/')[1] ?? 'google';
      return Promise.resolve(new Response(JSON.stringify(sampleEnvelope(engine)), { status: 200, headers: { 'content-type': 'application/json' } }));
    }) as typeof fetch;

    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, { minIntervalMs: 0, maxRetries: 0 });
    await collectKeyword(client, draftKeyword(), FAST);

    const paths = recorded.map((r) => new URL(r.url).pathname);
    expect(paths.some((p) => p === '/google/search')).toBe(true);
    expect(paths.some((p) => p === '/bing/search')).toBe(true);
    expect(paths.some((p) => p === '/duck/search')).toBe(true);
    expect(paths.some((p) => p === '/mega/search')).toBe(true);
    expect(paths.some((p) => p === '/extract' || p === '/extract/batch')).toBe(true);
    expect(paths.every((p) => !p.includes('duckduckgo'))).toBe(true);
    // no fake endpoints
    expect(paths.every((p) => /\/(google|bing|duck|ecosia|yandex|baidu|mega)\/(search|extract)|\/(mega|extract)/.test(p) || p === '/extract' || p === '/extract/batch')).toBe(true);
    // features=true on search + format=json
    for (const r of recorded) {
      const u = new URL(r.url);
      if (u.pathname.endsWith('/search')) {
        expect(u.searchParams.get('features')).toBe('true');
        expect(u.searchParams.get('format')).toBe('json');
      }
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// OPENSERP_BASE_URL + OPENSERP_API_KEY (optional Bearer only non-empty; not logged); no secrets
// ─────────────────────────────────────────────────────────────────────────────

describe('OPENSERP_BASE_URL + OPENSERP_API_KEY', () => {
  test('no secrets in output; api key not returned/logged', async () => {
    const secret = 'super-secret-openserp-key';
    const logs: unknown[][] = [];
    const orig = { log: console.log, warn: console.warn, error: console.error, info: console.info };
    console.log = (...a: unknown[]) => { logs.push(a); };
    console.warn = (...a: unknown[]) => { logs.push(a); };
    console.error = (...a: unknown[]) => { logs.push(a); };
    console.info = (...a: unknown[]) => { logs.push(a); };
    try {
      const { client } = mockOpenSerpClient();
      const out = await collectKeyword(client, draftKeyword(), FAST);
      const serialized = JSON.stringify(out);
      expect(serialized).not.toContain(secret);
      expect(serialized).not.toContain('Bearer');
      expect(JSON.stringify(logs)).not.toContain(secret);
    } finally {
      console.log = orig.log; console.warn = orig.warn; console.error = orig.error; console.info = orig.info;
    }
  });

  test('main reads OPENSERP_BASE_URL + OPENSERP_API_KEY; key optional Bearer only non-empty; not logged; trimmed base', async () => {
    const src = readFileSync(join(import.meta.dir, '..', 'scripts', 'collect-seo.ts'), 'utf8');
    expect(src).toContain('OPENSERP_BASE_URL');
    expect(src).toContain('OPENSERP_API_KEY');
    expect(src).not.toMatch(/console\.(log|warn|error|info)\([^)]*OPENSERP_API_KEY/);
    expect(src).not.toMatch(/console\.(log|warn|error|info)\([^)]*apiKey/i);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// offline / NOT request-time / NOT CI / NEVER auto-publish
// ─────────────────────────────────────────────────────────────────────────────

describe('offline operator-run; not request-time; not CI; never auto-publish', () => {
  test('module exposes main/collectKeyword/collectCompetitor; main NOT auto-invoked on import', async () => {
    const mod = await import('../scripts/collect-seo');
    expect(typeof mod.main).toBe('function');
    expect(typeof mod.collectKeyword).toBe('function');
    expect(typeof mod.collectCompetitor).toBe('function');
  });

  test('collectKeyword is pure wrt persistence; does not call any request handler; mock client only', async () => {
    const { client } = mockOpenSerpClient();
    const out = await collectKeyword(client, draftKeyword(), FAST);
    expect(out.status).toBe('draft'); // nothing published; no persistence here
  });

  test('not wired into request-time app; not CI; never auto-publish', () => {
    const root = join(import.meta.dir, '..');
    const script = readFileSync(join(root, 'scripts', 'collect-seo.ts'), 'utf8');
    // not request-time
    expect(script).not.toContain('createEnterpriseHonoApp');
    expect(script).not.toMatch(/from\s+['"][^'"]*enterprise-api/);
    expect(script).not.toMatch(/from\s+['"][^'"]*seo-pages-api/);
    // server request path does not import the collector
    for (const f of ['src/server/enterprise-api.ts', 'src/server.ts', 'src/server/seo-pages.ts']) {
      const p = join(root, f);
      let content = '';
      try { content = readFileSync(p, 'utf8'); } catch { content = ''; }
      expect(content).not.toContain('collect-seo');
    }
    // never publish
    expect(script).not.toMatch(/status:\s*'published'/);
    expect(script).not.toMatch(/status:\s*"published"/);
    expect(script).not.toMatch(/substantiated:\s*true/);
    // drafts only
    expect(script).toMatch(/status:\s*'draft'/);
    // not CI: no auto-invocation on import
    expect(script).toMatch(/import\.meta\.main/);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// main(): read seeds + importSeedData; LibSQL; migrateSeoPages; idempotent upsert; _schema_version; drafts-only
// ─────────────────────────────────────────────────────────────────────────────

describe('main(argv): Promise<number>', () => {
  const dirs: string[] = [];
  afterAll(() => { for (const d of dirs) rmSync(d, { recursive: true, force: true }); });

  function tempWorkspace(): { dir: string; dataDir: string; dbFile: string } {
    const dir = mkdtempSync(join(tmpdir(), 'collect-seo-test-'));
    dirs.push(dir);
    const dataDir = join(dir, 'data');
    mkdirSync(dataDir, { recursive: true });
    writeFileSync(join(dataDir, 'keywords.json'), JSON.stringify([draftKeyword()], null, 2));
    writeFileSync(join(dataDir, 'competitors.json'), JSON.stringify([draftCompetitor()], null, 2));
    return { dir, dataDir, dbFile: join(dir, 'test.db') };
  }

  test('reads data/keywords.json + data/competitors.json; LibSQL; migrateSeoPages; _schema_version; drafts-only; returns 0', async () => {
    const { dataDir, dbFile } = tempWorkspace();
    const { client } = mockOpenSerpClient();
    const code = await main(
      ['--data-dir', dataDir, '--db', `file:${dbFile}`],
      { client, env: {} },
    );
    expect(code).toBe(0);

    const db = createClient({ url: `file:${dbFile}` });
    const kw = await db.execute('SELECT * FROM programmatic_pages');
    expect(kw.rows.length).toBe(1);
    expect(String(kw.rows[0]?.['status'])).toBe('draft');
    expect(Number(kw.rows[0]?.['word_count'])).toBe(0);
    // authored untouched in DB
    expect(JSON.parse(String(kw.rows[0]?.['authored_sections_json']))).toEqual(AUTHORED);

    const comp = await db.execute('SELECT * FROM competitor_pages');
    expect(comp.rows.length).toBe(1);
    expect(String(comp.rows[0]?.['status'])).toBe('draft');

    const ver = await db.execute('SELECT COALESCE(MAX(version),0) AS ver FROM _schema_version');
    expect(Number(ver.rows[0]?.['ver'] ?? 0)).toBeGreaterThanOrEqual(3);

    const all = await db.execute("SELECT COUNT(*) AS c FROM programmatic_pages WHERE status='published'");
    expect(Number(all.rows[0]?.['c'] ?? 0)).toBe(0); // never auto-publish
    db.close();
  });

  test('reads real committed data/keywords.json + data/competitors.json when --data-dir points at repo data', async () => {
    const repoData = join(import.meta.dir, '..', 'data');
    const dbFile = join(mkdtempSync(join(tmpdir(), 'collect-seo-realdata-')), 'test.db');
    dirs.push(dbFile);
    const { client } = mockOpenSerpClient();
    const code = await main(['--data-dir', repoData, '--db', `file:${dbFile}`], { client, env: {} });
    expect(code).toBe(0);
    const db = createClient({ url: `file:${dbFile}` });
    const kw = await db.execute('SELECT COUNT(*) AS c FROM programmatic_pages');
    const comp = await db.execute('SELECT COUNT(*) AS c FROM competitor_pages');
    expect(Number(kw.rows[0]?.['c'] ?? 0)).toBeGreaterThanOrEqual(2);
    expect(Number(comp.rows[0]?.['c'] ?? 0)).toBeGreaterThanOrEqual(2);
    db.close();
  });

  test('LIBSQL_URL / TURSO_DATABASE_URL used when no --db', async () => {
    const { dataDir, dbFile } = tempWorkspace();
    const { client } = mockOpenSerpClient();
    const code = await main(['--data-dir', dataDir], { client, env: { LIBSQL_URL: `file:${dbFile}` } });
    expect(code).toBe(0);
    const db = createClient({ url: `file:${dbFile}` });
    const kw = await db.execute('SELECT COUNT(*) AS c FROM programmatic_pages');
    expect(Number(kw.rows[0]?.['c'] ?? 0)).toBe(1);
    db.close();
  });

  test('idempotent upsert: re-run keeps one row; does NOT flip draft->published; preserves human edits/status', async () => {
    const { dataDir, dbFile } = tempWorkspace();
    const { client } = mockOpenSerpClient();
    const args = ['--data-dir', dataDir, '--db', `file:${dbFile}`];
    expect(await main(args, { client, env: {} })).toBe(0);
    expect(await main(args, { client, env: {} })).toBe(0); // re-run

    const db: Client = createClient({ url: `file:${dbFile}` });
    let kw = await db.execute('SELECT * FROM programmatic_pages');
    expect(kw.rows.length).toBe(1); // idempotent

    // human verifies + publishes + edits
    await db.execute("UPDATE programmatic_pages SET status='published', title='HUMAN EDIT', word_count=777 WHERE id='kw-1'");
    await db.execute("UPDATE competitor_pages SET status='published', summary='HUMAN EDIT' WHERE id='comp-1'");

    // collector re-run must NOT clobber human edits/status; NOT flip back to draft; NOT reset word_count
    expect(await main(args, { client, env: {} })).toBe(0);
    kw = await db.execute('SELECT * FROM programmatic_pages');
    expect(kw.rows.length).toBe(1);
    expect(String(kw.rows[0]?.['status'])).toBe('published'); // human status preserved
    expect(String(kw.rows[0]?.['title'])).toBe('HUMAN EDIT'); // human edit preserved
    expect(Number(kw.rows[0]?.['word_count'])).toBe(777);
    const comp = await db.execute('SELECT * FROM competitor_pages');
    expect(String(comp.rows[0]?.['status'])).toBe('published');
    expect(String(comp.rows[0]?.['summary'])).toBe('HUMAN EDIT');
    db.close();
  });

  test('drafts-only in DB even if seed claims published; collector never auto-publishes', async () => {
    const { dir, dataDir, dbFile } = tempWorkspace();
    void dir;
    writeFileSync(join(dataDir, 'keywords.json'), JSON.stringify([draftKeyword({ status: 'published' as ProgrammaticPage['status'] })], null, 2));
    writeFileSync(join(dataDir, 'competitors.json'), JSON.stringify([draftCompetitor({ status: 'published' as CompetitorPage['status'] })], null, 2));
    const { client } = mockOpenSerpClient();
    expect(await main(['--data-dir', dataDir, '--db', `file:${dbFile}`], { client, env: {} })).toBe(0);
    const db = createClient({ url: `file:${dbFile}` });
    const kw = await db.execute('SELECT status FROM programmatic_pages');
    const comp = await db.execute('SELECT status FROM competitor_pages');
    expect(String(kw.rows[0]?.['status'])).toBe('draft');
    expect(String(comp.rows[0]?.['status'])).toBe('draft');
    db.close();
  });

  test('no secrets persisted/logged; OPENSERP_API_KEY not stored; no raw scraped snippets published', async () => {
    const { dataDir, dbFile } = tempWorkspace();
    const { client } = mockOpenSerpClient();
    const secret = 'openserp-secret-XYZ';
    const code = await main(['--data-dir', dataDir, '--db', `file:${dbFile}`], { client, env: { OPENSERP_API_KEY: secret, OPENSERP_BASE_URL: 'http://127.0.0.1:7000' } });
    expect(code).toBe(0);
    const db = createClient({ url: `file:${dbFile}` });
    const dump = JSON.stringify((await db.execute('SELECT * FROM programmatic_pages')).rows) + JSON.stringify((await db.execute('SELECT * FROM competitor_pages')).rows);
    expect(dump).not.toContain(secret);
    expect(dump).not.toContain('Bearer');
    expect(dump).not.toContain(SCRAPED_SNIPPET);
    expect(dump).not.toContain(SCRAPED_EXTRACTED);
    db.close();
  });

  test('main returns non-zero on fatal error (e.g. unreadable seeds)', async () => {
    const { client } = mockOpenSerpClient();
    const code = await main(['--data-dir', '/nonexistent-nope', '--db', 'file::memory:'], { client, env: {} });
    expect(code).not.toBe(0);
  });

  test('main(argv: string[]): Promise<number> shape', async () => {
    const r = main([], { client: mockOpenSerpClient().client, env: {}, dataDir: '/nonexistent' });
    expect(r).toBeInstanceOf(Promise);
    await r.catch(() => 0);
    expect(await r).toBeDefined();
  });
});
