import { GoogleGenAI } from '@google/genai';
import { Hono, type Context } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { createMiddleware } from 'hono/factory';
import { validator } from 'hono/validator';
import { createHash, createHmac, randomUUID } from 'node:crypto';
import { isIP } from 'node:net';
import { normalizeLocale } from '../app/core/default-i18n.data';
import {
  getContactInquiryStatus,
  saveContactInquiry,
  type StoredInquiryReceipt,
} from './libsql-i18n';
import { SlidingWindowRateLimiter } from './rate-limiter';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface LeadPayload {
  locale: ReturnType<typeof normalizeLocale>;
  name: string;
  email: string;
  company: string;
  roleTitle: string;
  serviceScope: string;
  budget: string;
  timeline: string;
  needsNda: boolean;
  message: string;
  consentAccepted: boolean;
  website: string;
  provider: 'openai' | 'anthropic' | 'gemini' | 'auto';
}

export interface StructuredAnalysis {
  score: number;
  intent: 'High' | 'Medium' | 'Exploratory';
  summary: string;
  suggestedAction: string;
  aiResponse: string;
  routeUsed: string;
}

export interface LeadWebhookEvent {
  event: 'lead.created';
  deliveryId: string;
  timestamp: string;
  receipt: StoredInquiryReceipt;
  inquiry: {
    locale: string;
    fullName: string;
    workEmail: string;
    organization: string;
    roleTitle: string;
    serviceScope: string;
    budgetBand: string;
    timeline: string;
    needsNda: boolean;
    message: string;
    leadScore: number;
    leadIntent: string;
    suggestedAction: string;
  };
}

export interface WebhookValidationResult {
  valid: boolean;
  url?: string;
  reason?: string;
}

export interface WebhookForwardResult {
  delivered: boolean;
  skipped?: boolean;
  status?: number;
  deliveryId: string;
  reason?: string;
}

export interface WebhookForwardOptions {
  webhookUrl?: string;
  webhookSecret?: string;
  allowedHosts?: string[];
  allowLoopback?: boolean;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export interface LeadContextVariables {
  requestId: string;
  clientIp: string;
  ipHash: string;
}

export interface LeadRouterOptions {
  rateLimiter?: SlidingWindowRateLimiter;
  maxBodyBytes?: number;
  webhookOptions?: WebhookForwardOptions;
  saveInquiry?: typeof saveContactInquiry;
  getInquiryStatus?: typeof getContactInquiryStatus;
}

export function sanitizeField(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code === 0x09 || code === 0x0a || code === 0x0d || (code >= 0x20 && code !== 0x7f)) {
      cleaned += value[i];
    }
  }
  return cleaned.trim().slice(0, maxLen);
}

export function hasUsableKey(value: string | undefined): value is string {
  return Boolean(
    value &&
      value.trim().length > 8 &&
      value !== 'MY_GEMINI_API_KEY' &&
      !value.startsWith('MY_'),
  );
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((octet) => Number(octet));
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

function isPrivateOrReservedIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('::ffff:')) {
    const mappedV4 = normalized.slice(7);
    if (isIP(mappedV4) === 4) {
      return isPrivateOrReservedIpv4(mappedV4);
    }
  }
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  if (normalized.startsWith('fe80:')) return true;
  return false;
}

function isHostAllowed(hostname: string, allowlist: string[]): boolean {
  if (allowlist.length === 0) return true;
  const target = hostname.toLowerCase();
  return allowlist.some((entry) => {
    const clean = entry.trim().toLowerCase();
    if (!clean) return false;
    return target === clean || target.endsWith(`.${clean}`);
  });
}

