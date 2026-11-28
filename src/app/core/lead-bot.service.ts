import { isPlatformBrowser } from '@angular/common';
import { computed, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export type LLMProvider = 'ollama' | 'openai' | 'anthropic' | 'gemini';
export type ExecutionStatus = 'idle' | 'loading' | 'success' | 'error';

export interface LLMConfig {
  provider: LLMProvider;
  endpoint: string;
  model: string;
}

export interface LeadSubmission {
  name: string;
  email: string;
  company: string;
  roleTitle?: string;
  serviceScope?: string;
  message: string;
  budget?: string;
  timeline?: string;
  needsNda?: boolean;
  website?: string;
  consentAccepted?: boolean;
  locale?: string;
}

export interface LeadAnalysis {
  id: string;
  receiptId?: string;
  score: number;
  intent: 'High' | 'Medium' | 'Exploratory';
  summary: string;
  suggestedAction: string;
  aiResponse: string;
  routeUsed: string;
  latencyMs: number;
  timestamp: string;
  company?: string;
  serviceScope?: string;
  budget?: string;
  timeline?: string;
  needsNda?: boolean;
}

export interface InquiryStatusLookup {
  id: string;
  locale: string;
  status: 'new' | 'reviewed' | 'scheduled' | 'archived';
  serviceScope: string;
  budgetBand: string;
  timeline: string;
  needsNda: boolean;
  createdAt: string;
}

export interface ServerProviderAvailability {
  openai: boolean;
  anthropic: boolean;
  gemini: boolean;
}

@Injectable({
  providedIn: 'root',
})
export class LeadBotService {
  private readonly platformId = inject(PLATFORM_ID);

  readonly config = signal<LLMConfig>({
    provider: 'ollama',
    endpoint: 'http://localhost:11434',
    model: 'llama3:latest',
  });

  readonly executionStatus = signal<ExecutionStatus>('idle');
  readonly errorMessage = signal<string | null>(null);
  readonly isProcessing = computed(() => this.executionStatus() === 'loading');

  readonly connectionStatus = signal<'connected' | 'disconnected' | 'checking'>('disconnected');
  readonly connectionMessage = signal<string>('Server inquiry routing ready.');
  readonly serverProviders = signal<ServerProviderAvailability>({
    openai: false,
    anthropic: false,
    gemini: false,
  });

  readonly analyses = signal<LeadAnalysis[]>([]);
  readonly selectedTrack = signal<string | null>(null);

  selectTrack(track: string): void {
    this.selectedTrack.set(track);
  }

  readonly activeRouteLabel = computed(() => {
    const cfg = this.config();
    if (cfg.provider === 'ollama') {
      return this.connectionStatus() === 'connected'
        ? `Ollama Local (${cfg.endpoint})`
        : 'Local Ollama offline · Server / Deterministic Fallback';
    }
    const available = this.serverProviders()[cfg.provider];
    return available
      ? `${cfg.provider.toUpperCase()} Server Proxy Active`
      : `${cfg.provider.toUpperCase()} Server Key Unset · Deterministic Fallback`;
  });

  constructor() {
    if (!isPlatformBrowser(this.platformId)) {
      this.connectionMessage.set('Local Ollama detection runs in browser.');
    }
  }

  async refreshHealth(): Promise<void> {
    await Promise.all([this.checkServerProviders(), this.checkConnection()]);
  }

  async checkServerProviders(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;
    try {
      const res = await fetch('/api/health', {
        method: 'GET',
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        const data = (await res.json()) as { providers?: ServerProviderAvailability };
        if (data.providers) {
          this.serverProviders.set(data.providers);
        }
      }
    } catch {
      // Server health check failed; leave defaults false
    }
  }

  private isAllowedLocalOllamaUrl(rawUrl: string): boolean {
    try {
      const parsed = new URL(rawUrl.trim());
      return (
        (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
      );
    } catch {
      return false;
    }
  }

  async checkConnection(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;

    const cfg = this.config();
    this.connectionStatus.set('checking');

    if (cfg.provider !== 'ollama') {
      const serverConfigured = this.serverProviders()[cfg.provider];
      if (serverConfigured) {
        this.connectionStatus.set('connected');
        this.connectionMessage.set(
          `Server-side ${cfg.provider.toUpperCase()} proxy is configured and ready.`,
        );
      } else {
        this.connectionStatus.set('disconnected');
        this.connectionMessage.set(
          `${cfg.provider.toUpperCase()} server key not set. Deterministic script fallback active.`,
        );
      }
      return;
    }

    if (!this.isAllowedLocalOllamaUrl(cfg.endpoint)) {
      this.connectionStatus.set('disconnected');
      this.connectionMessage.set('Ollama URL must target localhost or 127.0.0.1.');
      return;
    }

    this.connectionMessage.set(`Pinging ${cfg.endpoint}/api/tags...`);
    try {
      const cleanBase = cfg.endpoint.trim().replace(/\/+$/, '');
      const res = await fetch(`${cleanBase}/api/tags`, {
        method: 'GET',
        signal: AbortSignal.timeout(3000),
      });
      if (res.ok) {
        this.connectionStatus.set('connected');
        this.connectionMessage.set(`Connected to local Ollama (${cleanBase})`);
        return;
      }
      this.connectionStatus.set('disconnected');
      this.connectionMessage.set('Ollama returned non-OK status. Fallback routing enabled.');
    } catch {
      this.connectionStatus.set('disconnected');
      this.connectionMessage.set(
        'Ollama unreachable at localhost:11434. Server or deterministic fallback ready.',
      );
    }
  }

  updateConfig(newCfg: Partial<LLMConfig>): void {
    this.config.update((c) => ({ ...c, ...newCfg }));
    void this.checkConnection();
  }

  clearAnalyses(): void {
    this.analyses.set([]);
    this.executionStatus.set('idle');
    this.errorMessage.set(null);
  }

  async analyzeLead(lead: LeadSubmission): Promise<LeadAnalysis | null> {
    this.executionStatus.set('loading');
    this.errorMessage.set(null);
    const startTime = performance.now();
    const cfg = this.config();

    try {
      // 1. Try local Ollama directly only for non-persisted draft evaluations
      if (
        !lead.consentAccepted &&
        cfg.provider === 'ollama' &&
        this.connectionStatus() === 'connected' &&
        this.isAllowedLocalOllamaUrl(cfg.endpoint)
      ) {
        const cleanBase = cfg.endpoint.trim().replace(/\/+$/, '');
        const prompt = this.buildPrompt(lead);

        try {
          const ollamaRes = await fetch(`${cleanBase}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              model: cfg.model,
              prompt,
              stream: false,
              format: 'json',
            }),
            signal: AbortSignal.timeout(15000),
          });

          if (ollamaRes.ok) {
            const data = (await ollamaRes.json()) as { response?: string };
            if (data.response) {
              const parsed = JSON.parse(data.response) as Partial<LeadAnalysis>;
              const result = this.normalizeResult(
                parsed,
                lead,
                `Ollama Local (${cfg.model})`,
                Math.round(performance.now() - startTime),
              );
              this.analyses.update((list) => [result, ...list]);
              this.executionStatus.set('success');
              return result;
            }
          }
        } catch {
          // Fall through seamlessly to server proxy / deterministic fallback
        }
      }

      // 2. Fallback or explicit cloud / LibSQL persisted contact route
      const serverProvider = lead.consentAccepted
        ? 'auto'
        : cfg.provider === 'ollama'
          ? 'auto'
          : cfg.provider;
      const endpoint = lead.consentAccepted ? '/api/contact' : '/api/lead-analyze';
      const serverRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale: lead.locale ?? 'en',
          name: lead.name.trim(),
          email: lead.email.trim(),
          company: lead.company.trim(),
          roleTitle: (lead.roleTitle ?? '').trim(),
          serviceScope: (lead.serviceScope ?? '').trim(),
          budget: (lead.budget ?? '').trim(),
          timeline: (lead.timeline ?? '').trim(),
          needsNda: Boolean(lead.needsNda),
          website: (lead.website ?? '').trim(),
          message: lead.message.trim(),
          consentAccepted: Boolean(lead.consentAccepted),
          provider: serverProvider,
        }),
        signal: AbortSignal.timeout(15000),
      });

      if (!serverRes.ok) {
        let serverError = `Lead routing request failed with status ${serverRes.status}`;
        try {
          const errPayload = (await serverRes.json()) as { error?: string };
          if (errPayload.error) serverError = errPayload.error;
        } catch {
          // Non-JSON error body
        }
        throw new Error(serverError);
      }

      const rawResponse = (await serverRes.json()) as
        | Partial<LeadAnalysis>
        | { receipt?: { id?: string }; analysis?: Partial<LeadAnalysis> };
      const wrapped = rawResponse as { receipt?: { id?: string }; analysis?: Partial<LeadAnalysis> };
      const serverData: Partial<LeadAnalysis> = wrapped.analysis ?? (rawResponse as Partial<LeadAnalysis>);
      const result = this.normalizeResult(
        serverData,
        lead,
        serverData.routeUsed ?? 'Server Proxy',
        Math.round(performance.now() - startTime),
        wrapped.receipt?.id,
      );
      this.analyses.update((list) => [result, ...list]);
      this.executionStatus.set('success');
      return result;
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to evaluate lead inquiry right now.';
      this.errorMessage.set(msg);
      this.executionStatus.set('error');
      return null;
    }
  }

  private buildPrompt(lead: LeadSubmission): string {
    return [
      'You are a deterministic lead qualification script.',
      'Analyze the following inbound lead and output ONLY valid JSON with keys:',
      'score (number 1-100), intent ("High" | "Medium" | "Exploratory"), summary (string), suggestedAction (string), aiResponse (string - personalized welcome email).',
      `Name: ${lead.name}`,
      `Email: ${lead.email}`,
      `Company: ${lead.company || 'Not specified'}`,
      `Role: ${lead.roleTitle || 'Not specified'}`,
      `Scope: ${lead.serviceScope || 'General Enterprise'}`,
      `Budget: ${lead.budget || 'Not specified'}`,
      `Message: ${lead.message}`,
    ].join('\n');
  }

  async lookupInquiryStatus(
    id: string,
    email: string,
  ): Promise<{ inquiry: InquiryStatusLookup | null; error: string | null }> {
    if (!isPlatformBrowser(this.platformId)) {
      return { inquiry: null, error: null };
    }
    const cleanId = id.trim();
    const cleanEmail = email.trim();
    if (!cleanId || !cleanEmail) {
      return { inquiry: null, error: 'Please enter both your Reference ID and work email.' };
    }

    try {
      const params = new URLSearchParams({ id: cleanId, email: cleanEmail });
      const res = await fetch(`/api/contact/status?${params.toString()}`, {
        method: 'GET',
        signal: AbortSignal.timeout(8000),
      });
      const payload = (await res.json()) as { inquiry?: InquiryStatusLookup; error?: string };
      if (!res.ok || !payload.inquiry) {
        return {
          inquiry: null,
          error: payload.error || 'No matching consultation request found.',
        };
      }
      return { inquiry: payload.inquiry, error: null };
    } catch {
      return {
        inquiry: null,
        error: 'Unable to check consultation status right now. Please try again shortly.',
      };
    }
  }

  private normalizeResult(
    parsed: Partial<LeadAnalysis>,
    lead: LeadSubmission,
    routeUsed: string,
    latencyMs: number,
    receiptId?: string,
  ): LeadAnalysis {
    const rawScore = typeof parsed.score === 'number' ? parsed.score : 82;
    const score = Math.min(100, Math.max(1, Math.round(rawScore)));
    const intent: LeadAnalysis['intent'] =
      parsed.intent === 'High' || parsed.intent === 'Medium' || parsed.intent === 'Exploratory'
        ? parsed.intent
        : score >= 80
          ? 'High'
          : score >= 60
            ? 'Medium'
            : 'Exploratory';

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      receiptId,
      score,
      intent,
      summary:
        parsed.summary ||
        `Qualified inbound lead for ${lead.company || lead.name} with clear technical alignment.`,
      suggestedAction: parsed.suggestedAction || 'Schedule technical discovery call.',
      aiResponse:
        parsed.aiResponse ||
        `Hello ${lead.name}, thank you for contacting us. Let's review your deployment requirements.`,
      routeUsed,
      latencyMs,
      timestamp: new Date().toLocaleTimeString(),
      company: lead.company || undefined,
      serviceScope: lead.serviceScope || undefined,
      budget: lead.budget || undefined,
      timeline: lead.timeline || undefined,
      needsNda: lead.needsNda,
    };
  }
}
