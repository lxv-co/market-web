import { describe, expect, test } from 'bun:test';
import {
  authHeaders,
  normalizeBaseUrl,
  OpenSerpClient,
  OpenSerpError,
} from '../src/server/openserp';
import type {
  OpenSerpEnvelope,
  OpenSerpEngine,
  OpenSerpExtracted,
  OpenSerpExtractResult,
  OpenSerpResult,
  OpenSerpSerpFeature,
} from '../src/server/openserp';

// ─────────────────────────────────────────────────────────────────────────────
// Schema-accurate karust/openserp v2.2.0 fixtures (real endpoints, no fakes)
// ─────────────────────────────────────────────────────────────────────────────

const SAMPLE_RESULT: OpenSerpResult = {
  id: 's_a1b2c3d4e5f6a1b2',
  rank: 1,
  type: 'organic',
  title: 'The Go Programming Language',
  url: 'https://go.dev/',
  display_url: 'go.dev',
  snippet: 'Go is an open source programming language...',
  domain: 'go.dev',
  favicon: 'https://go.dev/favicon.ico',
  position: { absolute: 1 },
  engine: 'google',
};

const AI_SUMMARY_FEATURE: OpenSerpSerpFeature = {
  id: 'f_ai1',
  engine: 'google',
  type: 'ai_summary',
  text: 'Go is a compiled, statically typed language.',
  links: [{ title: 'Go', url: 'https://go.dev/' }],
  source_result_ids: ['s_a1b2c3d4e5f6a1b2'],
  position: { absolute: 1 },
  confidence: 0.95,
  extracted_at: '2026-11-30T12:00:00Z',
};

const ANSWER_BOX_FEATURE: OpenSerpSerpFeature = {
  id: 'f_answer1',
  engine: 'google',
  type: 'answer_box',
  text: 'Go 1.22 is the current major version.',
  links: [{ title: 'Go releases', url: 'https://go.dev/dl/' }],
  source_result_ids: ['s_a1b2c3d4e5f6a1b2'],
  position: { absolute: 1 },
  confidence: 0.9,
  extracted_at: '2026-11-30T12:00:00Z',
};

