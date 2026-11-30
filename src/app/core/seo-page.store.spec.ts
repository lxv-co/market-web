import { provideHttpClient, withFetch } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { RESPONSE_INIT, REQUEST } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { convertToParamMap, type ActivatedRouteSnapshot, type RouterStateSnapshot } from '@angular/router';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEnterpriseHonoApp } from '../../server/enterprise-api';
import { migrateSeoPages } from '../../server/seo-pages-migration';
import { MIN_WORDS, type CompetitorAlternatives, type CompetitorPage, type ProgrammaticPage } from '../../server/seo-pages';
import { SeoPageStore } from './seo-page.store';
import { alternativesResolver, guideResolver, vsResolver } from './seo-page.resolver';

// ─────────────────────────────────────────────────────────────────────────────
// fixtures (published + gated; mirror server `/api/seo/*` shape completely)
// ─────────────────────────────────────────────────────────────────────────────

const NOW = '2026-11-30T00:00:00.000Z';
const CATEGORY = 'clean-infrastructure';

function makeWords(n: number, prefix = 'w'): string {
  return Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(' ');
}

function publishedProgrammatic(overrides: Partial<ProgrammaticPage> = {}): ProgrammaticPage {
  return {
    id: 'kw-1',
    slug: 'angular-ssr-marketing',
    title: 'Angular SSR marketing site',
    category: CATEGORY,
    keyword: 'angular ssr marketing',
    authoredSections: [{ heading: '', body: makeWords(MIN_WORDS) }],
    sources: [
      { claim: 'Publicly documented reference', sourceUrl: 'https://example.org/reference', substantiated: true },
    ],
    status: 'published',
    wordCount: MIN_WORDS,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function publishedCompetitor(overrides: Partial<CompetitorPage> = {}): CompetitorPage {
  return {
    id: 'comp-1',
    slug: 'competitor-a',
    competitorName: 'Competitor A',
    domain: 'competitor-a.example.com',
    category: CATEGORY,
    summary: '',
    authoredSections: [{ heading: '', body: makeWords(MIN_WORDS) }],
    facts: [
      {
        claim: 'Competitor documents pricing publicly',
        sourceUrl: 'https://competitor-a.example.com/pricing',
        substantiated: true,
        kind: 'competitor',
      },
      {
        claim: 'We publish verifiable product facts',
        sourceUrl: 'https://lxv.example/pricing',
        substantiated: true,
        kind: 'own',
      },
    ],
    status: 'published',
    wordCount: MIN_WORDS,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function publishedAlternatives(overrides: Partial<CompetitorAlternatives> = {}): CompetitorAlternatives {
  return {
    category: CATEGORY,
    anchor: 'competitor-a',
    members: [publishedCompetitor(), publishedCompetitor({ id: 'comp-2', slug: 'competitor-b' })],
    ...overrides,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// helpers
// ─────────────────────────────────────────────────────────────────────────────

function routeSnapshot(params: Record<string, string>): ActivatedRouteSnapshot {
  return { paramMap: convertToParamMap(params) } as ActivatedRouteSnapshot;
}

const EMPTY_STATE = {} as RouterStateSnapshot;

// ─────────────────────────────────────────────────────────────────────────────
// store: null vs published
// ─────────────────────────────────────────────────────────────────────────────

describe('SeoPageStore', () => {
  let store: SeoPageStore;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), { provide: REQUEST, useValue: null }],
    });
    store = TestBed.inject(SeoPageStore);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.unstubAllGlobals();
  });

  describe('guide(slug)', () => {
    it('returns the published ProgrammaticPage from /api/seo/guides/:slug', async () => {
      const page = publishedProgrammatic();
      const promise = store.guide('angular-ssr-marketing');
      const req = httpMock.expectOne('/api/seo/guides/angular-ssr-marketing');
      expect(req.request.method).toBe('GET');
      req.flush(page);
      await expect(promise).resolves.toEqual(page);
    });

    it('returns null when the guide is missing (404)', async () => {
      const promise = store.guide('does-not-exist');
      httpMock.expectOne('/api/seo/guides/does-not-exist').flush({ error: 'SEO page not found.' }, { status: 404, statusText: 'Not Found' });
      await expect(promise).resolves.toBeNull();
    });

    it('returns null when the guide is unpublished/draft', async () => {
      const promise = store.guide('draft-guide');
      httpMock.expectOne('/api/seo/guides/draft-guide').flush(publishedProgrammatic({ slug: 'draft-guide', status: 'draft' }));
      await expect(promise).resolves.toBeNull();
    });

    it('returns null on a server error', async () => {
      const promise = store.guide('boom');
      httpMock.expectOne('/api/seo/guides/boom').flush({ error: 'x' }, { status: 500, statusText: 'Server Error' });
      await expect(promise).resolves.toBeNull();
    });

    it('URL-encodes the slug', async () => {
      const promise = store.guide('a b/c');
      httpMock.expectOne('/api/seo/guides/a%20b%2Fc').flush(null, { status: 404, statusText: 'Not Found' });
      await expect(promise).resolves.toBeNull();
    });
  });

  describe('vs(competitor)', () => {
    it('returns the published CompetitorPage from /api/seo/vs/:competitor', async () => {
      const page = publishedCompetitor();
      const promise = store.vs('competitor-a');
      const req = httpMock.expectOne('/api/seo/vs/competitor-a');
      expect(req.request.method).toBe('GET');
      req.flush(page);
      await expect(promise).resolves.toEqual(page);
    });

    it('returns null when missing', async () => {
      const promise = store.vs('nope');
      httpMock.expectOne('/api/seo/vs/nope').flush({ error: 'SEO page not found.' }, { status: 404, statusText: 'Not Found' });
      await expect(promise).resolves.toBeNull();
    });

    it('returns null when draft/unpublished', async () => {
      const promise = store.vs('competitor-draft');
      httpMock.expectOne('/api/seo/vs/competitor-draft').flush(publishedCompetitor({ slug: 'competitor-draft', status: 'draft' }));
      await expect(promise).resolves.toBeNull();
    });
  });

  describe('alternatives(competitor)', () => {
    it('returns CompetitorAlternatives from /api/seo/alternatives/:competitor', async () => {
      const alts = publishedAlternatives();
      const promise = store.alternatives('competitor-a');
      const req = httpMock.expectOne('/api/seo/alternatives/competitor-a');
      expect(req.request.method).toBe('GET');
      req.flush(alts);
      await expect(promise).resolves.toEqual(alts);
    });

    it('returns null when missing', async () => {
      const promise = store.alternatives('nope');
      httpMock.expectOne('/api/seo/alternatives/nope').flush({ error: 'SEO page not found.' }, { status: 404, statusText: 'Not Found' });
      await expect(promise).resolves.toBeNull();
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// resolvers: 404 vs 200 + RESPONSE_INIT status
// ─────────────────────────────────────────────────────────────────────────────

describe('SEO resolvers', () => {
  let httpMock: HttpTestingController;

  function setup(responseInit: ResponseInit | null): void {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: REQUEST, useValue: null },
        { provide: RESPONSE_INIT, useValue: responseInit },
      ],
    });
    httpMock = TestBed.inject(HttpTestingController);
  }

  afterEach(() => {
    httpMock?.verify();
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  describe('guideResolver', () => {
    it('published → HTTP 200 + page; does not set RESPONSE_INIT.status=404', async () => {
      const responseInit: ResponseInit = { status: 200 };
      setup(responseInit);
      const page = publishedProgrammatic();

      const resultPromise = TestBed.runInInjectionContext(() =>
        guideResolver(routeSnapshot({ slug: 'angular-ssr-marketing' }), EMPTY_STATE),
      );
      httpMock.expectOne('/api/seo/guides/angular-ssr-marketing').flush(page);

      await expect(resultPromise).resolves.toEqual(page);
      expect(responseInit.status).not.toBe(404);
      expect(responseInit.status).toBe(200);
    });

    it('missing → real HTTP 404 (RESPONSE_INIT.status=404) + render 404 (null)', async () => {
      const responseInit: ResponseInit = {};
      setup(responseInit);

      const resultPromise = TestBed.runInInjectionContext(() =>
        guideResolver(routeSnapshot({ slug: 'does-not-exist' }), EMPTY_STATE),
      );
      httpMock.expectOne('/api/seo/guides/does-not-exist').flush({ error: 'SEO page not found.' }, { status: 404, statusText: 'Not Found' });

      await expect(resultPromise).resolves.toBeNull();
      expect(responseInit.status).toBe(404);
    });

    it('draft/unpublished → real HTTP 404 (RESPONSE_INIT.status=404)', async () => {
      const responseInit: ResponseInit = {};
      setup(responseInit);

      const resultPromise = TestBed.runInInjectionContext(() =>
        guideResolver(routeSnapshot({ slug: 'draft-guide' }), EMPTY_STATE),
      );
      httpMock.expectOne('/api/seo/guides/draft-guide').flush({ error: 'SEO page not found.' }, { status: 404, statusText: 'Not Found' });

      await expect(resultPromise).resolves.toBeNull();
      expect(responseInit.status).toBe(404);
    });

    it('works when RESPONSE_INIT is null (optional injection, e.g. browser/SSG)', async () => {
      setup(null);
      const page = publishedProgrammatic();

      const ok = TestBed.runInInjectionContext(() => guideResolver(routeSnapshot({ slug: 'angular-ssr-marketing' }), EMPTY_STATE));
      httpMock.expectOne('/api/seo/guides/angular-ssr-marketing').flush(page);
      await expect(ok).resolves.toEqual(page);

      const missing = TestBed.runInInjectionContext(() => guideResolver(routeSnapshot({ slug: 'x' }), EMPTY_STATE));
      httpMock.expectOne('/api/seo/guides/x').flush({ error: 'x' }, { status: 404, statusText: 'Not Found' });
      await expect(missing).resolves.toBeNull();
    });

    it('missing slug param → 404', async () => {
      const responseInit: ResponseInit = {};
      setup(responseInit);

      const result = await TestBed.runInInjectionContext(() => guideResolver(routeSnapshot({}), EMPTY_STATE));
      expect(result).toBeNull();
      expect(responseInit.status).toBe(404);
    });
  });

  describe('vsResolver', () => {
    it('published → 200 + CompetitorPage; missing → 404', async () => {
      const responseInit: ResponseInit = {};
      setup(responseInit);

      const ok = TestBed.runInInjectionContext(() => vsResolver(routeSnapshot({ competitor: 'competitor-a' }), EMPTY_STATE));
      httpMock.expectOne('/api/seo/vs/competitor-a').flush(publishedCompetitor());
      await expect(ok).resolves.toEqual(publishedCompetitor());
      expect(responseInit.status).not.toBe(404);

      const missingResponseInit = responseInit;
      const missing = TestBed.runInInjectionContext(() => vsResolver(routeSnapshot({ competitor: 'nope' }), EMPTY_STATE));
      httpMock.expectOne('/api/seo/vs/nope').flush({ error: 'x' }, { status: 404, statusText: 'Not Found' });
      await expect(missing).resolves.toBeNull();
      expect(missingResponseInit.status).toBe(404);
    });
  });

  describe('alternativesResolver', () => {
    it('published → 200 + CompetitorAlternatives; missing → 404', async () => {
      const responseInit: ResponseInit = {};
      setup(responseInit);

      const ok = TestBed.runInInjectionContext(() => alternativesResolver(routeSnapshot({ competitor: 'competitor-a' }), EMPTY_STATE));
      httpMock.expectOne('/api/seo/alternatives/competitor-a').flush(publishedAlternatives());
      await expect(ok).resolves.toEqual(publishedAlternatives());
      expect(responseInit.status).not.toBe(404);

      const missing = TestBed.runInInjectionContext(() => alternativesResolver(routeSnapshot({ competitor: 'nope' }), EMPTY_STATE));
      httpMock.expectOne('/api/seo/alternatives/nope').flush({ error: 'x' }, { status: 404, statusText: 'Not Found' });
      await expect(missing).resolves.toBeNull();
      expect(responseInit.status).toBe(404);
    });
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// test-DB fixture: `status:'published'` → HTTP 200, `status:'draft'` → HTTP 404
// (real Hono `/api/seo/*` over a temp LibSQL DB, routed through HttpClient)
// ─────────────────────────────────────────────────────────────────────────────

describe('SEO resolvers against a test-DB (LibSQL) + real /api/seo', () => {
  const tempDir = mkdtempSync(join(tmpdir(), 'seo-page-store-test-'));
  const db: Client = createClient({ url: `file:${join(tempDir, 'test.db')}` });

  const PUBLISHED_SLUG = 'angular-ssr-marketing';
  const DRAFT_SLUG = 'draft-guide';

  beforeEach(async () => {
    process.env['ADMIN_API_TOKEN'] = 'seo-page-store-test-admin-token-0123456789';

    await migrateSeoPages(db);
    await db.execute({ sql: 'DELETE FROM programmatic_pages', args: [] });

    // `status:'published'` test-DB fixture → HTTP 200 (must satisfy recomputed gate).
    await insertProgrammatic(publishedProgrammatic({ id: 'kw-1', slug: PUBLISHED_SLUG, status: 'published' }));
    // `status:'draft'` test-DB fixture → HTTP 404.
    await insertProgrammatic(publishedProgrammatic({ id: 'kw-draft', slug: DRAFT_SLUG, status: 'draft' }));

    const app = createEnterpriseHonoApp({ seoPagesDb: db });

    vi.stubGlobal('fetch', async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
      const raw = input instanceof Request ? input.url : String(input);
      const url = new URL(raw, 'http://localhost');
      const reqInit: RequestInit = { ...(init ?? {}) };
      delete reqInit.signal;
      return app.request(url.pathname + url.search, reqInit);
    });

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withFetch()), { provide: REQUEST, useValue: null }],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    TestBed.resetTestingModule();
  });

  async function insertProgrammatic(p: ProgrammaticPage): Promise<void> {
    await db.execute({
      sql: `INSERT INTO programmatic_pages (
        id, slug, title, category, keyword, audience,
        authored_sections_json, unique_data_json, faqs_json, sources_json, meta_json,
        status, word_count, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        p.id,
        p.slug,
        p.title,
        p.category,
        p.keyword,
        p.audience ?? null,
        JSON.stringify(p.authoredSections),
        p.uniqueData ? JSON.stringify(p.uniqueData) : null,
        p.faqs ? JSON.stringify(p.faqs) : null,
        p.sources ? JSON.stringify(p.sources) : null,
        p.meta ? JSON.stringify(p.meta) : null,
        p.status,
        p.wordCount,
        p.createdAt,
        p.updatedAt,
      ],
    });
  }

  it("status:'published' test-DB fixture → HTTP 200", async () => {
    const responseInit: ResponseInit = {};
    TestBed.overrideProvider(RESPONSE_INIT, { useValue: responseInit });

    const result = await TestBed.runInInjectionContext(() =>
      guideResolver(routeSnapshot({ slug: PUBLISHED_SLUG }), EMPTY_STATE),
    );

    expect(result).not.toBeNull();
    expect((result as ProgrammaticPage).status).toBe('published');
    expect((result as ProgrammaticPage).slug).toBe(PUBLISHED_SLUG);
    expect(responseInit.status).not.toBe(404);
    expect(responseInit.status).toBe(200);
  });

  it("status:'draft' test-DB fixture → HTTP 404", async () => {
    const responseInit: ResponseInit = {};
    TestBed.overrideProvider(RESPONSE_INIT, { useValue: responseInit });

    const result = await TestBed.runInInjectionContext(() =>
      guideResolver(routeSnapshot({ slug: DRAFT_SLUG }), EMPTY_STATE),
    );

    expect(result).toBeNull();
    expect(responseInit.status).toBe(404);
  });

  it('missing test-DB row → HTTP 404', async () => {
    const responseInit: ResponseInit = {};
    TestBed.overrideProvider(RESPONSE_INIT, { useValue: responseInit });

    const result = await TestBed.runInInjectionContext(() =>
      guideResolver(routeSnapshot({ slug: 'no-such-slug' }), EMPTY_STATE),
    );

    expect(result).toBeNull();
    expect(responseInit.status).toBe(404);
  });

  // cleanup temp dir
  it('cleans up', () => {
    rmSync(tempDir, { recursive: true, force: true });
    expect(true).toBe(true);
  });
});
