import { TestBed } from '@angular/core/testing';
import {
  provideClientHydration,
  withEventReplay,
  withIncrementalHydration,
} from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';
import { routes } from './app.routes';
import { LeadCapture } from './components/lead-capture';
import { ConsentService } from './core/consent.service';
import {
  LandingRouteAndStateStore,
  normalizeLandingPath,
} from './core/landing-route-state.store';
import { LocaleStore } from './core/locale.store';
import { SeoMetaService } from './core/seo-meta.service';
import { StructuredDataService } from './core/structured-data.service';

describe('Enterprise SSR App, SEO/JSON-LD, Consent & LeadCapture (Zoneless)', () => {
  beforeEach(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.includes('/api/contact')) {
          return new Response(
            JSON.stringify({
              receipt: { id: 'inq_test_991', locale: 'en', createdAt: '2026-11-22T00:00:00Z' },
              analysis: {
                score: 88,
                intent: 'High',
                summary: 'Zoneless test evaluation complete.',
                suggestedAction: 'Schedule architecture review.',
                aiResponse: 'Hello Elena, your inquiry was recorded in LibSQL.',
                routeUsed: 'Deterministic Script Fallback',
              },
            }),
            { status: 201 },
          );
        }
        return new Response(
          JSON.stringify({
            score: 84,
            intent: 'High',
            summary: 'Zoneless test evaluation complete.',
            suggestedAction: 'Schedule architecture review.',
            aiResponse: 'Hello Elena, your inquiry was evaluated.',
            routeUsed: 'Deterministic Script Fallback',
          }),
          { status: 200 },
        );
      }),
    );

    await TestBed.configureTestingModule({
      imports: [App, LeadCapture],
      providers: [
        provideRouter(routes),
        provideClientHydration(withIncrementalHydration(), withEventReplay()),
      ],
    }).compileComponents();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should create the root enterprise app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('normalizes landing routes and computes linked signal state cleanly', () => {
    expect(normalizeLandingPath('/l/architecture/')).toBe('/l/architecture');
    expect(normalizeLandingPath('/unknown')).toBe('/');

    const store = TestBed.inject(LandingRouteAndStateStore);
    expect(store.activeDiscountPct()).toBe(20);
    store.billingCycle.set('monthly');
    expect(store.activeDiscountPct()).toBe(0);
    expect(store.selectedTier()).toBe('pro');

    store.navigate('/l/benchmarks');
    expect(store.currentPath()).toBe('/l/benchmarks');
  });

  it('TEST-002: enforces multi-step validation and GDPR consent on LeadCapture', () => {
    const fixture = TestBed.createComponent(LeadCapture);
    const component = fixture.componentInstance;
    fixture.detectChanges();

    expect(component.leadForm.invalid).toBe(true);

    component.leadForm.setValue({
      name: 'Elena Vance',
      email: 'invalid-email',
      company: 'Alberta Infrastructure Partners',
      roleTitle: 'VP Infrastructure',
      serviceScope: 'Sovereign AI Compute & Data Residency',
      budget: 'Pilot / Feasibility Briefing',
      message: 'Requesting executive briefing under NDA.',
      consentAccepted: false,
    });
    expect(component.leadForm.invalid).toBe(true);

    component.leadForm.controls.email.setValue('elena@company.ca');
    expect(component.leadForm.invalid).toBe(true); // Consent still false

    component.leadForm.controls.consentAccepted.setValue(true);
    expect(component.leadForm.valid).toBe(true);
  });

  it('TEST-003: submits inquiry to LibSQL contact route and updates Signal UI', async () => {
    const fixture = TestBed.createComponent(LeadCapture);
    const component = fixture.componentInstance;
    await fixture.whenStable();

    component.leadForm.setValue({
      name: 'Elena Vance',
      email: 'elena@company.ca',
      company: 'Alberta Infrastructure Partners',
      roleTitle: 'VP Infrastructure',
      serviceScope: 'Sovereign AI Compute & Data Residency',
      budget: '$1M – $5M Node Deployment',
      message: 'Evaluating Canadian sovereign compute capacity.',
      consentAccepted: true,
    });

    await component.onSubmit();
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Consultation Request Confirmed');
    expect(text).toContain('inq_test_991');
    expect(text).toContain('Sovereign AI Compute & Data Residency');
  });

  it('TEST-004: resumes Signal graph from Go-injected partialResumeBin inside #ng-state', () => {
    const pathBytes = new TextEncoder().encode('/l/lead-studio');
    const buf = new Uint8Array(12 + pathBytes.length);
    const view = new DataView(buf.buffer);
    view.setUint8(0, 1);
    view.setUint8(1, 35);
    view.setUint32(2, 1795349680, true);
    view.setUint32(6, 0, true);
    view.setUint16(10, pathBytes.length, true);
    buf.set(pathBytes, 12);

    let binary = '';
    for (const byte of buf) {
      binary += String.fromCharCode(byte);
    }

    const script = document.createElement('script');
    script.id = 'ng-state';
    script.type = 'application/json';
    script.textContent = JSON.stringify({
      edge: { partialResumeBin: btoa(binary) },
    });
    document.body.appendChild(script);

    try {
      TestBed.resetTestingModule();
      TestBed.configureTestingModule({
        providers: [
          provideRouter(routes),
          provideClientHydration(withIncrementalHydration(), withEventReplay()),
        ],
      });
      const store = TestBed.inject(LandingRouteAndStateStore);
      expect(store.resumedFrame()?.discountPct).toBe(35);
      expect(store.activeDiscountPct()).toBe(35);
      expect(store.currentPath()).toBe('/l/lead-studio');
    } finally {
      script.remove();
    }
  });

  it('TEST-005: orchestrates dynamic SEO metadata and multi-entity Schema.org JSON-LD graph', () => {
    const seo = TestBed.inject(SeoMetaService);
    const structured = TestBed.inject(StructuredDataService);
    const locale = TestBed.inject(LocaleStore);
    expect(locale.activeLocale()).toBe('en');

    seo.updateForPath('/legal/dpa');
    structured.renderJsonLdGraph();

    expect(document.title).toContain('GDPR Data Processing Agreement');
    const canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    expect(canonical?.getAttribute('href')).toContain('/legal/dpa');

    const jsonLdEl = document.head.querySelector('#schema-org-graph');
    expect(jsonLdEl).not.toBeNull();
    const graph = JSON.parse(jsonLdEl?.textContent ?? '{}') as {
      '@graph': { '@type': string }[];
    };
    const types = graph['@graph'].map((node) => node['@type']);
    expect(types).toContain('Organization');
    expect(types).toContain('ProfessionalService');
    expect(types).toContain('LocalBusiness');
    expect(types).toContain('BreadcrumbList');
    expect(types).toContain('FAQPage');
  });

  it('TEST-006: manages granular GDPR/CCPA consent signals cleanly', () => {
    const consent = TestBed.inject(ConsentService);
    expect(consent.preferences().essential).toBe(true);
    consent.saveCustom(true, false);
    expect(consent.preferences().decided).toBe(true);
    expect(consent.preferences().analytics).toBe(true);
    expect(consent.preferences().aiTelemetry).toBe(false);
    consent.rejectOptional();
    expect(consent.preferences().analytics).toBe(false);
  });

  // ── Task 7: canonical/hreflang for untranslated English-only SEO pages ──────

  it('TEST-007: ?lang=fr → clean English canonical; no ?lang=/de/es/fr hreflang for untranslated pages; x-default', () => {
    const seo = TestBed.inject(SeoMetaService);
    const head = document.head;

    for (const path of [
      '/vs/competitor-a?lang=fr',
      '/guides/angular-ssr-marketing?lang=fr',
      '/alternatives/competitor-a?lang=fr',
    ]) {
      seo.updateForPath(path);

      const canonical = head.querySelector('link[rel="canonical"]')?.getAttribute('href') ?? '';
      // canonical strips query (`normalizeUrlPath` splits `?`); clean English canonical
      expect(canonical.endsWith(path.split('?')[0])).toBe(true);
      expect(canonical).not.toContain('lang=');
      expect(canonical).not.toContain('lang=fr');

      const alternates = Array.from(head.querySelectorAll('link[rel="alternate"][hreflang]'));
      // no `?lang=` hreflangs at all for untranslated English-only pages
      expect(alternates.some((a) => (a.getAttribute('href') ?? '').includes('lang='))).toBe(false);
      // no `de`/`es`/`fr` hreflang
      expect(alternates.some((a) => /^(de|es|fr)/i.test(a.getAttribute('hreflang') ?? ''))).toBe(false);
      // `x-default` → English canonical
      const xDefault = alternates.find((a) => a.getAttribute('hreflang') === 'x-default');
      expect(xDefault).toBeTruthy();
      expect(xDefault?.getAttribute('href')).toBe(canonical);
    }
  });

  it('TEST-008: emitLangAlternates!==false + locale translated gate `SUPPORTED_LOCALES` ?lang= hreflang; x-default always', () => {
    const seo = TestBed.inject(SeoMetaService);
    const head = document.head;

    // `translatedLocales` filters per-locale hreflang; untranslated locales skipped
    vi.spyOn(seo, 'resolveRouteSeo').mockReturnValue({
      title: 't',
      description: 'd',
      canonicalPath: '/vs/competitor-a',
      breadcrumbName: 'b',
      emitLangAlternates: true,
      translatedLocales: ['en', 'fr'],
    });
    seo.updateForPath('/vs/competitor-a?lang=fr');

    const hreflangs = () =>
      Array.from(head.querySelectorAll('link[rel="alternate"][hreflang]')).map((a) => a.getAttribute('hreflang'));
    const langHrefs = () =>
      Array.from(head.querySelectorAll('link[rel="alternate"][hreflang]'))
        .map((a) => a.getAttribute('href') ?? '')
        .filter((h) => h.includes('lang='));

    expect(hreflangs()).toContain('x-default');
    expect(hreflangs()).toContain('en-CA');
    expect(hreflangs()).toContain('fr-CA');
    expect(hreflangs()).not.toContain('de-DE');
    expect(hreflangs()).not.toContain('es-ES');
    expect(langHrefs().every((h) => /lang=(en|fr)$/.test(h))).toBe(true);

    // `emitLangAlternates:false` → no `?lang=` alternates; `x-default` kept
    vi.spyOn(seo, 'resolveRouteSeo').mockReturnValue({
      title: 't',
      description: 'd',
      canonicalPath: '/vs/competitor-a',
      breadcrumbName: 'b',
      emitLangAlternates: false,
    });
    seo.updateForPath('/vs/competitor-a');

    expect(langHrefs().length).toBe(0);
    expect(hreflangs()).not.toContain('de-DE');
    expect(hreflangs()).not.toContain('fr-CA');
    expect(hreflangs()).not.toContain('es-ES');
    expect(hreflangs()).toContain('x-default');
  });

  it('TEST-009: existing translated pages keep SUPPORTED_LOCALES ?lang= hreflang + x-default', () => {
    const seo = TestBed.inject(SeoMetaService);
    const head = document.head;

    seo.updateForPath('/l/architecture');

    const hreflangs = Array.from(head.querySelectorAll('link[rel="alternate"][hreflang]')).map((a) =>
      a.getAttribute('hreflang'),
    );
    expect(hreflangs).toContain('en-CA');
    expect(hreflangs).toContain('de-DE');
    expect(hreflangs).toContain('es-ES');
    expect(hreflangs).toContain('fr-CA');
    expect(hreflangs).toContain('x-default');
  });
});
