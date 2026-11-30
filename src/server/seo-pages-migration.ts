/**
 * LibSQL schema + idempotent migration + draft-only seed import for
 * `programmatic_pages` and `competitor_pages`.
 *
 * Server-only. Pure persistence; no rendering. No auto-publish.
 *
 * Invariants:
 *  - `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`.
 *  - Parameterized SQL only: `db.execute({ sql, args })` / `db.batch(..., 'write')`; `?`; no string interpolation.
 *  - `_schema_version` bumped to 3 (`SEO_PAGES_SCHEMA_VERSION`).
 *  - `importSeedData` inserts **drafts only** (`status='draft'`); never `published`.
 *  - `ON CONFLICT(id) DO UPDATE` upsert **keeps existing `status`**; does not flip `draft`→`published`;
 *    does not reset `created_at`/`word_count`; does not clobber human edits; existing rows preserved.
 *  - No proprietary IP; no unverified facts; `substantiated` facts/sources remain `false` in committed seeds.
 */

import type { Client, InStatement } from '@libsql/client';
import type { CompetitorPage, ProgrammaticPage } from './seo-pages';

/** Schema version after adding `programmatic_pages` + `competitor_pages`. */
export const SEO_PAGES_SCHEMA_VERSION = 3;

/** `_schema_version` schema version produced by {@link migrateSeoPages}. */
export const SEO_PAGES_CURRENT_SCHEMA_VERSION = 3;

