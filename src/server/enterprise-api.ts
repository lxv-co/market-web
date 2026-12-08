import { createAdaptorServer, type ServerType } from '@hono/node-server';
import { Hono, type Context } from 'hono';
import { etag } from 'hono/etag';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { timeout } from 'hono/timeout';
import { timing, wrapTime, type TimingVariables } from 'hono/timing';
import { timingSafeEqual } from 'node:crypto';
import type { Client } from '@libsql/client';
import { normalizeLocale, SUPPORTED_LOCALES } from '../app/core/default-i18n.data';
import {
  createLeadHonoRoutes,
  hasUsableKey,
  sanitizeField,
  validateWebhookUrl,
} from './lead-service';
import {
  checkLibsqlHealth,
  getInquiryMetrics,
  getLibsqlClient,
  getLocalizedBundle,
  listAvailableLocales,
  listContactInquiries,
  syncLibsqlReplica,
  updateContactInquiryStatus,
  type InquiryStatus,
} from './libsql-i18n';
import { registerSeoPagesRoutes } from './seo-pages-api';
import { registerBlogPostsRoutes } from './blog-posts-api';
import type { SeoPagesDatabase } from './seo-pages-migration';
import {
  isPublishedAlternatives,
  isPublishedCompetitor,
  isPublishedProgrammatic,
  type AuthoredSection,
  type CompetitorPage,
  type Faq,
  type ProgrammaticPage,
  type SeoFact,
  type SeoSource,
  type SeoStatus,
} from './seo-pages';

const SITEMAP_PATHS = [
  '/',
  '/l/architecture',
  '/l/benchmarks',
  '/l/lead-studio',
  '/legal/privacy',
  '/legal/terms',
  '/legal/cookies',
  '/legal/dpa',
  '/legal/accessibility',
  '/sitemap',
];

// ─────────────────────────────────────────────────────────────────────────────
// sitemap entries (existing static pages + published SEO pages from LibSQL)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * One sitemap `<url>`. `emitLangAlternates` default `true`; `false` → no
 * `?lang=` sitemap URLs + no per-locale hreflang. `translatedLocales`
 * `undefined` → every {@link SUPPORTED_LOCALES} when emitting; otherwise only
 * listed locales (body actually translated). `x-default` → English canonical
 * always. **Untranslated English-only SEO pages** (`/vs/*`, `/guides/*`,
 * `/alternatives/*`) use `emitLangAlternates:false`.
 */
export interface SitemapEntry {
  /** Clean path; no query string. */
  path: string;
  emitLangAlternates?: boolean;
  translatedLocales?: string[];
  /** ISO timestamp; `lastmod` date (`YYYY-MM-DD`); falls back to today. */
  updatedAt?: string;
}

/** Raw LibSQL row. */
type SitemapDbRow = Record<string, unknown>;

function sqlText(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function sqlInt(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.floor(value));
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    if (Number.isFinite(n)) return Math.max(0, Math.floor(n));
  }
  return 0;
}