export function validateWebhookUrl(
  rawUrl: string | undefined,
  options: Pick<WebhookForwardOptions, 'allowedHosts' | 'allowLoopback'> = {},
): WebhookValidationResult {
  const trimmed = rawUrl?.trim();
  if (!trimmed) {
    return { valid: false, reason: 'LEAD_WEBHOOK_URL is not configured' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid webhook URL syntax' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { valid: false, reason: 'Webhook URL must use http or https scheme' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'Webhook URL must not embed credentials' };
  }

  const hostname = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  if (!hostname) {
    return { valid: false, reason: 'Webhook URL missing hostname' };
  }

  const isLoopbackHost =
    hostname === 'localhost' ||
    hostname.endsWith('.localhost') ||
    hostname === '127.0.0.1' ||
    hostname === '::1';

  if (!options.allowLoopback) {
    if (
      isLoopbackHost ||
      hostname === '0.0.0.0' ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.internal') ||
      hostname === 'metadata.google.internal'
    ) {
      return { valid: false, reason: 'Webhook URL targets a restricted internal host' };
    }

    const ipVersion = isIP(hostname);
    if (ipVersion === 4 && isPrivateOrReservedIpv4(hostname)) {
      return { valid: false, reason: 'Webhook URL targets a private or reserved IPv4 range' };
    }
    if (ipVersion === 6 && isPrivateOrReservedIpv6(hostname)) {
      return { valid: false, reason: 'Webhook URL targets a private or reserved IPv6 range' };
    }
  }

  const envAllowlist = (process.env['LEAD_WEBHOOK_ALLOWED_HOSTS'] ?? '')
    .split(',')
    .map((h) => h.trim())
    .filter(Boolean);
  const allowlist = options.allowedHosts ?? envAllowlist;
  if (!isHostAllowed(hostname, allowlist)) {
    return { valid: false, reason: 'Webhook hostname is not in LEAD_WEBHOOK_ALLOWED_HOSTS' };
  }

  return { valid: true, url: parsed.toString() };
}

export async function forwardLeadToWebhook(
  eventPayload: Omit<LeadWebhookEvent, 'deliveryId' | 'timestamp'>,
  options: WebhookForwardOptions = {},
): Promise<WebhookForwardResult> {
  const deliveryId = `wh_${randomUUID()}`;
  const rawUrl = options.webhookUrl ?? process.env['LEAD_WEBHOOK_URL'];
  const validation = validateWebhookUrl(rawUrl, {
    allowedHosts: options.allowedHosts,
    allowLoopback: options.allowLoopback,
  });

  if (!validation.valid || !validation.url) {
    return {
      delivered: false,
      skipped: true,
      deliveryId,
      reason: validation.reason,
    };
  }

  const fullEvent: LeadWebhookEvent = {
    ...eventPayload,
    deliveryId,
    timestamp: new Date().toISOString(),
  };

  const bodyJson = JSON.stringify(fullEvent);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'User-Agent': 'Sovereign-Lead-Service/1.0',
    'X-Webhook-Event': fullEvent.event,
    'X-Webhook-Delivery': deliveryId,
    'X-Webhook-Timestamp': fullEvent.timestamp,
  };

  const secret = (options.webhookSecret ?? process.env['LEAD_WEBHOOK_SECRET'])?.trim();
  if (secret) {
    const signature = createHmac('sha256', secret)
      .update(`${fullEvent.timestamp}.${bodyJson}`)
      .digest('hex');
    headers['X-Webhook-Signature'] = `sha256=${signature}`;
  }

  const fetchImpl = options.fetchImpl ?? fetch;
  try {
    const response = await fetchImpl(validation.url, {
      method: 'POST',
      headers,
      body: bodyJson,
      redirect: 'error',
      signal: AbortSignal.timeout(options.timeoutMs ?? 5000),
    });

    if (!response.ok) {
      console.error(`Lead webhook returned HTTP ${response.status} (${deliveryId})`);
      return {
        delivered: false,
        status: response.status,
        deliveryId,
        reason: `Webhook endpoint returned HTTP ${response.status}`,
      };
    }

    return {
      delivered: true,
      status: response.status,
      deliveryId,
    };
  } catch (err) {
    console.error(`Lead webhook dispatch failed (${deliveryId}):`, err);
    return {
      delivered: false,
      deliveryId,
      reason: err instanceof Error ? err.message : 'Webhook request failed',
    };
  }
}