/** Idempotent DDL for `programmatic_pages`, `competitor_pages`, and indexes. */
export const SEO_PAGES_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS programmatic_pages (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  keyword TEXT NOT NULL,
  audience TEXT,
  authored_sections_json TEXT NOT NULL,
  unique_data_json TEXT,
  faqs_json TEXT,
  sources_json TEXT,
  meta_json TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  word_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS competitor_pages (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  competitor_name TEXT NOT NULL,
  domain TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  authored_sections_json TEXT NOT NULL,
  facts_json TEXT NOT NULL,
  comparison_json TEXT,
  faqs_json TEXT,
  sources_json TEXT,
  status TEXT NOT NULL DEFAULT 'draft',
  word_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_programmatic_pages_status ON programmatic_pages(status);
CREATE INDEX IF NOT EXISTS idx_programmatic_pages_category ON programmatic_pages(category);
CREATE INDEX IF NOT EXISTS idx_programmatic_pages_slug ON programmatic_pages(slug);
CREATE INDEX IF NOT EXISTS idx_competitor_pages_status ON competitor_pages(status);
CREATE INDEX IF NOT EXISTS idx_competitor_pages_category ON competitor_pages(category);
CREATE INDEX IF NOT EXISTS idx_competitor_pages_slug ON competitor_pages(slug);
`;

/** Seed `ProgrammaticPage` + draft/substantiation fields. `substantiated` is ignored for persistence. */
export type SeoKeywordSeed = ProgrammaticPage & {
  /** Seeds are unsubstantiated; not persisted. */
  substantiated?: boolean;
  /** DB-style `word_count`; `wordCount` (ProgrammaticPage) also accepted. */
  word_count?: number;
  /** DB-style timestamps; `createdAt`/`updatedAt` also accepted. */
  created_at?: string;
  updated_at?: string;
};

/** Seed `CompetitorPage` + draft/substantiation fields. `substantiated` is ignored for persistence. */
export type SeoCompetitorSeed = CompetitorPage & {
  substantiated?: boolean;
  word_count?: number;
  created_at?: string;
  updated_at?: string;
};

/** `db` is a `@libsql/client` `Client`. */
export type SeoPagesDatabase = Client;

const SCHEMA_VERSION_SQL = `
INSERT INTO _schema_version (version, description, applied_at)
VALUES (?, ?, ?)
ON CONFLICT(version) DO NOTHING
`;

const SCHEMA_VERSION_DESCRIPTION =
  'SEO programmatic_pages + competitor_pages schema (draft-only; substantiated publishing gate)';

/** Split `SEO_PAGES_SCHEMA_SQL` into single statements. No `;` inside string literals. */
function schemaStatements(sql: string): InStatement[] {
  return sql
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part.length > 0)
    .map((part) => ({ sql: part, args: [] as [] }));
}

function nonnegativeInteger(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    if (Number.isFinite(n)) return Math.max(0, Math.floor(n));
  }
  return 0;
}

function stringOrNull(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function jsonOrNull(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  return JSON.stringify(value);
}

function jsonRequired(value: unknown, fallback: unknown): string {
  const v = value === undefined || value === null ? fallback : value;
  return JSON.stringify(v);
}

function draftStatus(): 'draft' {
  return 'draft';
}

/**
 * Create `programmatic_pages` + `competitor_pages` + indexes idempotently;
 * ensure `_schema_version`; record version 3. Safe to run repeatedly.
 */
export async function migrateSeoPages(db: SeoPagesDatabase): Promise<void> {
  await db.execute({
    sql: `
      CREATE TABLE IF NOT EXISTS _schema_version (
        version INTEGER PRIMARY KEY,
        description TEXT NOT NULL,
        applied_at TEXT NOT NULL
      )
    `,
    args: [],
  });

  await db.batch(schemaStatements(SEO_PAGES_SCHEMA_SQL), 'write');

  await db.execute({
    sql: SCHEMA_VERSION_SQL,
    args: [SEO_PAGES_SCHEMA_VERSION, SCHEMA_VERSION_DESCRIPTION, new Date().toISOString()],
  });
}

/** `INSERT ... ON CONFLICT(id) DO UPDATE` no-op for `status`; never auto-publish; never clobber human edits. */
const PROGRAMMATIC_UPSERT_SQL = `
INSERT INTO programmatic_pages (
  id, slug, title, category, keyword, audience,
  authored_sections_json, unique_data_json, faqs_json, sources_json, meta_json,
  status, word_count, created_at, updated_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
  status = programmatic_pages.status
`;

const COMPETITOR_UPSERT_SQL = `
INSERT INTO competitor_pages (
  id, slug, competitor_name, domain, category, summary,
  authored_sections_json, facts_json, comparison_json, faqs_json, sources_json,
  status, word_count, created_at, updated_at
) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
ON CONFLICT(id) DO UPDATE SET
  status = competitor_pages.status
`;

/**
 * Import committed draft seeds. Inserts `status:'draft'` only; never `published`.
 * `ON CONFLICT(id) DO UPDATE` upsert keeps existing `status`; does not flip `draft`→`published`;
 * does not clobber human edits; `created_at`/`word_count` preserved. Parameterized `?`; `db.batch(..., 'write')`.
 */
export async function importSeedData(
  db: SeoPagesDatabase,
  input: { keywords: SeoKeywordSeed[]; competitors: SeoCompetitorSeed[] },
): Promise<void> {
  await migrateSeoPages(db);

  const nowIso = new Date().toISOString();
  const keywords = Array.isArray(input.keywords) ? input.keywords : [];
  const competitors = Array.isArray(input.competitors) ? input.competitors : [];

  const statements: InStatement[] = [];

  for (const kw of keywords) {
    const id = String(kw.id ?? '');
    if (id === '') continue;
    const createdAt = kw.created_at ?? kw.createdAt ?? nowIso;
    const updatedAt = kw.updated_at ?? kw.updatedAt ?? createdAt;
    const wordCount = nonnegativeInteger(kw.word_count ?? kw.wordCount ?? 0);
    statements.push({
      sql: PROGRAMMATIC_UPSERT_SQL,
      args: [
        id,
        String(kw.slug ?? ''),
        String(kw.title ?? ''),
        String(kw.category ?? ''),
        String(kw.keyword ?? ''),
        stringOrNull(kw.audience),
        jsonRequired(kw.authoredSections, []),
        jsonOrNull(kw.uniqueData),
        jsonOrNull(kw.faqs),
        jsonOrNull(kw.sources),
        jsonOrNull(kw.meta),
        draftStatus(),
        wordCount,
        createdAt,
        updatedAt,
      ],
    });
  }

  for (const c of competitors) {
    const id = String(c.id ?? '');
    if (id === '') continue;
    const createdAt = c.created_at ?? c.createdAt ?? nowIso;
    const updatedAt = c.updated_at ?? c.updatedAt ?? createdAt;
    const wordCount = nonnegativeInteger(c.word_count ?? c.wordCount ?? 0);
    statements.push({
      sql: COMPETITOR_UPSERT_SQL,
      args: [
        id,
        String(c.slug ?? ''),
        String(c.competitorName ?? ''),
        String(c.domain ?? ''),
        String(c.category ?? ''),
        String(c.summary ?? ''),
        jsonRequired(c.authoredSections, []),
        jsonRequired(c.facts, []),
        jsonOrNull(c.comparison),
        jsonOrNull(c.faqs),
        jsonOrNull(c.sources),
        draftStatus(),
        wordCount,
        createdAt,
        updatedAt,
      ],
    });
  }

  if (statements.length === 0) return;
  await db.batch(statements, 'write');
}
