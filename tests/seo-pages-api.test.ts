import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { migrateSeoPages } from '../src/server/seo-pages-migration';
import {
  ALTERNATIVES_MIN_COMPETITORS,
  MIN_WORDS,
  type CompetitorPage,
  type ProgrammaticPage,
} from '../src/server/seo-pages';
import { createEnterpriseHonoApp } from '../src/server/enterprise-api';

// ─────────────────────────────────────────────────────────────────────────────
// setup: temp LibSQL DB + admin token
// ─────────────────────────────────────────────────────────────────────────────

const NOW = '2026-11-30T00:00:00.000Z';
const ADMIN_TOKEN = 'seo-pages-api-test-admin-token-0123456789';
const CATEGORY = 'clean-infrastructure';

/** `n` distinct words → exact rendered word count, no duplicated-block noise. */
function makeWords(n: number, prefix = 'w'): string {
  return Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(' ');
}

const tempDbDir = mkdtempSync(join(tmpdir(), 'seo-pages-api-test-'));
const db: Client = createClient({ url: `file:${join(tempDbDir, 'test.db')}` });

process.env['ADMIN_API_TOKEN'] = ADMIN_TOKEN;

// ─────────────────────────────────────────────────────────────────────────────
// builders (published records satisfy the Task-2 gate by construction)
// ─────────────────────────────────────────────────────────────────────────────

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

// ─────────────────────────────────────────────────────────────────────────────
// LibSQL inserts (parameterized)
// ─────────────────────────────────────────────────────────────────────────────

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