export function buildDeterministicAnalysis(
  lead: Pick<LeadPayload, 'name' | 'email' | 'company' | 'serviceScope' | 'budget' | 'timeline' | 'needsNda' | 'message'>,
  routeUsed: string,
): StructuredAnalysis {
  const text =
    `${lead.message} ${lead.budget} ${lead.company} ${lead.serviceScope} ${lead.timeline}`.toLowerCase();
  let score = 58;
  if (lead.budget && /\d/.test(lead.budget)) score += 16;
  if (lead.company.length > 1) score += 8;
  if (lead.timeline.toLowerCase().includes('immediate') || lead.timeline.includes('30')) {
    score += 8;
  }
  if (lead.needsNda) score += 4;
  if (
    text.includes('enterprise') ||
    text.includes('production') ||
    text.includes('sovereign') ||
    text.includes('ssr') ||
    text.includes('gdpr') ||
    text.includes('architecture')
  ) {
    score += 12;
  }
  score = Math.min(98, Math.max(40, score));
  const intent: 'High' | 'Medium' | 'Exploratory' =
    score >= 80 ? 'High' : score >= 62 ? 'Medium' : 'Exploratory';

  const orgLabel = lead.company || 'your organization';
  const scopeLabel = lead.serviceScope || 'Canadian Bare-Metal Compute & Data Residency';
  const timelineNote = lead.timeline ? ` with a target horizon of ${lead.timeline}` : '';
  const ndaAction = lead.needsNda ? ' Prepare mutual NDA prior to executive briefing.' : '';
  const ndaClientNote = lead.needsNda
    ? ' Our team will prepare a mutual NDA prior to opening technical data-room access.'
    : '';

  return {
    score,
    intent,
    summary: `Briefing evaluation for ${lead.name} (${orgLabel}): ${intent.toLowerCase()} priority across ${scopeLabel}.`,
    suggestedAction:
      (intent === 'High'
        ? 'Schedule executive infrastructure briefing within one business day.'
        : 'Send public executive overview and schedule discovery call.') + ndaAction,
    aiResponse: `Thank you, ${lead.name}. Your ${scopeLabel} briefing request for ${orgLabel}${timelineNote} (engagement scale: ${lead.budget || 'Pilot / Feasibility Briefing'}) has been recorded.${ndaClientNote} Our Calgary leadership team will follow up at ${lead.email} within one business day.`,
    routeUsed,
  };
}

function parseJsonAnalysis(raw: string, lead: LeadPayload, routeUsed: string): StructuredAnalysis {
  const cleaned = raw
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/, '')
    .trim();
  const parsed = JSON.parse(cleaned) as Partial<StructuredAnalysis>;
  const score =
    typeof parsed.score === 'number' && Number.isFinite(parsed.score)
      ? Math.min(100, Math.max(1, Math.round(parsed.score)))
      : 78;
  const intent: 'High' | 'Medium' | 'Exploratory' =
    parsed.intent === 'High' || parsed.intent === 'Medium' || parsed.intent === 'Exploratory'
      ? parsed.intent
      : score >= 80
        ? 'High'
        : score >= 60
          ? 'Medium'
          : 'Exploratory';

  return {
    score,
    intent,
    summary: sanitizeField(parsed.summary, 400) || `Qualified lead evaluation for ${lead.name}.`,
    suggestedAction:
      sanitizeField(parsed.suggestedAction, 200) || 'Schedule technical discovery call.',
    aiResponse:
      sanitizeField(parsed.aiResponse, 1500) ||
      `Hello ${lead.name}, thank you for reaching out. We have received your inquiry.`,
    routeUsed,
  };
}

function buildLeadPrompt(lead: LeadPayload): string {
  return [
    'You are an executive infrastructure briefing intake coordinator in Calgary, Alberta.',
    'Analyze this inbound briefing request and respond ONLY with a valid JSON object containing keys:',
    'score (integer 1-100), intent ("High" | "Medium" | "Exploratory"), summary (1-2 concise internal triage sentences), suggestedAction (1 concise internal next step), aiResponse (2-3 sentence client-facing confirmation acknowledging their partnership track, timeline, and mutual NDA request if true—never mention internal scoring, databases, site UWIs, proprietary formulas, or AI models).',
    `Name: ${lead.name}`,
    `Email: ${lead.email}`,
    `Company: ${lead.company || 'Not specified'}`,
    `Role: ${lead.roleTitle || 'Not specified'}`,
    `Partnership Track: ${lead.serviceScope || 'Canadian Bare-Metal Compute & Data Residency'}`,
    `Engagement Scale: ${lead.budget || 'Not specified'}`,
    `Timeline: ${lead.timeline || '1–3 Months'}`,
    `Mutual NDA Requested: ${lead.needsNda ? 'Yes' : 'No'}`,
    `Message: ${lead.message}`,
  ].join('\n');
}

