import { createAdaptorServer, type ServerType } from '@hono/node-server';
import { Hono, type Context } from 'hono';
import { compress } from 'hono/compress';
import { etag } from 'hono/etag';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';
import { secureHeaders } from 'hono/secure-headers';
import { timeout } from 'hono/timeout';
import { timing, wrapTime, type TimingVariables } from 'hono/timing';
import { trimTrailingSlash } from 'hono/trailing-slash';
import { timingSafeEqual } from 'node:crypto';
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
  getLocalizedBundle,
  listAvailableLocales,
  listContactInquiries,
  syncLibsqlReplica,
  updateContactInquiryStatus,
  type InquiryStatus,
} from './libsql-i18n';

const SITEMAP_PATHS = [
  '/',
  '/platform',
  '/pricing',
  '/compute',
  '/power',
  '/defense',
  '/materials',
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

const SITEMAP_LASTMOD = '2026-12-13';

const SITEMAP_IMAGE_MAP: Record<string, { file: string; title: string }[]> = {
  '/': [
    {
      file: '/src/assets/images/hero_sovereign_architecture_1795349681508-1376w.webp',
      title: 'LXV Inc. (Λ Ξ V) Autonomous Infrastructure & Compute Node',
    },
    {
      file: '/src/assets/images/bento_local_inference_1795349680667-1376w.webp',
      title: 'Direct Liquid Cooling & Thermal Handoff Assembly',
    },
    {
      file: '/src/assets/images/enterprise_vault_studio_1795357996046-1376w.webp',
      title: 'Calgary Executive Briefing & Technical Diligence Studio',
    },
  ],
  '/compute': [
    {
      file: '/src/assets/images/bento_local_inference_1795349680667-1376w.webp',
      title: 'Canadian Bare-Metal Compute Custody & $0/TB Outbound Egress',
    },
  ],
  '/power': [
    {
      file: '/src/assets/images/hero_sovereign_architecture_1795349681508-1376w.webp',
      title: 'Behind-the-Meter Baseload Power Pads',
    },
  ],
  '/l/architecture': [
    {
      file: '/src/assets/images/hero_sovereign_architecture_1795349681508-1376w.webp',
      title: 'LXV Inc. (Λ Ξ V) Closed-Loop Corridor Topology',
    },
    {
      file: '/src/assets/images/bento_local_inference_1795349680667-1376w.webp',
      title: 'Direct Liquid Cooling & Canadian Inference Node',
    },
  ],
  '/l/benchmarks': [
    {
      file: '/src/assets/images/enterprise_vault_studio_1795357996046-1376w.webp',
      title: 'Calgary Technical Diligence & Pilot Verification Studio',
    },
  ],
};

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function isAllowedPublicHost(rawHost: string): boolean {
  const hostNoPort = rawHost.split(':')[0]?.toLowerCase() ?? '';
  return (
    hostNoPort === 'lxv.app' ||
    hostNoPort === 'www.lxv.app' ||
    hostNoPort.endsWith('.run.app')
  );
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
  if (!hostHeader || !isAllowedPublicHost(hostHeader)) {
    return 'https://lxv.app';
  }
  const proto = c.req.header('x-forwarded-proto') === 'https' ? 'https' : 'http';
  return `${proto}://${hostHeader}`;
}

const adminBearerAuthMiddleware = createMiddleware<{ Variables: TimingVariables }>(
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

export function createEnterpriseHonoApp(): Hono<{ Variables: TimingVariables }> {
  const app = new Hono<{ Variables: TimingVariables }>();

  app.use('*', compress());
  app.use('*', trimTrailingSlash({ alwaysRedirect: true }));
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
      'Disallow: /assets/aistudio/',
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

  app.get('/sitemap.xml', (c) => {
    const origin = resolvePublicOrigin(c);
    const lines: string[] = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ];

    for (const path of SITEMAP_PATHS) {
      const loc = `${origin}${path}`;
      const isPillar =
        path === '/platform' ||
        path === '/pricing' ||
        path === '/compute' ||
        path === '/power' ||
        path === '/defense' ||
        path === '/materials';
      const priority = path === '/' ? '1.0' : isPillar ? '0.9' : path.startsWith('/l/') ? '0.8' : '0.6';
      lines.push('  <url>');
      lines.push(`    <loc>${escapeXml(loc)}</loc>`);
      lines.push(`    <lastmod>${SITEMAP_LASTMOD}</lastmod>`);
      lines.push('    <changefreq>weekly</changefreq>');
      lines.push(`    <priority>${priority}</priority>`);
      for (const locale of SUPPORTED_LOCALES) {
        const href = locale.code === 'en' ? loc : `${loc}${loc.includes('?') ? '&' : '?'}lang=${locale.code}`;
        lines.push(
          `    <xhtml:link rel="alternate" hreflang="${escapeXml(locale.hreflang)}" href="${escapeXml(href)}" />`,
        );
      }
      lines.push(`    <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(loc)}" />`);

      const images = SITEMAP_IMAGE_MAP[path] ?? [];
      for (const img of images) {
        lines.push('    <image:image>');
        lines.push(`      <image:loc>${escapeXml(`${origin}${img.file}`)}</image:loc>`);
        lines.push(`      <image:title>${escapeXml(img.title)}</image:title>`);
        lines.push('    </image:image>');
      }

      lines.push('  </url>');
    }

    lines.push('</urlset>');
    c.header('Content-Type', 'application/xml; charset=utf-8');
    c.header('Cache-Control', 'public, max-age=600');
    return c.body(lines.join('\n'));
  });

  app.get('/sitemap.txt', (c) => {
    const origin = resolvePublicOrigin(c);
    const urls = SITEMAP_PATHS.map((path) => `${origin}${path}`);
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