function sampleEnvelope(overrides: Partial<OpenSerpEnvelope> = {}): OpenSerpEnvelope {
  return {
    query: { text: 'golang', engines_requested: ['google'], lang: 'en', region: 'US' },
    meta: {
      request_id: '01HXYZ',
      requested_at: '2026-11-30T12:00:00Z',
      took_ms: 842,
      engines_failed: [],
      engine_errors: [],
      version: '2.2.0',
      partial: false,
      total_results: 1000,
    },
    results: [SAMPLE_RESULT],
    serp_features: [AI_SUMMARY_FEATURE, ANSWER_BOX_FEATURE],
    pagination: { page: 1, has_more: true, next_start: 25 },
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Mock fetchImpl
// ─────────────────────────────────────────────────────────────────────────────

type FetchInput = string | URL | Request;

interface RecordedRequest {
  url: string;
  init?: RequestInit;
}

function jsonResponse(
  body: unknown,
  init: { status?: number; headers?: Record<string, string> } = {},
): Response {
  return new Response(JSON.stringify(body), {
    status: init.status ?? 200,
    headers: { 'content-type': 'application/json', ...(init.headers ?? {}) },
  });
}

function mockFetch(
  handler: (url: string, init?: RequestInit) => Response | Promise<Response>,
  recorded: RecordedRequest[] = [],
): { fetchImpl: typeof fetch; recorded: RecordedRequest[] } {
  const fetchImpl = ((input: FetchInput, init?: RequestInit) => {
    const url = String(input);
    recorded.push({ url, init });
    return Promise.resolve(handler(url, init));
  }) as typeof fetch;
  return { fetchImpl, recorded };
}

function authHeaderOf(init?: RequestInit): string | null {
  return new Headers(init?.headers).get('authorization');
}

// ─────────────────────────────────────────────────────────────────────────────
// normalizeBaseUrl
// ─────────────────────────────────────────────────────────────────────────────

describe('normalizeBaseUrl', () => {
  test('defaults to local OSS http://127.0.0.1:7000 when raw is undefined/empty', () => {
    expect(normalizeBaseUrl(undefined)).toBe('http://127.0.0.1:7000');
    expect(normalizeBaseUrl('')).toBe('http://127.0.0.1:7000');
    expect(normalizeBaseUrl('   ')).toBe('http://127.0.0.1:7000');
  });

  test('strips trailing slashes', () => {
    expect(normalizeBaseUrl('http://127.0.0.1:7000/')).toBe('http://127.0.0.1:7000');
    expect(normalizeBaseUrl('http://127.0.0.1:7000///')).toBe('http://127.0.0.1:7000');
    expect(normalizeBaseUrl('https://api.openserp.org/v1/')).toBe('https://api.openserp.org/v1');
  });

  test('keeps path-prefix root; local has no /v1, Cloud /v1 is preserved', () => {
    expect(normalizeBaseUrl('http://127.0.0.1:7000')).toBe('http://127.0.0.1:7000');
    expect(normalizeBaseUrl('https://api.openserp.org/v1')).toBe('https://api.openserp.org/v1');
    expect(normalizeBaseUrl('https://proxy.example.com/openserp/v1')).toBe(
      'https://proxy.example.com/openserp/v1',
    );
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// authHeaders
// ─────────────────────────────────────────────────────────────────────────────

describe('authHeaders', () => {
  test('returns {} when apiKey is undefined or empty', () => {
    expect(authHeaders(undefined)).toEqual({});
    expect(authHeaders('')).toEqual({});
    expect(authHeaders('   ')).toEqual({});
  });

  test('sends Authorization Bearer only when apiKey is non-empty', () => {
    expect(authHeaders('secret-key')).toEqual({ Authorization: 'Bearer secret-key' });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// OpenSerpEngine typing
// ─────────────────────────────────────────────────────────────────────────────

describe('OpenSerpEngine', () => {
  test('includes the six real engines; duck=DuckDuckGo', () => {
    const engines: OpenSerpEngine[] = ['google', 'yandex', 'baidu', 'bing', 'duck', 'ecosia'];
    expect(engines).toContain('duck');
    expect(engines).not.toContain('duckduckgo' as OpenSerpEngine);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// search — real GET /{engine}/search endpoints
// ─────────────────────────────────────────────────────────────────────────────

describe('OpenSerpClient.search', () => {
  test('GET /google/search with format=json + features=true', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });

    const env = await client.search('google', { text: 'golang' });

    expect(recorded.length).toBe(1);
    const req = recorded[0]!;
    expect(req.init?.method ?? 'GET').toBe('GET');
    expect(req.url).toContain('http://127.0.0.1:7000/google/search');
    expect(req.url).not.toContain('/duckduckgo');
    const url = new URL(req.url);
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('features')).toBe('true');
    expect(url.searchParams.get('text')).toBe('golang');
    expect(env.results[0]!.snippet).toBe('Go is an open source programming language...');
  });

  test('GET /bing/search on bing engine', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    await client.search('bing', { text: 'golang' });
    expect(recorded[0]!.url).toContain('/bing/search');
  });

  test('GET /duck/search for DuckDuckGo (duck), never /duckduckgo', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    await client.search('duck', { text: 'golang' });
    expect(recorded[0]!.url).toContain('/duck/search');
    expect(recorded.every((r) => !r.url.includes('/duckduckgo'))).toBe(true);
  });

  test('passes text, lang, region, limit, start, extract, extract_mode, site, date', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    await client.search('google', {
      text: 'golang',
      lang: 'en',
      region: 'US',
      limit: 50,
      start: 10,
      extract: 3,
      extract_mode: 'rendered',
      site: 'go.dev',
      date: '2026-01-01',
    });
    const url = new URL(recorded[0]!.url);
    expect(url.searchParams.get('text')).toBe('golang');
    expect(url.searchParams.get('lang')).toBe('en');
    expect(url.searchParams.get('region')).toBe('US');
    expect(url.searchParams.get('limit')).toBe('50');
    expect(url.searchParams.get('start')).toBe('10');
    expect(url.searchParams.get('extract')).toBe('3');
    expect(url.searchParams.get('extract_mode')).toBe('rendered');
    expect(url.searchParams.get('site')).toBe('go.dev');
    expect(url.searchParams.get('date')).toBe('2026-01-01');
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('features')).toBe('true');
  });

  test('parses schema-accurate v2.2.0 envelope + result + serp_features', async () => {
    const { fetchImpl } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    const env = await client.search('google', { text: 'golang' });

    // envelope
    expect(env.query.text).toBe('golang');
    expect(env.meta.request_id).toBe('01HXYZ');
    expect(env.meta.requested_at).toBe('2026-11-30T12:00:00Z');
    expect(env.meta.took_ms).toBe(842);
    expect(env.meta.engines_failed).toEqual([]);
    expect(env.meta.engine_errors).toEqual([]);
    expect(env.meta.version).toBe('2.2.0');
    expect(env.meta.partial).toBe(false);
    expect(env.meta.total_results).toBe(1000);
    expect(env.pagination).toEqual({ page: 1, has_more: true, next_start: 25 });

    // result requires id, rank, type, title, url, display_url, snippet, domain, favicon, position, engine
    const r = env.results[0]!;
    expect(r.id).toBe('s_a1b2c3d4e5f6a1b2');
    expect(r.rank).toBe(1);
    expect(r.type).toBe('organic'); // type string, NOT `ad` bool
    expect(typeof r.type).toBe('string');
    expect(r.title).toBe('The Go Programming Language');
    expect(r.url).toBe('https://go.dev/');
    expect(r.display_url).toBe('go.dev');
    expect(r.snippet).toBe('Go is an open source programming language...'); // snippet, NOT description
    expect(r.domain).toBe('go.dev');
    expect(r.favicon).toBe('https://go.dev/favicon.ico');
    expect(r.position.absolute).toBe(1);
    expect(r.engine).toBe('google');

    // serp_features incl ai_summary + answer_box
    const types = env.serp_features.map((f) => f.type);
    expect(types).toContain('ai_summary');
    expect(types).toContain('answer_box');
    const ai = env.serp_features.find((f) => f.type === 'ai_summary')!;
    expect(ai.id).toBe('f_ai1');
    expect(ai.engine).toBe('google');
    expect(ai.text).toBe('Go is a compiled, statically typed language.');
    expect(ai.links).toEqual([{ title: 'Go', url: 'https://go.dev/' }]);
    expect(ai.source_result_ids).toEqual(['s_a1b2c3d4e5f6a1b2']);
    expect(ai.position!.absolute).toBe(1);
    expect(ai.confidence).toBe(0.95);
    expect(ai.extracted_at).toBe('2026-11-30T12:00:00Z');
  });

  test('surfaces partial + engines_failed + engine_errors meta', async () => {
    const partial = sampleEnvelope({
      meta: {
        request_id: 'x',
        requested_at: '2026-11-30T12:00:00Z',
        took_ms: 10,
        engines_failed: ['bing'],
        engine_errors: [{ engine: 'bing', error: 'blocked', message: 'blocked: 403' }],
        version: '2.2.0',
        partial: true,
      },
    });
    const { fetchImpl } = mockFetch(() => jsonResponse(partial));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
      maxRetries: 0,
    });
    const env = await client.search('google', { text: 'golang' });
    expect(env.meta.partial).toBe(true);
    expect(env.meta.engines_failed).toEqual(['bing']);
    expect(env.meta.engine_errors[0]!.engine).toBe('bing');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// megaSearch — GET /mega/search
// ─────────────────────────────────────────────────────────────────────────────

describe('OpenSerpClient.megaSearch', () => {
  test('GET /mega/search with format=json + features=true + engines', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    await client.megaSearch({
      text: 'golang',
      engines: ['google', 'bing', 'duck', 'duckduckgo', 'ddg'],
      mode: 'balanced',
    });
    expect(recorded[0]!.url).toContain('/mega/search');
    const url = new URL(recorded[0]!.url);
    expect(url.searchParams.get('format')).toBe('json');
    expect(url.searchParams.get('features')).toBe('true');
    expect(url.searchParams.get('text')).toBe('golang');
    // mega engines allow duckduckgo/ddg; duck dedicated engine too
    const engines = url.searchParams.get('engines') ?? '';
    expect(engines).toContain('google');
    expect(engines).toContain('bing');
    expect(engines).toContain('duck');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// extraction — /extract + /extract/batch + extracted + page_content
// ─────────────────────────────────────────────────────────────────────────────

const EXTRACTED_MARKDOWN: OpenSerpExtracted = { format: 'markdown', content: '# Hello\nworld' };

describe('OpenSerpClient.extract', () => {
  test('POST /extract returns OpenSerpExtractResult (extracted markdown / page_content)', async () => {
    const extractResult: OpenSerpExtractResult = {
      url: 'https://go.dev/',
      title: 'Go',
      extracted: EXTRACTED_MARKDOWN,
      page_content: '# Hello\nworld',
    };
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(extractResult));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    const res = await client.extract('https://go.dev/', { mode: 'rendered' });
    expect(recorded[0]!.url).toContain('/extract');
    expect(recorded[0]!.url).not.toContain('/duckduckgo');
    const body = JSON.parse(String(recorded[0]!.init?.body ?? '{}')) as Record<string, unknown>;
    expect(body['url']).toBe('https://go.dev/');
    expect(res.extracted?.format).toBe('markdown');
    expect(res.extracted?.content).toBe('# Hello\nworld');
    expect(res.page_content).toBe('# Hello\nworld');
  });

  test('search result extracted.{format:markdown,content} embedded when extract=N', async () => {
    const withExtracted = sampleEnvelope({
      results: [{ ...SAMPLE_RESULT, extracted: EXTRACTED_MARKDOWN }],
    });
    const { fetchImpl } = mockFetch(() => jsonResponse(withExtracted));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    const env = await client.search('google', { text: 'golang', extract: 1, extract_mode: 'auto' });
    const extracted = env.results[0]!.extracted!;
    expect(extracted.format).toBe('markdown');
    expect(extracted.content).toBe('# Hello\nworld');
  });
});

describe('OpenSerpClient.extractBatch', () => {
  test('POST /extract/batch with urls returns OpenSerpExtractResult[]', async () => {
    const items: OpenSerpExtractResult[] = [
      { url: 'https://go.dev/', extracted: EXTRACTED_MARKDOWN, page_content: '# Hello\nworld' },
      { url: 'https://example.com/', page_content: '', metadata: { error: 'extraction_failed' } },
    ];
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(items));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    const res = await client.extractBatch(['https://go.dev/', 'https://example.com/']);
    expect(recorded[0]!.url).toContain('/extract/batch');
    expect(recorded[0]!.init?.method).toBe('POST');
    const body = JSON.parse(String(recorded[0]!.init?.body ?? '{}')) as Record<string, unknown>;
    expect(body['urls']).toEqual(['https://go.dev/', 'https://example.com/']);
    expect(Array.isArray(res)).toBe(true);
    expect(res.length).toBe(2);
    expect(res[0]!.page_content).toBe('# Hello\nworld');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// base URL handling — trailing slash + path-prefix root + Cloud /v1
// ─────────────────────────────────────────────────────────────────────────────

describe('base URL handling', () => {
  test('appends endpoints after trimmed trailing slash', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000/', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    await client.search('google', { text: 'x' });
    expect(recorded[0]!.url).toContain('http://127.0.0.1:7000/google/search');
    expect(recorded[0]!.url).not.toContain('//google');
  });

  test('OpenSERP Cloud https://api.openserp.org/v1 -> /v1/...', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('https://api.openserp.org/v1', 'k', fetchImpl, {
      minIntervalMs: 0,
    });
    await client.search('google', { text: 'x' });
    await client.megaSearch({ text: 'x' });
    await client.extract('https://go.dev/');
    await client.extractBatch(['https://go.dev/']);
    expect(recorded[0]!.url).toContain('https://api.openserp.org/v1/google/search');
    expect(recorded[1]!.url).toContain('https://api.openserp.org/v1/mega/search');
    expect(recorded[2]!.url).toContain('https://api.openserp.org/v1/extract');
    expect(recorded[3]!.url).toContain('https://api.openserp.org/v1/extract/batch');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Authorization — only sent when key non-empty; never logged/returned
// ─────────────────────────────────────────────────────────────────────────────

describe('Authorization', () => {
  test('Authorization Bearer only sent when apiKey non-empty', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));

    const noKey = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    await noKey.search('google', { text: 'x' });
    expect(authHeaderOf(recorded[0]!.init)).toBeNull();

    const emptyKey = new OpenSerpClient('http://127.0.0.1:7000', '', fetchImpl, { minIntervalMs: 0 });
    await emptyKey.search('google', { text: 'x' });
    expect(authHeaderOf(recorded[1]!.init)).toBeNull();

    const withKey = new OpenSerpClient('http://127.0.0.1:7000', 'topsecret', fetchImpl, {
      minIntervalMs: 0,
    });
    await withKey.search('google', { text: 'x' });
    expect(authHeaderOf(recorded[2]!.init)).toBe('Bearer topsecret');
  });

  test('api key is never returned in envelope or thrown error', async () => {
    const secret = 'super-secret-key';
    const errBody = { error: 'rate_limited', code: 429, message: 'slow down', reason: 'RATE_LIMIT' };
    const { fetchImpl } = mockFetch(() => jsonResponse(errBody, { status: 429 }));
    const client = new OpenSerpClient('http://127.0.0.1:7000', secret, fetchImpl, {
      minIntervalMs: 0,
      maxRetries: 0,
    });
    let caught: unknown;
    try {
      await client.search('google', { text: 'x' });
    } catch (e) {
      caught = e;
    }
    const serialized = JSON.stringify(caught ?? {});
    expect(serialized).not.toContain(secret);
    expect(serialized).not.toContain('Bearer');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// errors {error,code,message,reason} + statuses
// ─────────────────────────────────────────────────────────────────────────────

describe('OpenSerpError', () => {
  test('throws OpenSerpError with {error,code,message,reason} on 400/403/429/502/503/504/500', async () => {
    for (const status of [400, 403, 429, 502, 503, 504, 500]) {
      const body = { error: 'error', code: status, message: 'msg', reason: 'REASON' };
      const { fetchImpl } = mockFetch(() => jsonResponse(body, { status }));
      const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
        minIntervalMs: 0,
        maxRetries: 0, // don't retry transient here; we assert error mapping
      });
      let caught: OpenSerpError | undefined;
      try {
        await client.search('google', { text: 'x' });
      } catch (e) {
        caught = e as OpenSerpError;
      }
      expect(caught).toBeInstanceOf(OpenSerpError);
      expect(caught!.message).toBe('msg');
      expect(caught!.code).toBe(status);
      expect(caught!.reason).toBe('REASON');
      expect(typeof caught!.error).toBe('string');
    }
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// throttle + retry/backoff on 429/502/503/504 + meta.engines_failed
// ─────────────────────────────────────────────────────────────────────────────

describe('throttle + retry/backoff', () => {
  test('retry 429 -> success', async () => {
    let calls = 0;
    const { fetchImpl } = mockFetch(() => {
      calls += 1;
      if (calls === 1) {
        return jsonResponse(
          { error: 'rate_limited', code: 429, message: 'slow', reason: 'RATE_LIMIT' },
          { status: 429, headers: { 'retry-after': '0' } },
        );
      }
      return jsonResponse(sampleEnvelope());
    });
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
      maxRetries: 3,
    });
    const env = await client.search('google', { text: 'x' });
    expect(calls).toBeGreaterThanOrEqual(2);
    expect(env.results.length).toBe(1);
  });

  test('retries transient 502/503/504', async () => {
    for (const status of [502, 503, 504]) {
      let calls = 0;
      const { fetchImpl } = mockFetch(() => {
        calls += 1;
        if (calls === 1) return jsonResponse({ error: 'x', code: status }, { status });
        return jsonResponse(sampleEnvelope());
      });
      const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
        minIntervalMs: 0,
        maxRetries: 2,
      });
      await client.search('google', { text: 'x' });
      expect(calls).toBe(2);
    }
  });

  test('retry on meta.engines_failed', async () => {
    let calls = 0;
    const { fetchImpl, recorded } = mockFetch(() => {
      calls += 1;
      if (calls === 1) {
        return jsonResponse(
          sampleEnvelope({ meta: { ...sampleEnvelope().meta, engines_failed: ['google'], partial: true } }),
        );
      }
      return jsonResponse(sampleEnvelope());
    });
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
      maxRetries: 3,
    });
    const env = await client.search('google', { text: 'x' });
    expect(calls).toBeGreaterThanOrEqual(2);
    expect(env.meta.engines_failed).toEqual([]);
    expect(recorded.length).toBeGreaterThanOrEqual(2);
  });

  test('per-engine fallback: requested engine failed -> next engine', async () => {
    const { fetchImpl, recorded } = mockFetch((url) => {
      if (url.includes('/google/search')) {
        return jsonResponse(
          sampleEnvelope({ meta: { ...sampleEnvelope().meta, engines_failed: ['google'], partial: true } }),
        );
      }
      return jsonResponse(sampleEnvelope({ meta: { ...sampleEnvelope().meta, engines_failed: [] } }));
    });
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
      maxRetries: 0,
    });
    const env = await client.search('google', { text: 'x' });
    expect(recorded.some((r) => r.url.includes('/google/search'))).toBe(true);
    expect(recorded.some((r) => r.url.includes('/bing/search'))).toBe(true);
    expect(env.meta.engines_failed).not.toContain('google');
  });

  test('throttle enforces minIntervalMs between requests', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 25,
      maxRetries: 0,
    });
    const start = Date.now();
    await client.search('google', { text: 'x' });
    await client.search('google', { text: 'y' });
    expect(recorded.length).toBe(2);
    expect(Date.now() - start).toBeGreaterThanOrEqual(20);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// constructor + injectable fetchImpl
// ─────────────────────────────────────────────────────────────────────────────

describe('OpenSerpClient constructor', () => {
  test('accepts baseUrl, optional apiKey, injectable fetchImpl, opts', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000', undefined, fetchImpl, {
      minIntervalMs: 0,
      maxRetries: 1,
    });
    await client.search('google', { text: 'x' });
    expect(recorded.length).toBe(1);
  });

  test('normalizes baseUrl (trailing slash) in constructor', async () => {
    const { fetchImpl, recorded } = mockFetch(() => jsonResponse(sampleEnvelope()));
    const client = new OpenSerpClient('http://127.0.0.1:7000///', undefined, fetchImpl, {
      minIntervalMs: 0,
    });
    await client.search('google', { text: 'x' });
    expect(recorded[0]!.url.startsWith('http://127.0.0.1:7000/google/search')).toBe(true);
  });
});