export async function runLeadAnalysis(lead: LeadPayload): Promise<StructuredAnalysis> {
  const prompt = buildLeadPrompt(lead);

  const tryOpenAI = async (): Promise<StructuredAnalysis | null> => {
    const apiKey = process.env['OPENAI_API_KEY'];
    if (!hasUsableKey(apiKey)) return null;
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0.2,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    return parseJsonAnalysis(content, lead, 'OpenAI Cloud (Server Proxy)');
  };

  const tryAnthropic = async (): Promise<StructuredAnalysis | null> => {
    const apiKey = process.env['ANTHROPIC_API_KEY'];
    if (!hasUsableKey(apiKey)) return null;
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-5-haiku-latest',
        max_tokens: 512,
        messages: [{ role: 'user', content: prompt }],
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as {
      content?: { type?: string; text?: string }[];
    };
    const text = data.content?.find((c) => c.type === 'text')?.text;
    if (!text) return null;
    return parseJsonAnalysis(text, lead, 'Anthropic Cloud (Server Proxy)');
  };

  const tryGemini = async (): Promise<StructuredAnalysis | null> => {
    const apiKey = process.env['GEMINI_API_KEY'];
    if (!hasUsableKey(apiKey)) return null;
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
    });
    const text = response.text;
    if (!text) return null;
    return parseJsonAnalysis(text, lead, 'Gemini Cloud (Server Proxy)');
  };

  try {
    let result: StructuredAnalysis | null = null;
    if (lead.provider === 'openai') {
      result = await tryOpenAI();
    } else if (lead.provider === 'anthropic') {
      result = await tryAnthropic();
    } else if (lead.provider === 'gemini') {
      result = await tryGemini();
    } else {
      result = (await tryOpenAI()) ?? (await tryAnthropic()) ?? (await tryGemini());
    }
    return result ?? buildDeterministicAnalysis(lead, 'Deterministic Script Fallback');
  } catch (err) {
    console.error('Server lead analysis fallback triggered:', err);
    return buildDeterministicAnalysis(lead, 'Deterministic Script Fallback');
  }
}

