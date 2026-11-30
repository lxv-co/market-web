/**
 * `src/server/seo-pages-api.ts` — public + admin JSON API for SEO pages.
 *
 * Reads `programmatic_pages` + `competitor_pages` (LibSQL, parameterized `?`
 * bindings only; tables created by `migrateSeoPages`). **Recompute at read**:
 * the Task-2 publishing gate (`isPublishedProgrammatic` / `isPublishedCompetitor`
 * / `isPublishedAlternatives`) is re-evaluated against freshly loaded rows;
 * stored `status`/`word_count` are never trusted on their own. **Drafts are
 * never exposed publicly**; unsubstantiated facts/sources are filtered out of
 * public output. No self-serving `Review`; no unpriced `Product`; no
 * `"Substantiate before publishing"`.
 *
 * Public (published + gated or `{error}` 404):
 *  - `GET /api/seo/guides/:slug`
 *  - `GET /api/seo/vs/:competitor`
 *  - `GET /api/seo/alternatives/:competitor`  (1-v-many, same `category`,
 *    ≥ {@link ALTERNATIVES_MIN_COMPETITORS} published members, total rendered
 *    ≥ {@link MIN_WORDS}; not emitted from a single `/vs/` row)
 *
 * Admin-only draft preview (no publication gate; `{error}` 401 unauthenticated,
 * `{error}` 404 missing; `Authorization: Bearer <ADMIN_API_TOKEN>`,
 * constant-time `timingSafeEqual`, reused `adminBearerAuthMiddleware`):
 *  - `GET /api/admin/seo/guides/:slug`
 *  - `GET /api/admin/seo/vs/:competitor`
 *  - `GET /api/admin/seo/alternatives/:competitor`
 */

import { Hono } from 'hono';
import type { Context, MiddlewareHandler } from 'hono';
import type { TimingVariables } from 'hono/timing';
import { sanitizeField } from './lead-service';
import { getLibsqlClient } from './libsql-i18n';
import type { SeoPagesDatabase } from './seo-pages-migration';
import {
  isPublishedAlternatives,
  isPublishedCompetitor,
  isPublishedProgrammatic,
  substantiatedFacts,
  type AuthoredSection,
  type CompetitorAlternatives,
  type CompetitorPage,
  type Faq,
  type ProgrammaticPage,
  type SeoFact,
  type SeoSource,
  type SeoStatus,
} from './seo-pages';

// ─────────────────────────────────────────────────────────────────────────────
// types
// ─────────────────────────────────────────────────────────────────────────────

/** Hono app shape used by `createEnterpriseHonoApp`. */
export type SeoPagesApp = Hono<{ Variables: TimingVariables }>;

/** Admin auth middleware (reused `adminBearerAuthMiddleware`). */
export type SeoPagesAdminAuth = MiddlewareHandler<{ Variables: TimingVariables }>;

/** Returns a LibSQL client. Production: `getLibsqlClient`. */
export type SeoPagesDatabaseProvider = () => SeoPagesDatabase;

/** Raw LibSQL row. */
type DbRow = Record<string, unknown>;

// ─────────────────────────────────────────────────────────────────────────────
// small safe parsers (no `any`; tolerate malformed rows → gate rejects)
// ─────────────────────────────────────────────────────────────────────────────

function str(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function toInt(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    if (Number.isFinite(n)) return Math.max(0, Math.floor(n));
  }
  return 0;
}

function toStatus(value: unknown): SeoStatus {
  return value === 'published' ? 'published' : 'draft';
}

function parseJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function parseArray<T>(value: unknown): T[] {
  const parsed = parseJson<T[]>(value, []);
  return Array.isArray(parsed) ? parsed : [];
}

function parseOptionalObject(value: unknown): Record<string, unknown> | undefined {
  if (value === null || value === undefined) return undefined;
  const parsed = parseJson<unknown>(value, undefined);
  if (parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)) {
    return parsed as Record<string, unknown>;
  }
  return undefined;
}

/** `true` only for `substantiated:true` + non-empty `sourceUrl`. */
function isSubstantiatedEntry(entry: { substantiated: boolean; sourceUrl: string }): boolean {
  return entry.substantiated === true && typeof entry.sourceUrl === 'string' && entry.sourceUrl.trim() !== '';
}

// ─────────────────────────────────────────────────────────────────────────────
// row → domain object
// ─────────────────────────────────────────────────────────────────────────────