function sqlJson<T>(value: unknown, fallback: T): T {
  if (typeof value !== 'string' || value.trim() === '') return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function sqlStatus(value: unknown): SeoStatus {
  return value === 'published' ? 'published' : 'draft';
}

function sitemapRowToProgrammatic(row: SitemapDbRow): ProgrammaticPage {
  const page: ProgrammaticPage = {
    id: sqlText(row['id']),
    slug: sqlText(row['slug']),
    title: sqlText(row['title']),
    category: sqlText(row['category']),
    keyword: sqlText(row['keyword']),
    authoredSections: sqlJson<AuthoredSection[]>(row['authored_sections_json'], []),
    status: sqlStatus(row['status']),
    wordCount: sqlInt(row['word_count']),
    createdAt: sqlText(row['created_at']),
    updatedAt: sqlText(row['updated_at']),
  };
  const audience = row['audience'];
  if (typeof audience === 'string' && audience !== '') page.audience = audience;
  const faqs = sqlJson<Faq[] | undefined>(row['faqs_json'], undefined);
  if (Array.isArray(faqs)) page.faqs = faqs;
  const sources = sqlJson<SeoSource[] | undefined>(row['sources_json'], undefined);
  if (Array.isArray(sources)) page.sources = sources;
  const meta = sqlJson<Record<string, unknown> | undefined>(row['meta_json'], undefined);
  if (meta !== null && typeof meta === 'object' && !Array.isArray(meta)) page.meta = meta;
  return page;
}

function sitemapRowToCompetitor(row: SitemapDbRow): CompetitorPage {
  const page: CompetitorPage = {
    id: sqlText(row['id']),
    slug: sqlText(row['slug']),
    competitorName: sqlText(row['competitor_name']),
    domain: sqlText(row['domain']),
    category: sqlText(row['category']),
    summary: sqlText(row['summary']),
    authoredSections: sqlJson<AuthoredSection[]>(row['authored_sections_json'], []),
    facts: sqlJson<SeoFact[]>(row['facts_json'], []),
    status: sqlStatus(row['status']),
    wordCount: sqlInt(row['word_count']),
    createdAt: sqlText(row['created_at']),
    updatedAt: sqlText(row['updated_at']),
  };
  const faqs = sqlJson<Faq[] | undefined>(row['faqs_json'], undefined);
  if (Array.isArray(faqs)) page.faqs = faqs;
  const sources = sqlJson<SeoSource[] | undefined>(row['sources_json'], undefined);
  if (Array.isArray(sources)) page.sources = sources;
  return page;
}

async function listSitemapProgrammaticPages(db: SeoPagesDatabase): Promise<ProgrammaticPage[]> {
  try {
    const result = await db.execute({ sql: 'SELECT * FROM programmatic_pages', args: [] });
    return result.rows.map((row) => sitemapRowToProgrammatic(row as SitemapDbRow));
  } catch {
    return []; // table missing / DB unavailable → no SEO pages in sitemap
  }
}

async function listSitemapCompetitorPages(db: SeoPagesDatabase): Promise<CompetitorPage[]> {
  try {
    const result = await db.execute({ sql: 'SELECT * FROM competitor_pages', args: [] });
    return result.rows.map((row) => sitemapRowToCompetitor(row as SitemapDbRow));
  } catch {
    return []; // table missing / DB unavailable → no SEO pages in sitemap
  }
}

/**
 * Published SEO pages → `/guides/:slug`, `/vs/:slug`, `/alternatives/:anchor`.
 * Recomputes the Task-2 publishing gate (`isPublished*`); **no drafts**.
 * **Untranslated English-only**: `emitLangAlternates:false` + `x-default`.
 */
async function listPublishedSeoSitemapEntries(db: SeoPagesDatabase): Promise<SitemapEntry[]> {
  const entries: SitemapEntry[] = [];

  const guides = await listSitemapProgrammaticPages(db);
  for (const page of guides) {
    if (page.slug === '' || !isPublishedProgrammatic(page)) continue; // no drafts / gate-failing
    entries.push({
      path: `/guides/${page.slug}`,
      emitLangAlternates: false,
      translatedLocales: ['en'],
      updatedAt: page.updatedAt,
    });
  }

  const competitors = await listSitemapCompetitorPages(db);
  const publishedCompetitors = competitors.filter((c) => c.slug !== '' && isPublishedCompetitor(c));

  for (const page of publishedCompetitors) {
    entries.push({
      path: `/vs/${page.slug}`,
      emitLangAlternates: false,
      translatedLocales: ['en'],
      updatedAt: page.updatedAt,
    });
  }

  // `/alternatives/:anchor` 1-v-many roundups; anchor must itself be published; no drafts.
  const seenAnchors = new Set<string>();
  for (const anchor of publishedCompetitors) {
    const key = anchor.slug.toLowerCase();
    if (seenAnchors.has(key)) continue;
    const category = anchor.category.trim();
    const members = publishedCompetitors.filter((m) => m.category.trim() === category);
    if (!isPublishedAlternatives(members)) continue; // no single-/vs emission
    seenAnchors.add(key);
    entries.push({
      path: `/alternatives/${anchor.slug}`,
      emitLangAlternates: false,
      translatedLocales: ['en'],
      updatedAt: anchor.updatedAt,
    });
  }

  return entries;
}

/** Static `SITEMAP_PATHS` + published LibSQL SEO pages. */
async function resolveSitemapEntries(db: SeoPagesDatabase): Promise<SitemapEntry[]> {
  const staticEntries: SitemapEntry[] = SITEMAP_PATHS.map((path) => ({ path }));
  const seoEntries = await listPublishedSeoSitemapEntries(db);
  return [...staticEntries, ...seoEntries];
}

/** Locale translated? `undefined` translatedLocales → all; match code/bcp47/hreflang. */
function sitemapLocaleTranslated(
  translatedLocales: string[] | undefined,
  locale: { code: string; bcp47: string; hreflang: string },
): boolean {
  if (translatedLocales === undefined) return true;
  const keys = [locale.code, locale.bcp47, locale.hreflang].map((s) => s.toLowerCase());
  return translatedLocales.some((t) => keys.includes(t.trim().toLowerCase()));
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolvePublicOrigin(c: Context): string {
  const configured = process.env['APP_URL']?.trim();
  if (configured && configured !== 'MY_APP_URL') {
    try {
      const parsed = new URL(configured);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return `${parsed.protocol}//${parsed.host}`;
      }
    } catch {
      // Fallback
    }
  }

  const hostHeader = (c.req.header('x-forwarded-host') || c.req.header('host') || '')
    .replace(/[^\w.:-]/g, '')
    .slice(0, 128);
  if (!hostHeader || hostHeader.includes('localhost') || hostHeader.includes('127.0.0.1')) {
    return 'https://lxv.app';
  }
  const proto = c.req.header('x-forwarded-proto') === 'https' ? 'https' : 'http';
  return `${proto}://${hostHeader}`;
}

export const adminBearerAuthMiddleware = createMiddleware<{ Variables: TimingVariables }>(
  async (c, next) => {
    const expected = process.env['ADMIN_API_TOKEN']?.trim();
    if (!expected) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    const authHeader = c.req.header('authorization') ?? '';
    if (!authHeader.toLowerCase().startsWith('bearer ')) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    const provided = authHeader.slice(7).trim();
    const expectedBuf = Buffer.from(expected, 'utf8');
    const providedBuf = Buffer.from(provided, 'utf8');
    if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    await next();
    return;
  },
);

const apiObservabilityMiddleware = createMiddleware<{ Variables: TimingVariables }>(
  async (c, next) => {
    const started = performance.now();
    await next();
    const status = c.res.status;
    const method = c.req.method;
    if (status >= 500 || method === 'POST' || method === 'PATCH' || method === 'DELETE') {
      const durationMs = Math.round((performance.now() - started) * 100) / 100;
      const logFn = status >= 500 ? console.error : console.info;
      logFn(
        JSON.stringify({
          event: 'api_audit',
          method,
          path: c.req.path,
          status,
          durationMs,
        }),
      );
    }
  },
);

/** Optional construction overrides (e.g. inject a LibSQL client for SEO pages). */
export interface CreateEnterpriseHonoAppOptions {
  /** LibSQL client backing `/api/seo/*` + `/api/admin/seo/*`; default `getLibsqlClient`. */
  seoPagesDb?: SeoPagesDatabase;

  /** LibSQL client backing `/api/blog/*` + `/api/admin/blog/*`; default `getLibsqlClient`. */
  blogPostsDb?: Client;
}

export function createEnterpriseHonoApp(
  options: CreateEnterpriseHonoAppOptions = {},
): Hono<{ Variables: TimingVariables }> {
  const app = new Hono<{ Variables: TimingVariables }>();

  app.use('*', timing({ totalDescription: 'Total Edge Response' }));
  app.use(
    '*',
    secureHeaders({
      overwrite: false,
      xFrameOptions: false,
      strictTransportSecurity: false,
      crossOriginOpenerPolicy: false,
      crossOriginResourcePolicy: false,
    }),
  );

  app.use(
    '/api/*',
    timeout(15_000, () => new HTTPException(504, { message: 'API request timeout exceeded.' })),
    apiObservabilityMiddleware,
  );

  // LibSQL provider for SEO pages + sitemap (`options.seoPagesDb` override for tests).
  const seoPagesDbProvider = (): SeoPagesDatabase => options.seoPagesDb ?? getLibsqlClient();

  // LibSQL provider for blog posts (`options.blogPostsDb` override for tests).
  const blogPagesDbProvider = (): Client => options.blogPostsDb ?? getLibsqlClient();

  app.use('/robots.txt', etag({ weak: true }));
  app.use('/sitemap.xml', etag({ weak: true }));
  app.use('/sitemap.txt', etag({ weak: true }));
  app.use('/api/locales', etag());
  app.use('/api/i18n/*', etag());

  app.onError((err, c) => {
    if (err instanceof HTTPException) {
      if (c.req.path.startsWith('/api/')) {
        return c.json({ error: err.message }, err.status);
      }
      return err.getResponse();
    }
    console.error('Unhandled Hono server error:', err);
    if (c.req.path.startsWith('/api/')) {
      return c.json({ error: 'Internal server error.' }, 500);
    }
    return c.text('Internal Server Error', 500);
  });

  app.get('/robots.txt', (c) => {
    const origin = resolvePublicOrigin(c);
    const body = [
      'User-agent: *',
      'Allow: /',
      'Allow: /l/',
      'Allow: /legal/',
      'Allow: /sitemap',
      'Disallow: /api/',
      '',
      'User-agent: GPTBot',
      'Allow: /',
      '',
      'User-agent: ClaudeBot',
      'Allow: /',
      '',
      'User-agent: Google-Extended',
      'Allow: /',
      '',
      `Sitemap: ${origin}/sitemap.xml`,
      `Sitemap: ${origin}/sitemap.txt`,
    ].join('\n');

    c.header('Content-Type', 'text/plain; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=3600');
    return c.body(body);
  });

  app.get('/sitemap.xml', async (c) => {
    const origin = resolvePublicOrigin(c);
    const lastMod = new Date().toISOString().slice(0, 10);
    const entries = await resolveSitemapEntries(seoPagesDbProvider());
    const lines: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ];

    for (const entry of entries) {
      const path = entry.path;
      const loc = `${origin}${path}`;
      const priority = path === '/' ? '1.0' : path.startsWith('/l/') ? '0.9' : '0.6';
      const entryLastMod =
        typeof entry.updatedAt === 'string' && entry.updatedAt.length >= 10
          ? entry.updatedAt.slice(0, 10)
          : lastMod;
      lines.push('  <url>');
      lines.push(`    <loc>${escapeXml(loc)}</loc>`);
      lines.push(`    <lastmod>${escapeXml(entryLastMod)}</lastmod>`);
      lines.push('    <changefreq>weekly</changefreq>');
      lines.push(`    <priority>${priority}</priority>`);
      // Untranslated English-only SEO pages: no `?lang=` sitemap URLs + no per-locale hreflang;
      // per-locale hreflang ONLY when body actually translated; `x-default` → English canonical.
      const emitLangAlternates = entry.emitLangAlternates !== false;
      if (emitLangAlternates) {
        for (const locale of SUPPORTED_LOCALES) {
          if (!sitemapLocaleTranslated(entry.translatedLocales, locale)) continue;
          const href = `${loc}${loc.includes('?') ? '&' : '?'}lang=${locale.code}`;
          lines.push(
            `    <xhtml:link rel="alternate" hreflang="${escapeXml(locale.hreflang)}" href="${escapeXml(href)}" />`,
          );
        }
      }
      // `x-default` → English canonical (clean, no query)
      lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(loc)}" />`);

      if (path === '/' || path === '/l/architecture') {
        const imgUrl = `${origin}/src/assets/images/hero_sovereign_architecture_1795349681508.jpg`;
        const imgTitle = escapeXml('LXV Inc. (Λ Ξ V) Autonomous Infrastructure & Compute Node');
        lines.push('    <image:image>');
        lines.push(`      <image:loc>${escapeXml(imgUrl)}</image:loc>`);
        lines.push(`      <image:title>${imgTitle}</image:title>`);
        lines.push('    </image:image>');
      }

      lines.push('  </url>');
    }

    lines.push('</urlset>');
    c.header('Content-Type', 'application/xml; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=600');
    return c.body(lines.join('\n'));
  });

  app.get('/sitemap.txt', async (c) => {
    const origin = resolvePublicOrigin(c);
    const entries = await resolveSitemapEntries(seoPagesDbProvider());
    // one clean URL per line; no `?lang=`; `x-default`→English canonical equivalent
    const urls = entries.map((entry) => `${origin}${entry.path}`);
    c.header('Content-Type', 'text/plain; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=600');
    return c.body(urls.join('\n'));
  });

  app.get('/api/health', async (c) => {
    const libsql = await wrapTime(c, 'libsql', checkLibsqlHealth(), 'LibSQL Health');
    const webhookConfigured = validateWebhookUrl(process.env['LEAD_WEBHOOK_URL']).valid;
    c.header('Cache-Control', 'no-store');
    return c.json(
      {
        ok: libsql.connected,
        status: libsql.connected ? 'healthy' : 'degraded',
        uptimeSeconds: Math.round(process.uptime()),
        libsql,
        webhook: {
          configured: webhookConfigured,
        },
        providers: {
          openai: hasUsableKey(process.env['OPENAI_API_KEY']),
          anthropic: hasUsableKey(process.env['ANTHROPIC_API_KEY']),
          gemini: hasUsableKey(process.env['GEMINI_API_KEY']),
        },
      },
      libsql.connected ? 200 : 503,
    );
  });

  app.get('/api/locales', async (c) => {
    try {
      const locales = await wrapTime(c, 'libsql', listAvailableLocales(), 'List Locales');
      c.header('Cache-Control', 'public, max-age=300');
      return c.json({ locales });
    } catch (err) {
      console.error('Failed to list LibSQL locales:', err);
      return c.json({ locales: SUPPORTED_LOCALES });
    }
  });

  app.get('/api/i18n/:locale', async (c) => {
    const locale = normalizeLocale(c.req.param('locale'));
    try {
      const bundle = await wrapTime(
        c,
        'libsql',
        getLocalizedBundle(locale),
        `Locale Bundle (${locale})`,
      );
      c.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      return c.json({ bundle });
    } catch (err) {
      console.error('Failed to fetch LibSQL localized bundle:', err);
      return c.json({ error: 'Unable to load localized bundle.' }, 500);
    }
  });

  // Mount Hono lead submission, validation & webhook forwarding routes
  app.route('/', createLeadHonoRoutes());

  app.use('/api/admin/*', adminBearerAuthMiddleware);

  // SEO pages: public `/api/seo/*` (published + recomputed gate) +
  // admin-only `/api/admin/seo/*` draft preview (reused adminBearerAuthMiddleware).
  registerSeoPagesRoutes(app, adminBearerAuthMiddleware, seoPagesDbProvider);

  // Blog posts: public `/api/blog/*` (published + recomputed gate) +
  // admin-only `/api/admin/blog/*` draft preview (reused adminBearerAuthMiddleware).
  registerBlogPostsRoutes(app, adminBearerAuthMiddleware, blogPagesDbProvider);

  app.get('/api/admin/metrics', async (c) => {
    const rawLimit = Number(c.req.query('auditLimit') ?? 20);
    const auditLimit = Number.isFinite(rawLimit) ? rawLimit : 20;
    try {
      const metrics = await wrapTime(
        c,
        'libsql',
        getInquiryMetrics(auditLimit),
        'Inquiry Metrics',
      );
      c.header('Cache-Control', 'no-store');
      return c.json({ metrics });
    } catch (err) {
      console.error('Failed to load inquiry metrics:', err);
      return c.json({ error: 'Unable to load inquiry metrics.' }, 500);
    }
  });

  app.post('/api/admin/sync', async (c) => {
    try {
      const synced = await wrapTime(c, 'libsql', syncLibsqlReplica(), 'Replica Sync');
      return c.json({ ok: true, synced });
    } catch (err) {
      console.error('Failed to sync embedded replica:', err);
      return c.json({ error: 'Unable to synchronize replica.' }, 500);
    }
  });

  app.get('/api/admin/inquiries', async (c) => {
    const rawLimit = Number(c.req.query('limit') ?? 50);
    const limit = Number.isFinite(rawLimit) ? rawLimit : 50;
    const statusFilter = sanitizeField(c.req.query('status'), 20) || undefined;

    try {
      const inquiries = await wrapTime(
        c,
        'libsql',
        listContactInquiries(limit, statusFilter),
        'List Inquiries',
      );
      return c.json({ inquiries });
    } catch (err) {
      console.error('Failed to list inquiries:', err);
      return c.json({ error: 'Unable to load inquiries.' }, 500);
    }
  });

  app.patch('/api/admin/inquiries/:id', async (c) => {
    const id = sanitizeField(c.req.param('id'), 80);
    let body: Record<string, unknown> = {};
    try {
      body = (await c.req.json()) as Record<string, unknown>;
    } catch {
      return c.json({ error: 'Valid JSON payload is required.' }, 400);
    }

    const rawStatus = sanitizeField(body['status'], 20);
    const validStatuses: InquiryStatus[] = ['new', 'reviewed', 'scheduled', 'archived'];
    if (!id || !validStatuses.includes(rawStatus as InquiryStatus)) {
      return c.json({ error: 'Valid inquiry ID and status are required.' }, 400);
    }

    const status = rawStatus as InquiryStatus;
    try {
      const updated = await wrapTime(
        c,
        'libsql',
        updateContactInquiryStatus(id, status, 'admin-api'),
        'Update Inquiry Status',
      );
      if (!updated) {
        return c.json({ error: 'Inquiry not found.' }, 404);
      }
      return c.json({ ok: true, id, status });
    } catch (err) {
      console.error('Failed to update inquiry status:', err);
      return c.json({ error: 'Unable to update inquiry status.' }, 500);
    }
  });

  // Ensure unmatched /api/* paths always return structured JSON 404 instead of falling through to SSR
  app.all('/api/*', (c) => c.json({ error: 'API endpoint not found.' }, 404));

  return app;
}

export function createEnterpriseApiApp(): ServerType {
  const honoApp = createEnterpriseHonoApp();
  return createAdaptorServer({ fetch: honoApp.fetch });
}