export function extractClientIp(c: Context): string {
  const forwarded = c.req.header('x-forwarded-for');
  if (forwarded) {
    const firstHop = forwarded.split(',')[0]?.trim();
    if (firstHop) return firstHop.slice(0, 64);
  }
  const realIp = c.req.header('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown';
}

export const leadSecurityHeadersMiddleware = createMiddleware<{ Variables: LeadContextVariables }>(
  async (c, next) => {
    const requestId = randomUUID();
    const clientIp = extractClientIp(c);
    const ipHash =
      clientIp !== 'unknown'
        ? createHash('sha256').update(clientIp).digest('hex').slice(0, 16)
        : '';

    c.set('requestId', requestId);
    c.set('clientIp', clientIp);
    c.set('ipHash', ipHash);

    await next();

    c.header('X-Request-Id', requestId);
    c.header('X-Content-Type-Options', 'nosniff');
    c.header('Cache-Control', 'no-store');
  },
);

export function createRateLimitMiddleware(limiter: SlidingWindowRateLimiter) {
  return createMiddleware<{ Variables: LeadContextVariables }>(async (c, next) => {
    const clientIp = c.get('clientIp') || extractClientIp(c);
    const check = limiter.check(clientIp);
    c.header('X-RateLimit-Remaining', String(check.remaining));

    if (!check.allowed) {
      c.header('Retry-After', String(check.retryAfterSec));
      return c.json(
        {
          error: `Rate limit exceeded. Retry in ${check.retryAfterSec}s.`,
        },
        429,
      );
    }

    await next();
    return;
  });
}

export const leadOriginGuardMiddleware = createMiddleware<{ Variables: LeadContextVariables }>(
  async (c, next) => {
    const origin = c.req.header('origin')?.trim();
    if (!origin) {
      await next();
      return;
    }

    let originHost: string;
    try {
      originHost = new URL(origin).host.toLowerCase();
    } catch {
      return c.json({ error: 'Invalid request origin.' }, 403);
    }

    const requestHost = (c.req.header('x-forwarded-host') || c.req.header('host') || '')
      .trim()
      .toLowerCase();
    const appUrl = process.env['APP_URL']?.trim();
    let configuredHost = '';
    if (appUrl && appUrl !== 'MY_APP_URL') {
      try {
        configuredHost = new URL(appUrl).host.toLowerCase();
      } catch {
        configuredHost = '';
      }
    }

    if (originHost === requestHost || (configuredHost && originHost === configuredHost)) {
      await next();
      return;
    }

    return c.json({ error: 'Cross-origin lead submission rejected.' }, 403);
  },
);

function createLeadJsonValidator(options: { requireConsent: boolean; requireMessage: boolean }) {
  return validator('json', (value, c) => {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      return c.json({ error: 'Request body must be a valid JSON object.' }, 400);
    }

    const body = value as Record<string, unknown>;
    const fieldErrors: Record<string, string> = {};

    const name = sanitizeField(body['name'], 120);
    const email = sanitizeField(body['email'], 160);
    const company = sanitizeField(body['company'], 140);
    const roleTitle = sanitizeField(body['roleTitle'], 100);
    const serviceScope =
      sanitizeField(body['serviceScope'], 160) || 'Canadian Bare-Metal Compute & Data Residency';
    const budget = sanitizeField(body['budget'], 80) || 'Unspecified';
    const timeline = sanitizeField(body['timeline'], 80) || '1–3 Months';
    const needsNda = body['needsNda'] === true;
    const rawMessage = sanitizeField(body['message'], 2000);
    const message =
      rawMessage || (options.requireMessage ? '' : `Consultation inquiry from ${company || name}`);
    const consentAccepted = body['consentAccepted'] === true;
    const website = sanitizeField(body['website'], 200);
    const locale = normalizeLocale(sanitizeField(body['locale'], 12));

    const rawProvider = sanitizeField(body['provider'], 20);
    const provider: LeadPayload['provider'] =
      rawProvider === 'openai' ||
      rawProvider === 'anthropic' ||
      rawProvider === 'gemini' ||
      rawProvider === 'auto'
        ? rawProvider
        : 'auto';

    if (name.length < 2) {
      fieldErrors['name'] = 'Full name must be at least 2 characters.';
    }
    if (!EMAIL_REGEX.test(email)) {
      fieldErrors['email'] = 'A valid work email address is required.';
    }
    if (options.requireMessage && rawMessage.length === 0) {
      fieldErrors['message'] = 'Project brief is required.';
    }

    if (Object.keys(fieldErrors).length > 0) {
      return c.json(
        {
          error: 'Valid full name, work email, and project brief are required.',
          fieldErrors,
        },
        400,
      );
    }

    if (options.requireConsent && !consentAccepted) {
      return c.json(
        {
          error: 'Explicit GDPR/Privacy consent is required to persist inquiry.',
          fieldErrors: { consentAccepted: 'Privacy consent must be accepted.' },
        },
        400,
      );
    }

    const validated: LeadPayload = {
      locale,
      name,
      email,
      company,
      roleTitle,
      serviceScope,
      budget,
      timeline,
      needsNda,
      message,
      consentAccepted,
      website,
      provider,
    };

    return validated;
  });
}

const statusQueryValidator = validator('query', (value, c) => {
  const id = sanitizeField(value['id'], 80);
  const email = sanitizeField(value['email'], 160);
  if (!id || !EMAIL_REGEX.test(email)) {
    return c.json({ error: 'Valid reference ID and work email are required.' }, 400);
  }
  return { id, email };
});

