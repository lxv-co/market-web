import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LeadBotService } from './lead-bot.service';

describe('LeadBotService', () => {
  let service: LeadBotService;

  beforeEach(() => {
    vi.restoreAllMocks();
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('TEST-001: falls back to server /api/lead-analyze when local Ollama ping fails', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/health')) {
        return new Response(
          JSON.stringify({ ok: true, providers: { openai: true, anthropic: false, gemini: false } }),
          { status: 200 },
        );
      }
      if (url.includes('11434/api/tags')) {
        throw new Error('ECONNREFUSED');
      }
      if (url.includes('/api/lead-analyze')) {
        return new Response(
          JSON.stringify({
            score: 89,
            intent: 'High',
            summary: 'Routed via OpenAI server proxy fallback.',
            suggestedAction: 'Book architecture call.',
            aiResponse: 'Hello Marcus, thank you for your inquiry.',
            routeUsed: 'OpenAI Cloud (Server Proxy)',
          }),
          { status: 200 },
        );
      }
      return new Response('{}', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    service = TestBed.inject(LeadBotService);
    await service.refreshHealth();

    expect(service.connectionStatus()).toBe('disconnected');

    const result = await service.analyzeLead({
      name: 'Marcus Aurelius',
      email: 'marcus@senate.example',
      company: 'Roman Senate',
      budget: '$100k',
      message: 'Deploy sovereign architecture.',
    });

    expect(result).not.toBeNull();
    expect(result?.routeUsed).toBe('OpenAI Cloud (Server Proxy)');
    expect(result?.intent).toBe('High');
    expect(service.executionStatus()).toBe('success');
    expect(service.analyses().length).toBe(1);
  });

  it('sets executionStatus to error when server fallback fails', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input.toString();
      if (url.includes('/api/lead-analyze')) {
        return new Response('Internal error', { status: 500 });
      }
      throw new Error('offline');
    });

    vi.stubGlobal('fetch', fetchMock);

    service = TestBed.inject(LeadBotService);
    const result = await service.analyzeLead({
      name: 'Elena',
      email: 'elena@meridian.example',
      company: 'Meridian',
      message: 'Testing error path.',
    });

    expect(result).toBeNull();
    expect(service.executionStatus()).toBe('error');
    expect(service.errorMessage()).toContain('500');
  });
});