async function insertCompetitor(c: CompetitorPage): Promise<void> {
  await db.execute({
    sql: `INSERT INTO competitor_pages (
      id, slug, competitor_name, domain, category, summary,
      authored_sections_json, facts_json, comparison_json, faqs_json, sources_json,
      status, word_count, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      c.id,
      c.slug,
      c.competitorName,
      c.domain,
      c.category,
      c.summary,
      JSON.stringify(c.authoredSections),
      JSON.stringify(c.facts),
      c.comparison ? JSON.stringify(c.comparison) : null,
      c.faqs ? JSON.stringify(c.faqs) : null,
      c.sources ? JSON.stringify(c.sources) : null,
      c.status,
      c.wordCount,
      c.createdAt,
      c.updatedAt,
    ],
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// app + fetch helpers
// ─────────────────────────────────────────────────────────────────────────────

const app = createEnterpriseHonoApp({ seoPagesDb: db });

async function getJson(
  path: string,
  init: RequestInit = {},
): Promise<{ status: number; body: Record<string, unknown>; raw: string }> {
  const res = await app.request(path, init);
  const raw = await res.text();
  let body: Record<string, unknown> = {};
  try {
    body = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    body = {};
  }
  return { status: res.status, body, raw };
}

const adminAuth = { Authorization: `Bearer ${ADMIN_TOKEN}` };

// ─────────────────────────────────────────────────────────────────────────────
// seed
// ─────────────────────────────────────────────────────────────────────────────

beforeAll(async () => {
  await migrateSeoPages(db);

  // published guide
  await insertProgrammatic(publishedProgrammatic({ id: 'kw-1', slug: 'angular-ssr-marketing' }));
  // draft guide (must NOT be exposed publicly)
  await insertProgrammatic(
    publishedProgrammatic({ id: 'kw-draft', slug: 'draft-guide', status: 'draft' }),
  );
  // published-but-thin guide marked published in DB but fails recomputed gate
  await insertProgrammatic(
    publishedProgrammatic({
      id: 'kw-thin',
      slug: 'thin-guide',
      status: 'published',
      wordCount: MIN_WORDS,
      authoredSections: [{ heading: '', body: makeWords(10) }],
      sources: [],
    }),
  );

  // two published same-category competitors (1-v-many roundup, ≥ MIN total)
  await insertCompetitor(publishedCompetitor({ id: 'comp-1', slug: 'competitor-a', domain: 'competitor-a.example.com' }));
  await insertCompetitor(
    publishedCompetitor({
      id: 'comp-2',
      slug: 'competitor-b',
      competitorName: 'Competitor B',
      domain: 'competitor-b.example.com',
      authoredSections: [{ heading: '', body: makeWords(MIN_WORDS, 'x') }],
      facts: [
        {
          claim: 'Competitor B documents limits publicly',
          sourceUrl: 'https://competitor-b.example.com/docs',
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
    }),
  );
  // published competitor in a DIFFERENT category (must not satisfy same-category)
  await insertCompetitor(
    publishedCompetitor({
      id: 'comp-3',
      slug: 'competitor-c',
      competitorName: 'Competitor C',
      domain: 'competitor-c.example.com',
      category: 'unrelated',
    }),
  );
  // draft competitor (not exposed; not a member)
  await insertCompetitor(
    publishedCompetitor({ id: 'comp-draft', slug: 'competitor-draft', status: 'draft' }),
  );
});

// ─────────────────────────────────────────────────────────────────────────────
// public /api/seo/guides/:slug
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/seo/guides/:slug', () => {
  test('published + gated record → 200 JSON', async () => {
    const { status, body } = await getJson('/api/seo/guides/angular-ssr-marketing');
    expect(status).toBe(200);
    expect(body['slug']).toBe('angular-ssr-marketing');
    expect(body['title']).toBe('Angular SSR marketing site');
    expect(body['status']).toBe('published');
    expect(Array.isArray(body['authoredSections'])).toBe(true);
    expect(Array.isArray(body['sources'])).toBe(true);
  });

  test('draft → 404 {error}; drafts NOT exposed', async () => {
    const { status, body } = await getJson('/api/seo/guides/draft-guide');
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
    expect(body['status']).toBeUndefined();
    expect(body['authoredSections']).toBeUndefined();
  });

  test('recomputed gate: DB says published but rendered < MIN_WORDS / no substantiated source → 404', async () => {
    const { status, body } = await getJson('/api/seo/guides/thin-guide');
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
  });

  test('missing slug → 404 {error}', async () => {
    const { status, body } = await getJson('/api/seo/guides/does-not-exist');
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// public /api/seo/vs/:competitor
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/seo/vs/:competitor', () => {
  test('published + gated competitor → 200 JSON', async () => {
    const { status, body } = await getJson('/api/seo/vs/competitor-a');
    expect(status).toBe(200);
    expect(body['slug']).toBe('competitor-a');
    expect(body['competitorName']).toBe('Competitor A');
    expect(body['status']).toBe('published');
    expect(Array.isArray(body['facts'])).toBe(true);
  });

  test('no self-serving Review; no unpriced Product; unsubstantiated facts not exposed as substantiated', async () => {
    const { status, raw } = await getJson('/api/seo/vs/competitor-a');
    expect(status).toBe(200);
    expect(raw).not.toContain('"Review"');
    expect(raw).not.toMatch(/"@type"\s*:\s*"Review"/);
    expect(raw).not.toMatch(/"@type"\s*:\s*"Product"/);
    expect(raw).not.toContain('Substantiate before publishing');
  });

  test('draft competitor → 404 {error}; drafts NOT exposed', async () => {
    const { status, body } = await getJson('/api/seo/vs/competitor-draft');
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
    expect(body['competitorName']).toBeUndefined();
  });

  test('missing competitor → 404 {error}', async () => {
    const { status, body } = await getJson('/api/seo/vs/nope');
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
  });

  test('recomputed gate: published row without ≥1 substantiated competitor fact + ≥1 verified own fact → 404', async () => {
    // separate temp competitor marked published in DB but unsubstantiated facts
    await insertCompetitor(
      publishedCompetitor({
        id: 'comp-unsub',
        slug: 'competitor-unsubstantiated',
        domain: 'competitor-unsub.example.com',
        facts: [
          { claim: 'Unverified claim', sourceUrl: 'https://competitor-unsub.example.com', substantiated: false, kind: 'competitor' },
        ],
      }),
    );
    const { status, body } = await getJson('/api/seo/vs/competitor-unsubstantiated');
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// public /api/seo/alternatives/:competitor  (1-v-many, same-category, mins)
// ─────────────────────────────────────────────────────────────────────────────

describe('GET /api/seo/alternatives/:competitor', () => {
  test('1-v-many same-category published roundup → 200 {category, anchor, members}', async () => {
    const { status, body } = await getJson('/api/seo/alternatives/competitor-a');
    expect(status).toBe(200);
    expect(body['category']).toBe(CATEGORY);
    expect(body['anchor']).toBe('competitor-a');
    const members = body['members'] as Record<string, unknown>[];
    expect(Array.isArray(members)).toBe(true);
    expect(members.length).toBeGreaterThanOrEqual(ALTERNATIVES_MIN_COMPETITORS);
    // same-category only; not emitted from a single /vs row
    expect(members.every((m) => m['category'] === CATEGORY)).toBe(true);
    expect(members.some((m) => m['slug'] === 'competitor-c')).toBe(false); // other category excluded
    expect(members.some((m) => m['status'] === 'draft')).toBe(false); // drafts excluded
  });

  test('not emitted from a single /vs row; < ALTERNATIVES_MIN_COMPETITORS same-category → 404', async () => {
    const { status, body } = await getJson('/api/seo/alternatives/competitor-c'); // only member in its category
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
  });

  test('draft member does not count toward the roundup', async () => {
    // competitor-draft shares CATEGORY but is a draft → not counted; still need ≥2 published same-category
    const { status } = await getJson('/api/seo/alternatives/competitor-a');
    expect(status).toBe(200); // 2 published same-category exist; draft excluded
  });

  test('missing anchor competitor → 404 {error}', async () => {
    const { status, body } = await getJson('/api/seo/alternatives/nope');
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
  });

  test('no self-serving Review; no unpriced Product; no "Substantiate before publishing"', async () => {
    const { status, raw } = await getJson('/api/seo/alternatives/competitor-a');
    expect(status).toBe(200);
    expect(raw).not.toMatch(/"@type"\s*:\s*"Review"/);
    expect(raw).not.toMatch(/"@type"\s*:\s*"Product"/);
    expect(raw).not.toContain('Substantiate before publishing');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// admin-only draft preview /api/admin/seo/* (constant-time timingSafeEqual bearer)
// ─────────────────────────────────────────────────────────────────────────────

describe('admin-only draft preview /api/admin/seo/*', () => {
  const paths = [
    '/api/admin/seo/guides/draft-guide',
    '/api/admin/seo/vs/competitor-draft',
    '/api/admin/seo/alternatives/competitor-a',
  ];

  test('no Authorization header → 401 {error}', async () => {
    for (const p of paths) {
      const { status, body } = await getJson(p);
      expect(status).toBe(401);
      expect(typeof body['error']).toBe('string');
      // draft content not leaked
      expect(raw401NoLeak(body)).toBe(true);
    }
  });

  test('wrong token → 401 {error}', async () => {
    for (const p of paths) {
      const { status, body } = await getJson(p, { headers: { Authorization: 'Bearer wrong-token' } });
      expect(status).toBe(401);
      expect(typeof body['error']).toBe('string');
    }
  });

  test('wrong-length token → 401 (timingSafeEqual length guard)', async () => {
    const { status } = await getJson(paths[0]!, { headers: { Authorization: `Bearer ${ADMIN_TOKEN}x` } });
    expect(status).toBe(401);
  });

  test('non-Bearer scheme → 401', async () => {
    const { status } = await getJson(paths[0]!, { headers: { Authorization: ADMIN_TOKEN } });
    expect(status).toBe(401);
  });

  test('correct ADMIN_API_TOKEN → 200 draft preview', async () => {
    const { status, body } = await getJson('/api/admin/seo/guides/draft-guide', { headers: adminAuth });
    expect(status).toBe(200);
    expect(body['slug']).toBe('draft-guide');
    expect(body['status']).toBe('draft'); // drafts previewable by admin
  });

  test('admin draft preview of competitor → 200 draft', async () => {
    const { status, body } = await getJson('/api/admin/seo/vs/competitor-draft', { headers: adminAuth });
    expect(status).toBe(200);
    expect(body['slug']).toBe('competitor-draft');
    expect(body['status']).toBe('draft');
  });

  test('admin alternatives preview returns roundup shape', async () => {
    const { status, body } = await getJson('/api/admin/seo/alternatives/competitor-a', { headers: adminAuth });
    expect(status).toBe(200);
    expect(body['category']).toBe(CATEGORY);
    expect(Array.isArray(body['members'])).toBe(true);
  });

  test('admin missing record → 404 {error}', async () => {
    const { status, body } = await getJson('/api/admin/seo/guides/nope', { headers: adminAuth });
    expect(status).toBe(404);
    expect(typeof body['error']).toBe('string');
  });

  test('admin routes NOT reachable without auth even though public /api/seo/* is open', async () => {
    const pub = await getJson('/api/seo/guides/angular-ssr-marketing');
    expect(pub.status).toBe(200);
    const adm = await getJson('/api/admin/seo/guides/angular-ssr-marketing');
    expect(adm.status).toBe(401);
  });
});

function raw401NoLeak(body: Record<string, unknown>): boolean {
  const s = JSON.stringify(body);
  return !s.includes('DRAFT') && !s.includes('authoredSections') && !s.includes('facts');
}

// ─────────────────────────────────────────────────────────────────────────────
// Task 7: sitemap + canonical/hreflang for untranslated English-only SEO pages
// ─────────────────────────────────────────────────────────────────────────────

const SITEMAP_ORIGIN = 'https://lxv.app';

/** `<url>` block whose `<loc>` is exactly `loc`. */
function sitemapUrlBlock(xml: string, loc: string): string {
  return xml.split('<url>').find((block) => block.includes(`<loc>${loc}</loc>`)) ?? '';
}

describe('sitemap.xml / sitemap.txt: published SEO pages, no drafts, English-only untranslated', () => {
  const publishedSeoPaths = [
    `/guides/angular-ssr-marketing`,
    `/vs/competitor-a`,
    `/vs/competitor-b`,
    `/alternatives/competitor-a`,
  ];
  // drafts + gate-failing rows must never appear
  const forbidden = ['draft-guide', 'competitor-draft', 'thin-guide', 'competitor-unsubstantiated'];

  test('/sitemap.xml is async and includes published /vs/*, /guides/*, /alternatives/* from LibSQL', async () => {
    const res = await app.request('/sitemap.xml');
    expect(res.status).toBe(200);
    expect(res.headers.get('Content-Type') ?? '').toContain('xml');
    const xml = await res.text();
    // existing pages still present (existing behavior preserved)
    expect(xml).toContain(`<loc>${SITEMAP_ORIGIN}/</loc>`);
    expect(xml).toContain(`<loc>${SITEMAP_ORIGIN}/l/architecture</loc>`);
    // published SEO pages added
    for (const path of publishedSeoPaths) {
      expect(xml).toContain(`<loc>${SITEMAP_ORIGIN}${path}</loc>`);
    }
    // no drafts
    for (const slug of forbidden) {
      expect(xml).not.toContain(slug);
    }
  });

  test('untranslated English-only SEO pages: NO ?lang= URLs, NO de/es/fr hreflang, x-default→English canonical', async () => {
    const res = await app.request('/sitemap.xml');
    const xml = await res.text();
    for (const path of publishedSeoPaths) {
      const loc = `${SITEMAP_ORIGIN}${path}`;
      const block = sitemapUrlBlock(xml, loc);
      expect(block).not.toBe('');
      // no ?lang= sitemap URLs anywhere in the block
      expect(block).not.toContain('?lang=');
      // no de/es/fr hreflang
      expect(block).not.toMatch(/hreflang="(de|es|fr)/i);
      expect(block).not.toContain('de-DE');
      expect(block).not.toContain('es-ES');
      expect(block).not.toContain('fr-CA');
      // x-default → English canonical
      expect(block).toContain(`hreflang="x-default" href="${loc}"`);
    }
  });

  test('existing pages keep per-locale ?lang= hreflang + x-default (existing behavior)', async () => {
    const res = await app.request('/sitemap.xml');
    const xml = await res.text();
    const block = sitemapUrlBlock(xml, `${SITEMAP_ORIGIN}/l/architecture`);
    expect(block).not.toBe('');
    expect(block).toContain(`href="${SITEMAP_ORIGIN}/l/architecture?lang=fr"`);
    expect(block).toContain('hreflang="fr-CA"');
    expect(block).toContain(`hreflang="x-default" href="${SITEMAP_ORIGIN}/l/architecture"`);
  });

  test('escapeXml applied to generated URLs', async () => {
    const res = await app.request('/sitemap.xml');
    const xml = await res.text();
    // every <loc> is well-formed; no raw & in loc
    for (const block of xml.split('<url>')) {
      const m = block.match(/<loc>([^<]*)<\/loc>/);
      if (m) expect(m[1]).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/);
    }
  });

  test('/sitemap.txt is async; published SEO pages listed, no drafts, no ?lang=', async () => {
    const res = await app.request('/sitemap.txt');
    expect(res.status).toBe(200);
    const text = await res.text();
    for (const path of publishedSeoPaths) {
      expect(text).toContain(`${SITEMAP_ORIGIN}${path}`);
    }
    expect(text).not.toContain('?lang=');
    for (const slug of forbidden) {
      expect(text).not.toContain(slug);
    }
  });

  test('alternatives only for published same-category roundups; no single-/vs emission; no drafts', async () => {
    const res = await app.request('/sitemap.xml');
    const xml = await res.text();
    // competitor-c is published but alone in its category → no /alternatives/competitor-c
    expect(xml).not.toContain(`<loc>${SITEMAP_ORIGIN}/alternatives/competitor-c</loc>`);
    // draft competitor → no /alternatives/competitor-draft
    expect(xml).not.toContain(`<loc>${SITEMAP_ORIGIN}/alternatives/competitor-draft</loc>`);
  });
});

// ─────────────────────────────────────────────────────────────────────────────

afterAll(() => {
  rmSync(tempDbDir, { recursive: true, force: true });
});
