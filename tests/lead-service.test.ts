import { describe, expect, test } from 'bun:test';
import { createHmac } from 'node:crypto';
import {
  createLeadHonoRoutes,
  forwardLeadToWebhook,
  validateWebhookUrl,
} from '../src/server/lead-service';
import type { ContactInquiryInput, StoredInquiryReceipt } from '../src/server/libsql-i18n';
import { SlidingWindowRateLimiter } from '../src/server/rate-limiter';

describe('Hono Lead Submission Service & LEAD_WEBHOOK_URL Forwarding', () => {
  test('validateWebhookUrl enforces SSRF protections and host allowlists', () => {
    expect(validateWebhookUrl('').valid).toBe(false);
    expect(validateWebhookUrl('ftp://hooks.example.com/lead').valid).toBe(false);
    expect(validateWebhookUrl('https://user:pass@hooks.example.com/lead').valid).toBe(false);
    expect(validateWebhookUrl('http://127.0.0.1:8080/hook').valid).toBe(false);
    expect(validateWebhookUrl('http://localhost:3001/hook').valid).toBe(false);
    expect(validateWebhookUrl('http://[::1]:8080/hook').valid).toBe(false);
    expect(validateWebhookUrl('http://169.254.169.254/latest/meta-data/').valid).toBe(false);
    expect(validateWebhookUrl('http://10.0.0.15/webhook').valid).toBe(false);
    expect(validateWebhookUrl('http://172.16.4.10/webhook').valid).toBe(false);
    expect(validateWebhookUrl('http://192.168.1.50/webhook').valid).toBe(false);
    expect(validateWebhookUrl('https://metadata.google.internal/computeMetadata/v1/').valid).toBe(false);

    const allowed = validateWebhookUrl('https://hooks.meridian.example/v1/leads', {
      allowedHosts: ['meridian.example'],
    });
    expect(allowed.valid).toBe(true);
    expect(allowed.url).toBe('https://hooks.meridian.example/v1/leads');

    const rejectedHost = validateWebhookUrl('https://hooks.untrusted.example/v1/leads', {
      allowedHosts: ['meridian.example'],
    });
    expect(rejectedHost.valid).toBe(false);
  });

  test('forwardLeadToWebhook signs payload with HMAC-SHA256 and forwards structured lead data', async () => {
    let capturedUrl = '';
    let capturedHeaders: Record<string, string> = {};
    let capturedBody = '';

    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedHeaders = Object.fromEntries(new Headers(init?.headers).entries());
      capturedBody = String(init?.body ?? '');
      return new Response(JSON.stringify({ ok: true }), { status: 202 });
    };

    const secret = 'test-webhook-signing-key';
    const result = await forwardLeadToWebhook(
      {
        event: 'lead.created',
        receipt: {
          id: 'inq_wh_1',
          locale: 'en',
          status: 'new',
          createdAt: '2026-11-26T16:00:00.000Z',
        },
        inquiry: {
          locale: 'en',
          fullName: 'Elena Vance',
          workEmail: 'elena@meridian.example',
          organization: 'Meridian Systems',
          roleTitle: 'VP Engineering',
          serviceScope: 'Angular SSR & Core Web Vitals Architecture',
          budgetBand: '$120k – $250k',
          timeline: '1–3 Months',
          needsNda: true,
          message: 'Planning SSR migration.',
          leadScore: 90,
          leadIntent: 'High',
          suggestedAction: 'Schedule call.',
        },
      },
      {
        webhookUrl: 'https://crm.meridian.example/webhooks/leads',
        webhookSecret: secret,
        allowedHosts: ['crm.meridian.example'],
        fetchImpl: mockFetch,
      },
    );

    expect(result.delivered).toBe(true);
    expect(result.status).toBe(202);
    expect(capturedUrl).toBe('https://crm.meridian.example/webhooks/leads');
    expect(capturedHeaders['x-webhook-event']).toBe('lead.created');

    const timestamp = capturedHeaders['x-webhook-timestamp'];
    const expectedSig = createHmac('sha256', secret)
      .update(`${timestamp}.${capturedBody}`)
      .digest('hex');
    expect(capturedHeaders['x-webhook-signature']).toBe(`sha256=${expectedSig}`);

    const parsed = JSON.parse(capturedBody) as {
      inquiry: { fullName: string; organization: string; workEmail: string };
    };
    expect(parsed.inquiry.fullName).toBe('Elena Vance');
    expect(parsed.inquiry.organization).toBe('Meridian Systems');
    expect(parsed.inquiry.workEmail).toBe('elena@meridian.example');
  });

  test('Hono lead middleware validates input, guards origins/size/rate, filters honeypots, and forwards to LEAD_WEBHOOK_URL', async () => {
    const forwardedPayloads: string[] = [];
    const persistedLeads: ContactInquiryInput[] = [];

    const app = createLeadHonoRoutes({
      rateLimiter: new SlidingWindowRateLimiter(5, 60_000),
      maxBodyBytes: 2048,
      saveInquiry: async (input): Promise<StoredInquiryReceipt> => {
        persistedLeads.push(input);
        return {
          id: `inq_test_${persistedLeads.length}`,
          locale: input.locale,
          status: 'new',
          createdAt: '2026-11-26T16:45:00.000Z',
        };
      },
      webhookOptions: {
        webhookUrl: 'https://hooks.meridian.example/inbound',
        allowedHosts: ['hooks.meridian.example'],
        fetchImpl: async (_input, init) => {
          forwardedPayloads.push(String(init?.body ?? ''));
          return new Response('ok', { status: 200 });
        },
      },
    });

    // 1. Cross-origin rejection (403)
    const crossOriginRes = await app.request('/api/leads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'app.meridian.example',
        Origin: 'https://evil.attacker.example',
      },
      body: JSON.stringify({
        name: 'Elena Vance',
        email: 'elena@meridian.example',
        company: 'Meridian Systems',
        consentAccepted: true,
      }),
    });
    expect(crossOriginRes.status).toBe(403);

    // 2. Payload size limit (413)
    const oversizedRes = await app.request('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Elena Vance',
        email: 'elena@meridian.example',
        company: 'Meridian Systems',
        message: 'A'.repeat(3000),
        consentAccepted: true,
      }),
    });
    expect(oversizedRes.status).toBe(413);

    // 3. Field validation errors (400)
    const invalidRes = await app.request('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'A',
        email: 'not-an-email',
        consentAccepted: true,
      }),
    });
    expect(invalidRes.status).toBe(400);
    const invalidJson = (await invalidRes.json()) as { fieldErrors?: Record<string, string> };
    expect(invalidJson.fieldErrors?.['name']).toBeDefined();
    expect(invalidJson.fieldErrors?.['email']).toBeDefined();

    // 4. Honeypot trap returns 201 without forwarding webhook or persisting
    const honeypotEmail = `honeypot_${Date.now()}@bot.example`;
    const honeypotRes = await app.request('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Bot Lead',
        email: honeypotEmail,
        company: 'Spam Corp',
        website: 'https://spam-link.example',
        consentAccepted: true,
      }),
    });
    expect(honeypotRes.status).toBe(201);
    expect(forwardedPayloads.length).toBe(0);
    expect(persistedLeads.length).toBe(0);

    // 5. Valid submission persists and forwards to configured webhook URL
    const validRes = await app.request('/api/leads', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Host: 'app.meridian.example',
        Origin: 'https://app.meridian.example',
      },
      body: JSON.stringify({
        name: 'Elena Vance\u0007',
        email: 'elena@meridian.example',
        company: 'Meridian Systems',
        consentAccepted: true,
      }),
    });
    expect(validRes.status).toBe(201);
    expect(validRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(validRes.headers.get('cache-control')).toBe('no-store');
    expect(persistedLeads.length).toBe(1);

    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(forwardedPayloads.length).toBe(1);
    const forwarded = JSON.parse(forwardedPayloads[0]) as {
      inquiry: { fullName: string; organization: string };
    };
    expect(forwarded.inquiry.fullName).toBe('Elena Vance');
    expect(forwarded.inquiry.organization).toBe('Meridian Systems');

    // 6. Sliding-window rate limit triggers 429 on 6th request
    const rateLimitedRes = await app.request('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: 'Rate Limit Check',
        email: 'limit@meridian.example',
        company: 'Meridian Systems',
        consentAccepted: true,
      }),
    });
    expect(rateLimitedRes.status).toBe(429);
    expect(rateLimitedRes.headers.get('retry-after')).toBeDefined();
  });
});
