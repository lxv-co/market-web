import { afterAll, describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createClient, type Client, type InStatement } from '@libsql/client';
import {
  SEO_PAGES_SCHEMA_SQL,
  importSeedData,
  migrateSeoPages,
} from '../src/server/seo-pages-migration';
import type { CompetitorPage, ProgrammaticPage } from '../src/server/seo-pages';

const NOW = '2026-11-30T00:00:00.000Z';

function tempDb(): { db: Client; dir: string } {
  const dir = mkdtempSync(join(tmpdir(), 'seo-pages-migration-test-'));
  const db = createClient({ url: `file:${join(dir, 'test.db')}` });
  return { db, dir };
}

function draftKeyword(overrides: Partial<ProgrammaticPage> = {}): ProgrammaticPage {
  return {
    id: 'kw-draft-lxv-angular-ssr',
    slug: 'lxv-angular-ssr-marketing',
    title: 'LXV Inc. Λ Ξ V Angular SSR marketing site (DRAFT)',
    category: 'market-web',
    keyword: 'LXV Λ Ξ V Angular SSR marketing site',
    audience: 'Engineering and marketing teams evaluating LXV Inc. Λ Ξ V',
    authoredSections: [
      {
        heading: 'DRAFT placeholder — not published',
        body: 'DRAFT PLACEHOLDER. This authored section is not a published claim; verify all facts before publishing.',
      },
    ],
    uniqueData: {},
    faqs: [],
    sources: [],
    meta: {},
    status: 'draft',
    wordCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function draftCompetitor(overrides: Partial<CompetitorPage> = {}): CompetitorPage {
  return {
    id: 'comp-draft-example',
    slug: 'example-competitor',
    competitorName: 'Example Competitor (DRAFT placeholder)',
    domain: 'example.com',
    category: 'market-web',
    summary: 'DRAFT PLACEHOLDER. No verified competitor facts; not published.',
    authoredSections: [
      {
        heading: 'DRAFT placeholder — not published',
        body: 'DRAFT PLACEHOLDER. Authored comparison prose; no verified facts; verify before publishing.',
      },
    ],
    facts: [],
    comparison: {},
    faqs: [],
    sources: [],
    status: 'draft',
    wordCount: 0,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe('seo-pages-migration: schema + seed import', () => {
  const dirs: string[] = [];

  afterAll(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
  });

  test('SEO_PAGES_SCHEMA_SQL uses idempotent CREATE TABLE/INDEX IF NOT EXISTS for both tables + indexes', () => {
    expect(typeof SEO_PAGES_SCHEMA_SQL).toBe('string');
    expect(SEO_PAGES_SCHEMA_SQL).toContain('CREATE TABLE IF NOT EXISTS programmatic_pages');
    expect(SEO_PAGES_SCHEMA_SQL).toContain('CREATE TABLE IF NOT EXISTS competitor_pages');
    expect(SEO_PAGES_SCHEMA_SQL).toContain('CREATE INDEX IF NOT EXISTS');
    expect(SEO_PAGES_SCHEMA_SQL).not.toMatch(/CREATE TABLE\s+(?!IF NOT EXISTS)/i);
    expect(SEO_PAGES_SCHEMA_SQL).not.toMatch(/CREATE INDEX\s+(?!IF NOT EXISTS)/i);

    // exact schema columns
    for (const col of [
      'id TEXT PRIMARY KEY',
      'slug TEXT NOT NULL UNIQUE',
      'title TEXT NOT NULL',
      'category TEXT NOT NULL',
      'keyword TEXT NOT NULL',
      'audience TEXT',
      'authored_sections_json TEXT NOT NULL',
      'unique_data_json TEXT',
      'faqs_json TEXT',
      'sources_json TEXT',
      'meta_json TEXT',
      "status TEXT NOT NULL DEFAULT 'draft'",
      'word_count INTEGER NOT NULL DEFAULT 0',
      'created_at TEXT NOT NULL',
      'updated_at TEXT NOT NULL',
    ]) {
      expect(SEO_PAGES_SCHEMA_SQL).toContain(col);
    }
    for (const col of [
      'competitor_name TEXT NOT NULL',
      'domain TEXT NOT NULL',
      'summary TEXT NOT NULL',
      'facts_json TEXT NOT NULL',
      'comparison_json TEXT',
    ]) {
      expect(SEO_PAGES_SCHEMA_SQL).toContain(col);
    }

    // indexes on status, category, slug for both tables
    for (const table of ['programmatic_pages', 'competitor_pages']) {
      expect(SEO_PAGES_SCHEMA_SQL).toContain(`${table}(status)`);
      expect(SEO_PAGES_SCHEMA_SQL).toContain(`${table}(category)`);
      expect(SEO_PAGES_SCHEMA_SQL).toContain(`${table}(slug)`);
    }
  });

  test('migrateSeoPages creates tables + indexes idempotently and bumps _schema_version to 3', async () => {
    const { db, dir } = tempDb();
    dirs.push(dir);

    await migrateSeoPages(db);
    await migrateSeoPages(db); // idempotent

    const tables = await db.execute("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name");
    const tableNames = tables.rows.map((r) => String(r['name']));
    expect(tableNames).toContain('programmatic_pages');
    expect(tableNames).toContain('competitor_pages');
    expect(tableNames).toContain('_schema_version');

    const indexes = await db.execute("SELECT name FROM sqlite_master WHERE type='index'");
    const indexNames = indexes.rows.map((r) => String(r['name'])).join('\n');
    expect(indexNames).toContain('programmatic_pages');
    expect(indexNames).toContain('competitor_pages');

    const ver = await db.execute('SELECT COALESCE(MAX(version), 0) AS ver FROM _schema_version');
    expect(Number(ver.rows[0]?.['ver'] ?? 0)).toBe(3);

    // column shape
    const cols = await db.execute('PRAGMA table_info(programmatic_pages)');
    const colNames = cols.rows.map((r) => String(r['name']));
    expect(colNames).toEqual([
      'id',
      'slug',
      'title',
      'category',
      'keyword',
      'audience',
      'authored_sections_json',
      'unique_data_json',
      'faqs_json',
      'sources_json',
      'meta_json',
      'status',
      'word_count',
      'created_at',
      'updated_at',
    ]);
  });

  test('importSeedData inserts drafts only, parameterized, and reads back; never auto-publish', async () => {
    const { db, dir } = tempDb();
    dirs.push(dir);

    const keyword = draftKeyword({
      id: "kw-injection'; DROP TABLE programmatic_pages;--",
      keyword: "Robert'); DROP TABLE programmatic_pages;--",
      title: "LXV '); DROP TABLE programmatic_pages;--",
      status: 'draft',
      wordCount: 0,
    });
    keyword.status = 'published';

    const competitor = draftCompetitor({
      competitorName: "Example'); DROP TABLE competitor_pages;--",
      summary: 'DRAFT PLACEHOLDER; no verified facts',
    });

    await importSeedData(db, {
      keywords: [keyword],
      competitors: [competitor],
    });

    const pages = await db.execute('SELECT * FROM programmatic_pages');
    expect(pages.rows).toHaveLength(1);
    const p = pages.rows[0];
    expect(String(p?.['id'])).toBe("kw-injection'; DROP TABLE programmatic_pages;--");
    expect(String(p?.['keyword'])).toBe("Robert'); DROP TABLE programmatic_pages;--");
    expect(String(p?.['title'])).toBe("LXV '); DROP TABLE programmatic_pages;--");
    expect(String(p?.['status'])).toBe('draft'); // never auto-publish
    expect(Number(p?.['word_count'])).toBe(0);
    expect(String(p?.['authored_sections_json'])).toContain('DRAFT PLACEHOLDER');
    expect(JSON.parse(String(p?.['unique_data_json'] ?? 'null'))).toEqual({});

    const comps = await db.execute('SELECT * FROM competitor_pages');
    expect(comps.rows).toHaveLength(1);
    const c = comps.rows[0];
    expect(String(c?.['status'])).toBe('draft');
    expect(Number(c?.['word_count'])).toBe(0);
    expect(JSON.parse(String(c?.['facts_json']))).toEqual([]);

    // tables still exist → no SQL injection
    const check = await db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='programmatic_pages'");
    expect(check.rows).toHaveLength(1);
  });

  test('importSeedData uses parameterized ? bindings + db.batch(..., "write")', async () => {
    const { db, dir } = tempDb();
    dirs.push(dir);

    const seenBatch: { stmts: InStatement[]; mode: string | undefined }[] = [];
    const seenExecute: InStatement[] = [];
    const originalBatch = db.batch.bind(db);
    const originalExecute = db.execute.bind(db);

    // @ts-expect-error instrumenting client for assertion
    db.batch = async (stmts: InStatement[], mode?: string) => {
      seenBatch.push({ stmts: [...stmts], mode });
      return originalBatch(stmts, mode as 'write');
    };
    // @ts-expect-error instrumenting client for assertion
    db.execute = async (stmt: InStatement) => {
      seenExecute.push(stmt);
      return originalExecute(stmt);
    };

    await importSeedData(db, { keywords: [draftKeyword()], competitors: [draftCompetitor()] });

    const batchSql = seenBatch.flatMap((b) => b.stmts.map((s) => (typeof s === 'string' ? s : s.sql))).join('\n');
    expect(batchSql).toContain('?');
    expect(batchSql).not.toContain(draftKeyword().keyword); // value bound, not interpolated
    expect(seenBatch.some((b) => b.mode === 'write')).toBe(true);

    const writeStmt = seenBatch
      .flatMap((b) => b.stmts)
      .find((s) => typeof s !== 'string' && s.sql.includes('INSERT INTO programmatic_pages'));
    expect(writeStmt).toBeDefined();
    if (writeStmt && typeof writeStmt !== 'string') {
      expect(Array.isArray(writeStmt.args)).toBe(true);
      expect((writeStmt.args as unknown[]).length).toBeGreaterThan(0);
    }
  });

  test('ON CONFLICT upsert keeps existing status; does not flip draft→published; does not clobber human edits', async () => {
    const { db, dir } = tempDb();
    dirs.push(dir);

    const keyword = draftKeyword();
    await importSeedData(db, { keywords: [keyword], competitors: [] });

    // human edits + publishes
    await db.execute({
      sql: "UPDATE programmatic_pages SET status='published', title=?, word_count=? WHERE id=?",
      args: ['Human edited title', 1234, keyword.id],
    });

    // re-import same seed
    await importSeedData(db, { keywords: [keyword], competitors: [] });

    const row = await db.execute({ sql: 'SELECT * FROM programmatic_pages WHERE id = ?', args: [keyword.id] });
    const p = row.rows[0];
    expect(String(p?.['status'])).toBe('published'); // keeps existing status
    expect(String(p?.['title'])).toBe('Human edited title'); // not clobbered
    expect(Number(p?.['word_count'])).toBe(1234); // not reset
  });

  test('migrateSeoPages does not require pre-existing _schema_version', async () => {
    const { db, dir } = tempDb();
    dirs.push(dir);
    await migrateSeoPages(db);
    const ver = await db.execute('SELECT version FROM _schema_version WHERE version = ?', [3]);
    expect(ver.rows).toHaveLength(1);
  });
});

describe('committed seed data', () => {
  const root = new URL('..', import.meta.url).pathname;

  test('data/keywords.json + data/competitors.json are valid JSON arrays', () => {
    const keywords = JSON.parse(readFileSync(join(root, 'data', 'keywords.json'), 'utf8')) as unknown;
    const competitors = JSON.parse(readFileSync(join(root, 'data', 'competitors.json'), 'utf8')) as unknown;
    expect(Array.isArray(keywords)).toBe(true);
    expect(Array.isArray(competitors)).toBe(true);
  });

  test('2–3 realistic draft seeds; 0 published; substantiated:false; word_count:0; wordCount:0; authored placeholders clearly draft', () => {
    const keywords = JSON.parse(readFileSync(join(root, 'data', 'keywords.json'), 'utf8')) as Record<string, unknown>[];
    const competitors = JSON.parse(readFileSync(join(root, 'data', 'competitors.json'), 'utf8')) as Record<string, unknown>[];

    for (const seeds of [keywords, competitors]) {
      expect(seeds.length).toBeGreaterThanOrEqual(2);
      expect(seeds.length).toBeLessThanOrEqual(3);
      const serialized = JSON.stringify(seeds);
      expect(serialized).not.toContain('published'); // 0 published
      expect(serialized).not.toContain('substantiated":true');
      for (const seed of seeds) {
        expect(seed['status']).toBe('draft');
        expect(seed['substantiated']).toBe(false);
        expect(seed['word_count']).toBe(0);
        expect(seed['wordCount']).toBe(0);
        const sections = seed['authoredSections'];
        expect(Array.isArray(sections)).toBe(true);
        expect((sections as unknown[]).length).toBeGreaterThanOrEqual(1);
        expect(JSON.stringify(sections)).toMatch(/DRAFT|draft|not published|not a published claim/i);
        // no real unverified facts
        expect(JSON.stringify(seed)).not.toContain('substantiated":true');
      }
    }

    // keywords match ProgrammaticPage seed shape
    for (const kw of keywords) {
      expect(typeof kw['id']).toBe('string');
      expect(typeof kw['slug']).toBe('string');
      expect(typeof kw['title']).toBe('string');
      expect(typeof kw['category']).toBe('string');
      expect(typeof kw['keyword']).toBe('string');
      expect(Array.isArray(kw['authoredSections'])).toBe(true);
      expect(kw['status']).toBe('draft');
      expect(typeof kw['createdAt']).toBe('string');
      expect(typeof kw['updatedAt']).toBe('string');
    }
    // competitors match CompetitorPage seed shape
    for (const c of competitors) {
      expect(typeof c['id']).toBe('string');
      expect(typeof c['slug']).toBe('string');
      expect(typeof c['competitorName']).toBe('string');
      expect(typeof c['domain']).toBe('string');
      expect(typeof c['category']).toBe('string');
      expect(typeof c['summary']).toBe('string');
      expect(Array.isArray(c['authoredSections'])).toBe(true);
      expect(Array.isArray(c['facts'])).toBe(true);
      expect(c['status']).toBe('draft');
      expect(typeof c['createdAt']).toBe('string');
      expect(typeof c['updatedAt']).toBe('string');
    }
  });

  test('no data/*.db ignore conflict; data/*.json seeds are not gitignored; data/*.db remains ignored', () => {
    const gitignore = readFileSync(join(root, '.gitignore'), 'utf8');
    expect(gitignore).toContain('/data/*.db');
    expect(gitignore).not.toMatch(/(?:^|\n)\s*\/?data\/\*\.json/);
    expect(gitignore).not.toMatch(/(?:^|\n)\s*\/?data\/\s*(?:\n|$)/);
    // committed seeds are not db artifacts
    expect(readFileSync(join(root, 'data', 'keywords.json'), 'utf8').length).toBeGreaterThan(0);
    expect(readFileSync(join(root, 'data', 'competitors.json'), 'utf8').length).toBeGreaterThan(0);
  });
});