function rowToProgrammatic(row: DbRow): ProgrammaticPage {
  const page: ProgrammaticPage = {
    id: str(row['id']),
    slug: str(row['slug']),
    title: str(row['title']),
    category: str(row['category']),
    keyword: str(row['keyword']),
    authoredSections: parseArray<AuthoredSection>(row['authored_sections_json']),
    status: toStatus(row['status']),
    wordCount: toInt(row['word_count']),
    createdAt: str(row['created_at']),
    updatedAt: str(row['updated_at']),
  };
  const audience = row['audience'];
  if (typeof audience === 'string' && audience !== '') page.audience = audience;
  const uniqueData = parseOptionalObject(row['unique_data_json']);
  if (uniqueData !== undefined) page.uniqueData = uniqueData;
  page.faqs = parseArray<Faq>(row['faqs_json']);
  page.sources = parseArray<SeoSource>(row['sources_json']);
  const meta = parseOptionalObject(row['meta_json']);
  if (meta !== undefined) page.meta = meta;
  return page;
}

function rowToCompetitor(row: DbRow): CompetitorPage {
  const page: CompetitorPage = {
    id: str(row['id']),
    slug: str(row['slug']),
    competitorName: str(row['competitor_name']),
    domain: str(row['domain']),
    category: str(row['category']),
    summary: str(row['summary']),
    authoredSections: parseArray<AuthoredSection>(row['authored_sections_json']),
    facts: parseArray<SeoFact>(row['facts_json']),
    status: toStatus(row['status']),
    wordCount: toInt(row['word_count']),
    createdAt: str(row['created_at']),
    updatedAt: str(row['updated_at']),
  };
  const comparison = parseOptionalObject(row['comparison_json']);
  if (comparison !== undefined) page.comparison = comparison;
  page.faqs = parseArray<Faq>(row['faqs_json']);
  page.sources = parseArray<SeoSource>(row['sources_json']);
  return page;
}

// ─────────────────────────────────────────────────────────────────────────────
// public output shaping (filter unsubstantiated; no JSON-LD; no Review/Product)
// ─────────────────────────────────────────────────────────────────────────────

function filterSources(sources: SeoSource[] | undefined): SeoSource[] {
  return (sources ?? []).filter(isSubstantiatedEntry).map((s) => ({ ...s }));
}

function filterFaqs(faqs: Faq[] | undefined): Faq[] {
  return (faqs ?? []).map((faq) => {
    const out: Faq = { q: faq.q, a: faq.a };
    const sources = filterSources(faq.sources);
    if (sources.length > 0) out.sources = sources;
    return out;
  });
}

function toPublicProgrammatic(p: ProgrammaticPage): ProgrammaticPage {
  return { ...p, faqs: filterFaqs(p.faqs), sources: filterSources(p.sources) };
}