export function createLeadHonoRoutes(options: LeadRouterOptions = {}) {
  const app = new Hono<{ Variables: LeadContextVariables }>();
  const limiter = options.rateLimiter ?? new SlidingWindowRateLimiter(20, 60_000);
  const maxBodyBytes = options.maxBodyBytes ?? 32 * 1024;
  const webhookOptions = options.webhookOptions ?? {};
  const saveInquiryFn = options.saveInquiry ?? saveContactInquiry;
  const getInquiryStatusFn = options.getInquiryStatus ?? getContactInquiryStatus;

  const rateLimiterMiddleware = createRateLimitMiddleware(limiter);
  const bodySizeGuard = bodyLimit({
    maxSize: maxBodyBytes,
    onError: (c) => c.json({ error: 'Submission payload exceeds maximum allowed size.' }, 413),
  });

  app.use('/api/contact/*', leadSecurityHeadersMiddleware, rateLimiterMiddleware);
  app.use('/api/contact', leadSecurityHeadersMiddleware, rateLimiterMiddleware);
  app.use('/api/leads', leadSecurityHeadersMiddleware, rateLimiterMiddleware);
  app.use('/api/lead-analyze', leadSecurityHeadersMiddleware, rateLimiterMiddleware);

  const handleValidatedLeadSubmission = async (
    c: Context<{ Variables: LeadContextVariables }>,
    lead: LeadPayload,
  ) => {
    if (lead.website.length > 0) {
      const analysis = buildDeterministicAnalysis(lead, 'Honeypot Filtered');
      return c.json(
        {
          receipt: {
            id: `inq_${Date.now()}_filtered`,
            locale: lead.locale,
            status: 'new',
            createdAt: new Date().toISOString(),
          },
          analysis,
        },
        201,
      );
    }

    const analysis = await runLeadAnalysis(lead);
    try {
      const receipt = await saveInquiryFn({
        locale: lead.locale,
        fullName: lead.name,
        workEmail: lead.email,
        organization: lead.company,
        roleTitle: lead.roleTitle,
        serviceScope: lead.serviceScope,
        budgetBand: lead.budget,
        timeline: lead.timeline,
        needsNda: lead.needsNda,
        message: lead.message,
        leadScore: analysis.score,
        leadIntent: analysis.intent,
        leadSummary: analysis.summary,
        suggestedAction: analysis.suggestedAction,
        routeUsed: analysis.routeUsed,
        ipHash: c.get('ipHash'),
        consentAccepted: lead.consentAccepted,
      });

      void forwardLeadToWebhook(
        {
          event: 'lead.created',
          receipt,
          inquiry: {
            locale: lead.locale,
            fullName: lead.name,
            workEmail: lead.email,
            organization: lead.company,
            roleTitle: lead.roleTitle,
            serviceScope: lead.serviceScope,
            budgetBand: lead.budget,
            timeline: lead.timeline,
            needsNda: lead.needsNda,
            message: lead.message,
            leadScore: analysis.score,
            leadIntent: analysis.intent,
            suggestedAction: analysis.suggestedAction,
          },
        },
        webhookOptions,
      );

      return c.json({ receipt, analysis }, 201);
    } catch (err) {
      console.error('Failed to persist LibSQL contact inquiry:', err);
      return c.json({ error: 'Unable to record inquiry safely.' }, 500);
    }
  };

  app.post(
    '/api/contact',
    bodySizeGuard,
    leadOriginGuardMiddleware,
    createLeadJsonValidator({ requireConsent: true, requireMessage: true }),
    async (c) => {
      const lead = c.req.valid('json');
      return handleValidatedLeadSubmission(c, lead);
    },
  );

  app.post(
    '/api/leads',
    bodySizeGuard,
    leadOriginGuardMiddleware,
    createLeadJsonValidator({ requireConsent: true, requireMessage: false }),
    async (c) => {
      const lead = c.req.valid('json');
      return handleValidatedLeadSubmission(c, lead);
    },
  );

  app.get('/api/contact/status', statusQueryValidator, async (c) => {
    const { id, email } = c.req.valid('query');
    try {
      const inquiry = await getInquiryStatusFn(id, email);
      if (!inquiry) {
        return c.json(
          {
            error: 'No matching consultation request found for that reference ID and work email.',
          },
          404,
        );
      }
      return c.json({ inquiry });
    } catch (err) {
      console.error('Failed to check consultation status:', err);
      return c.json({ error: 'Unable to retrieve consultation status.' }, 500);
    }
  });

  app.post(
    '/api/lead-analyze',
    bodySizeGuard,
    leadOriginGuardMiddleware,
    createLeadJsonValidator({ requireConsent: false, requireMessage: true }),
    async (c) => {
      const lead = c.req.valid('json');
      const result = await runLeadAnalysis(lead);
      return c.json(result);
    },
  );

  return app;
}
