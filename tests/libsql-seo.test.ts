import { afterAll, describe, expect, test } from 'bun:test';
import { randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const tempDbDir = mkdtempSync(join(tmpdir(), 'libsql-test-'));
process.env['LIBSQL_URL'] = `file:${join(tempDbDir, 'test.db')}`;
const adminToken = process.env['ADMIN_API_TOKEN'] || randomBytes(16).toString('hex');
process.env['ADMIN_API_TOKEN'] = adminToken;

import { createEnterpriseApiApp } from '../src/server/enterprise-api';
import {
  checkLibsqlHealth,
  ensureLibsqlSchema,
  getContactInquiryStatus,
  getLocalizedBundle,
  listAvailableLocales,
  listContactInquiries,
  saveContactInquiry,
  updateContactInquiryStatus,
} from '../src/server/libsql-i18n';
import { SlidingWindowRateLimiter } from '../src/server/rate-limiter';

describe('LibSQL Edge i18n Store, Rate Limiter & Lead Capture API', () => {
  afterAll(() => {
    rmSync(tempDbDir, { recursive: true, force: true });
  });

  test('ensureLibsqlSchema seeds 4 supported enterprise locales and serves parameterized queries', async () => {
    await ensureLibsqlSchema();
    const health = await checkLibsqlHealth();
    expect(health.connected).toBe(true);
    expect(health.localesCount).toBe(4);

    const locales = await listAvailableLocales();
    expect(locales.map((l) => l.code)).toEqual(['en', 'de', 'es', 'fr']);

    const deBundle = await getLocalizedBundle('de-AT');
    expect(deBundle.locale.code).toBe('de');
    expect(deBundle.nav.contact).toBe('Kontakt');
    expect(deBundle.faq.items.length).toBeGreaterThanOrEqual(5);
  });

  test('saveContactInquiry persists extended fields and supports public status & admin lifecycle', async () => {
    const receipt = await saveContactInquiry({
      locale: 'fr',
      fullName: 'Claire Moreau',
      workEmail: 'claire@hexagrid.example',
      organization: 'Hexagrid SA',
      roleTitle: 'Directrice Technique',
      serviceScope: 'LibSQL Edge Localization & Legal Compliance',
      budgetBand: '$120k – $250k',
      timeline: 'Immediate (< 30 days)',
      needsNda: true,
      message: 'Enterprise SSR deployment with DPA.',
      leadScore: 91,
      leadIntent: 'High',
      leadSummary: 'High priority enterprise inquiry.',
      suggestedAction: 'Prepare mutual NDA and book architecture review.',
      routeUsed: 'Deterministic Script Fallback',
      consentAccepted: true,
    });

    expect(receipt.id).toStartWith('inq_');
    expect(receipt.locale).toBe('fr');
    expect(receipt.status).toBe('new');

    const statusMatch = await getContactInquiryStatus(receipt.id, 'CLAIRE@HEXAGRID.EXAMPLE');
    expect(statusMatch).not.toBeNull();
    expect(statusMatch?.timeline).toBe('Immediate (< 30 days)');
    expect(statusMatch?.needsNda).toBe(true);

    const statusMismatch = await getContactInquiryStatus(receipt.id, 'other@hexagrid.example');
    expect(statusMismatch).toBeNull();

    const updated = await updateContactInquiryStatus(receipt.id, 'scheduled');
    expect(updated).toBe(true);

    const list = await listContactInquiries(10, 'scheduled');
    expect(list.some((item) => item.id === receipt.id && item.needsNda)).toBe(true);
  });

  test('SlidingWindowRateLimiter enforces request ceiling and resets cleanly after window expires', () => {
    const limiter = new SlidingWindowRateLimiter(2, 10_000);
    const r1 = limiter.check('10.0.0.1', 1000);
    const r2 = limiter.check('10.0.0.1', 2000);
    const r3 = limiter.check('10.0.0.1', 3000);
    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSec).toBe(8);

    const r4 = limiter.check('10.0.0.1', 11_001);
    expect(r4.allowed).toBe(true);
  });

  test('Hono API validates, persists, filters honeypots, tracks audit logs, and gates admin routes', async () => {
    const server = createEnterpriseApiApp().listen(0);
    try {
      const address = server.address() as AddressInfo;
      const baseUrl = `http://127.0.0.1:${address.port}`;

      // 1. Invalid email returns 400
      const invalidEmailRes = await fetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Elena Vance',
          email: 'bad-email',
          message: 'Need enterprise rollout.',
          consentAccepted: true,
        }),
      });
      expect(invalidEmailRes.status).toBe(400);

      // 2. Missing consent returns 400
      const noConsentRes = await fetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Elena Vance',
          email: 'elena@meridian.example',
          message: 'Need enterprise rollout.',
          consentAccepted: false,
        }),
      });
      expect(noConsentRes.status).toBe(400);

      // 3. Valid lead persists cleanly with public-facing confirmation prose
      const createRes = await fetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale: 'en',
          name: 'Elena Vance',
          email: 'elena@meridian.example',
          company: 'Meridian Systems',
          roleTitle: 'VP Engineering',
          serviceScope: 'Angular SSR & Core Web Vitals Architecture',
          budget: '$120k – $250k',
          timeline: 'Immediate (< 30 days)',
          needsNda: true,
          message: 'Launching 4-locale storefront in Q2.',
          consentAccepted: true,
        }),
      });
      expect(createRes.status).toBe(201);
      const createdJson = (await createRes.json()) as {
        receipt: { id: string; status: string };
        analysis: { aiResponse: string };
      };
      expect(createdJson.receipt.id).toStartWith('inq_');
      expect(createdJson.analysis.aiResponse.toLowerCase()).not.toContain('deterministic');
      expect(createdJson.analysis.aiResponse.toLowerCase()).not.toContain('libsql');

      // 4. Honeypot returns 201 synthetic receipt without persisting to LibSQL
      const spamEmail = `bot_${Date.now()}@spam.example`;
      const honeypotRes = await fetch(`${baseUrl}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: 'Spam Bot',
          email: spamEmail,
          message: 'Automated message',
          website: 'https://spam.example',
          consentAccepted: true,
        }),
      });
      expect(honeypotRes.status).toBe(201);
      const allAfterSpam = await listContactInquiries(50);
      expect(allAfterSpam.some((item) => item.workEmail === spamEmail)).toBe(false);

      // 5. Public status lookup succeeds on matching email, 404 on wrong email
      const statusOk = await fetch(
        `${baseUrl}/api/contact/status?id=${encodeURIComponent(createdJson.receipt.id)}&email=${encodeURIComponent('ELENA@MERIDIAN.EXAMPLE')}`,
      );
      expect(statusOk.status).toBe(200);
      const statusOkJson = (await statusOk.json()) as {
        inquiry: { id: string; status: string; timeline: string; needsNda: boolean };
      };
      expect(statusOkJson.inquiry.id).toBe(createdJson.receipt.id);
      expect(statusOkJson.inquiry.status).toBe('new');
      expect(statusOkJson.inquiry.needsNda).toBe(true);

      const statusWrong = await fetch(
        `${baseUrl}/api/contact/status?id=${encodeURIComponent(createdJson.receipt.id)}&email=${encodeURIComponent('wrong@meridian.example')}`,
      );
      expect(statusWrong.status).toBe(404);

      // 6. Admin endpoints enforce bearer token and persist status updates
      const unauthAdmin = await fetch(`${baseUrl}/api/admin/inquiries`);
      expect(unauthAdmin.status).toBe(401);

      const authAdminList = await fetch(`${baseUrl}/api/admin/inquiries`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(authAdminList.status).toBe(200);
      const listJson = (await authAdminList.json()) as {
        inquiries: { id: string; workEmail: string }[];
      };
      expect(listJson.inquiries.some((item) => item.id === createdJson.receipt.id)).toBe(true);

      const patchRes = await fetch(
        `${baseUrl}/api/admin/inquiries/${encodeURIComponent(createdJson.receipt.id)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`,
          },
          body: JSON.stringify({ status: 'reviewed' }),
        },
      );
      expect(patchRes.status).toBe(200);

      const statusAfterPatch = await fetch(
        `${baseUrl}/api/contact/status?id=${encodeURIComponent(createdJson.receipt.id)}&email=${encodeURIComponent('elena@meridian.example')}`,
      );
      const patchedStatusJson = (await statusAfterPatch.json()) as {
        inquiry: { status: string };
      };
      expect(patchedStatusJson.inquiry.status).toBe('reviewed');

      // 7. Health endpoint & Hono Server-Timing observability
      const healthRes = await fetch(`${baseUrl}/api/health`);
      expect(healthRes.status).toBe(200);
      expect(healthRes.headers.get('server-timing')).toContain('libsql');
      expect(healthRes.headers.get('x-content-type-options')).toBe('nosniff');
      const healthJson = (await healthRes.json()) as {
        ok: boolean;
        status: string;
        libsql: { connected: boolean; schemaVersion: number; totalInquiries: number };
      };
      expect(healthJson.ok).toBe(true);
      expect(healthJson.status).toBe('healthy');
      expect(healthJson.libsql.schemaVersion).toBeGreaterThanOrEqual(2);
      expect(healthJson.libsql.totalInquiries).toBeGreaterThanOrEqual(1);

      // 8. ETag 304 conditional caching on localized bundle endpoint
      const i18nRes = await fetch(`${baseUrl}/api/i18n/en`);
      expect(i18nRes.status).toBe(200);
      const etagHeader = i18nRes.headers.get('etag');
      expect(etagHeader).toBeTruthy();
      if (etagHeader) {
        const notModifiedRes = await fetch(`${baseUrl}/api/i18n/en`, {
          headers: { 'If-None-Match': etagHeader },
        });
        expect(notModifiedRes.status).toBe(304);
      }

      // 9. Admin metrics endpoint returns status counts and audit trail
      const unauthMetrics = await fetch(`${baseUrl}/api/admin/metrics`);
      expect(unauthMetrics.status).toBe(401);

      const metricsRes = await fetch(`${baseUrl}/api/admin/metrics`, {
        headers: { Authorization: `Bearer ${adminToken}` },
      });
      expect(metricsRes.status).toBe(200);
      const metricsJson = (await metricsRes.json()) as {
        metrics: {
          total: number;
          byStatus: Record<string, number>;
          ndaRequestedCount: number;
          recentAuditLogs: { inquiryId: string; previousStatus: string; newStatus: string }[];
        };
      };
      expect(metricsJson.metrics.total).toBeGreaterThanOrEqual(1);
      expect(metricsJson.metrics.byStatus['reviewed']).toBeGreaterThanOrEqual(1);
      expect(
        metricsJson.metrics.recentAuditLogs.some(
          (entry) =>
            entry.inquiryId === createdJson.receipt.id &&
            entry.previousStatus === 'new' &&
            entry.newStatus === 'reviewed',
        ),
      ).toBe(true);

      // 10. Unknown API routes return JSON 404
      const notFoundRes = await fetch(`${baseUrl}/api/non-existent-endpoint`);
      expect(notFoundRes.status).toBe(404);
      const notFoundJson = (await notFoundRes.json()) as { error: string };
      expect(notFoundJson.error).toBe('API endpoint not found.');

      // 11. SEO crawler endpoints, image sitemap, and 301 trailing-slash redirect
      const robotsRes = await fetch(`${baseUrl}/robots.txt`);
      expect(robotsRes.status).toBe(200);
      const robotsTxt = await robotsRes.text();
      expect(robotsTxt).toContain('Disallow: /assets/aistudio/');
      expect(robotsTxt).toContain('Sitemap:');

      const sitemapRes = await fetch(`${baseUrl}/sitemap.xml`);
      expect(sitemapRes.status).toBe(200);
      const sitemapXml = await sitemapRes.text();
      expect(sitemapXml).toContain('bento_local_inference_1795349680667-1376w.webp');
      expect(sitemapXml).toContain('enterprise_vault_studio_1795357996046-1376w.webp');
      expect(sitemapXml).toContain('hreflang="en-CA"');
      for (const pillar of ['/platform', '/pricing', '/compute', '/power', '/defense', '/materials']) {
        expect(sitemapXml).toContain(`${pillar}</loc>`);
      }

      const slashRes = await fetch(`${baseUrl}/sitemap/`, { redirect: 'manual' });
      expect(slashRes.status).toBe(301);

      const esBundle = await getLocalizedBundle('es-ES');
      expect(esBundle.bento.heading).not.toContain('Three Pillars');
      expect(esBundle.valueProps.tabs[0]?.title).toBeTruthy();
      expect(esBundle.valueProps.tabs[0]?.title).not.toContain('Direct-to-Facility');
    } finally {
      server.close();
    }
  });
});