function toPublicCompetitor(c: CompetitorPage): CompetitorPage {
  return {
    ...c,
    facts: substantiatedFacts(c.facts),
    faqs: filterFaqs(c.faqs),
    sources: filterSources(c.sources),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// LibSQL reads (parameterized `?`; recompute at read; drafts excluded publicly)
// ─────────────────────────────────────────────────────────────────────────────

async function findProgrammaticBySlug(db: SeoPagesDatabase, slug: string): Promise<ProgrammaticPage | undefined> {
  if (slug === '') return undefined;
  const result = await db.execute({
    sql: 'SELECT * FROM programmatic_pages WHERE slug = ? LIMIT 1',
    args: [slug],
  });
  const row = result.rows[0] as DbRow | undefined;
  return row === undefined ? undefined : rowToProgrammatic(row);
}

async function findCompetitorBySlug(db: SeoPagesDatabase, slug: string): Promise<CompetitorPage | undefined> {
  if (slug === '') return undefined;
  const result = await db.execute({
    sql: 'SELECT * FROM competitor_pages WHERE slug = ? LIMIT 1',
    args: [slug],
  });
  const row = result.rows[0] as DbRow | undefined;
  return row === undefined ? undefined : rowToCompetitor(row);
}

async function listCompetitors(db: SeoPagesDatabase): Promise<CompetitorPage[]> {
  const result = await db.execute({ sql: 'SELECT * FROM competitor_pages', args: [] });
  return result.rows.map((row) => rowToCompetitor(row as DbRow));
}

/** `:competitor` key match (slug; case-insensitive). */
function slugMatches(pageSlug: string, key: string): boolean {
  return pageSlug.toLowerCase() === key.toLowerCase();
}

/** Same-category competitor members for a 1-v-many roundup. */
function sameCategoryMembers(all: CompetitorPage[], category: string, publishedOnly: boolean): CompetitorPage[] {
  const cat = category.trim();
  return all
    .filter((m) => m.category.trim() === cat)
    .filter((m) => (publishedOnly ? isPublishedCompetitor(m) : true));
}

/**
 * Build `CompetitorAlternatives`. `anchorKey` = `:competitor`. Anchor page
 * must exist. `publishedOnly` → members must each `isPublishedCompetitor`.
 */
async function buildAlternatives(
  db: SeoPagesDatabase,
  anchorKey: string,
  publishedOnly: boolean,
): Promise<CompetitorAlternatives | undefined> {
  if (anchorKey === '') return undefined;
  const all = await listCompetitors(db);
  const anchorPage = all.find((m) => slugMatches(m.slug, anchorKey));
  if (anchorPage === undefined) return undefined;
  const members = sameCategoryMembers(all, anchorPage.category, publishedOnly);
  return { category: anchorPage.category, anchor: anchorKey, members };
}

// ─────────────────────────────────────────────────────────────────────────────
// 404 + param helpers
// ─────────────────────────────────────────────────────────────────────────────

const NOT_FOUND = { error: 'SEO page not found.' } as const;

function notFound(): { error: string } {
  return { ...NOT_FOUND };
}

function slugParam(c: Context, name: string): string {
  return sanitizeField(c.req.param(name), 200);
}

// ─────────────────────────────────────────────────────────────────────────────
// route registration
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Register public `/api/seo/*` + admin `/api/admin/seo/*` routes.
 * `adminAuth` = reused `adminBearerAuthMiddleware`. `getDb` defaults to
 * `getLibsqlClient`. Call before the `/api/*` 404 fallthrough.
 */
export function registerSeoPagesRoutes(
  app: SeoPagesApp,
  adminAuth: SeoPagesAdminAuth,
  getDb: SeoPagesDatabaseProvider = getLibsqlClient,
): void {
  // ── public: published + recomputed-gated only ──────────────────────────────

  app.get('/api/seo/guides/:slug', async (c) => {
    const slug = slugParam(c, 'slug');
    const page = await findProgrammaticBySlug(getDb(), slug);
    if (page === undefined || !isPublishedProgrammatic(page)) return c.json(notFound(), 404);
    return c.json(toPublicProgrammatic(page));
  });

  app.get('/api/seo/vs/:competitor', async (c) => {
    const key = slugParam(c, 'competitor');
    const page = await findCompetitorBySlug(getDb(), key);
    if (page === undefined || !isPublishedCompetitor(page)) return c.json(notFound(), 404);
    return c.json(toPublicCompetitor(page));
  });

  app.get('/api/seo/alternatives/:competitor', async (c) => {
    const key = slugParam(c, 'competitor');
    const alts = await buildAlternatives(getDb(), key, true);
    if (alts === undefined || !isPublishedAlternatives(alts.members)) return c.json(notFound(), 404);
    return c.json({
      category: alts.category,
      anchor: alts.anchor,
      members: alts.members.map(toPublicCompetitor),
    });
  });

  // ── admin-only draft preview (no publication gate) ─────────────────────────

  app.use('/api/admin/seo/*', adminAuth);

  app.get('/api/admin/seo/guides/:slug', async (c) => {
    const slug = slugParam(c, 'slug');
    const page = await findProgrammaticBySlug(getDb(), slug);
    if (page === undefined) return c.json(notFound(), 404);
    return c.json(page);
  });

  app.get('/api/admin/seo/vs/:competitor', async (c) => {
    const key = slugParam(c, 'competitor');
    const page = await findCompetitorBySlug(getDb(), key);
    if (page === undefined) return c.json(notFound(), 404);
    return c.json(page);
  });

  app.get('/api/admin/seo/alternatives/:competitor', async (c) => {
    const key = slugParam(c, 'competitor');
    const alts = await buildAlternatives(getDb(), key, false);
    if (alts === undefined) return c.json(notFound(), 404);
    return c.json({ category: alts.category, anchor: alts.anchor, members: alts.members });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// standalone sub-app (optional reuse)
// ─────────────────────────────────────────────────────────────────────────────

/** Build a standalone Hono sub-app with SEO routes (mount via `app.route`). */
export function createSeoPagesRoutes(
  adminAuth: SeoPagesAdminAuth,
  getDb: SeoPagesDatabaseProvider = getLibsqlClient,
): SeoPagesApp {
  const app = new Hono<{ Variables: TimingVariables }>();
  registerSeoPagesRoutes(app, adminAuth, getDb);
  return app;
}
