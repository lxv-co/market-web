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
import { ComputeLedger } from './components/compute-ledger';
import { CookieConsentBar } from './components/cookie-consent-bar';
import { DefenseDossier } from './components/defense-dossier';
import { LeadCapture } from './components/lead-capture';
import { PlatformPillar } from './components/platform-pillar';
import { PricingEstimator } from './components/pricing-estimator';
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
      imports: [App, LeadCapture, CookieConsentBar],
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
      serviceScope: 'Canadian Bare-Metal Compute & Data Residency',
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
      serviceScope: 'Canadian Bare-Metal Compute & Data Residency',
      budget: '$1M – $5M Node Deployment',
      message: 'Evaluating Canadian bare-metal compute custody.',
      consentAccepted: true,
    });

    await component.onSubmit();
    await fixture.whenStable();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Consultation Request Confirmed');
    expect(text).toContain('inq_test_991');
    expect(text).toContain('Canadian Bare-Metal Compute & Data Residency');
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

  it('TEST-005: orchestrates dynamic SEO metadata, route-scoped Schema.org JSON-LD, and 404 noindex', () => {
    const seo = TestBed.inject(SeoMetaService);
    const structured = TestBed.inject(StructuredDataService);
    const locale = TestBed.inject(LocaleStore);
    expect(locale.activeLocale()).toBe('en');

    // Legal routes should NOT emit FAQPage rich results
    seo.updateForPath('/legal/dpa');
    structured.renderJsonLdGraph();

    expect(document.title).toContain('GDPR Data Processing Agreement');
    const canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    expect(canonical?.getAttribute('href')).toContain('/legal/dpa');

    const dpaJsonLdEl = document.head.querySelector('#schema-org-graph');
    expect(dpaJsonLdEl).not.toBeNull();
    const dpaGraph = JSON.parse(dpaJsonLdEl?.textContent ?? '{}') as {
      '@graph': { '@type': string }[];
    };
    const dpaTypes = dpaGraph['@graph'].map((node) => node['@type']);
    expect(dpaTypes).toContain('Organization');
    expect(dpaTypes).toContain('ProfessionalService');
    expect(dpaTypes).toContain('LocalBusiness');
    expect(dpaTypes).toContain('BreadcrumbList');
    expect(dpaTypes).not.toContain('FAQPage');

    // Landing home route emits FAQPage + SpeakableSpecification
    seo.updateForPath('/');
    structured.renderJsonLdGraph();
    const homeGraph = JSON.parse(
      document.head.querySelector('#schema-org-graph')?.textContent ?? '{}',
    ) as { '@graph': { '@type': string }[] };
    const homeTypes = homeGraph['@graph'].map((node) => node['@type']);
    expect(homeTypes).toContain('FAQPage');

    // 404 / not-found removes canonical/hreflang links and enforces noindex, nofollow
    seo.updateForPath('/unknown-route');
    structured.renderJsonLdGraph();
    expect(document.head.querySelector('link[rel="canonical"]')).toBeNull();
    expect(document.head.querySelectorAll('link[rel="alternate"]').length).toBe(0);
    const robotsMeta = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
    expect(robotsMeta?.content).toBe('noindex, nofollow');
  });

  it('TEST-006: gates consent notice strictly to EU/EEA visitors and manages Storage Ledger state', () => {
    const fixture = TestBed.createComponent(CookieConsentBar);
    const consent = TestBed.inject(ConsentService);

    // Clear prior storage & force non-EU Canadian posture
    window.localStorage.removeItem('sovereign.consentPreferences.v1');
    consent.preferences.set({
      essential: true,
      analytics: false,
      aiTelemetry: false,
      decided: false,
      updatedAt: null,
    });
    consent.applyJurisdictionSignals({
      headers: { 'cf-ipcountry': 'CA' },
      timeZone: 'America/Edmonton',
    });
    fixture.detectChanges();

    expect(consent.shouldShowBanner()).toBe(false);
    expect((fixture.nativeElement as HTMLElement).querySelector('aside[role="region"]')).toBeNull();

    // Activate EU/EEA visitor signal -> non-intrusive Verdigris ePrivacy notice renders
    consent.applyJurisdictionSignals({
      headers: { 'cf-ipcountry': 'DE', 'sec-gpc': '1' },
      timeZone: 'Europe/Berlin',
    });
    fixture.detectChanges();

    expect(consent.shouldShowBanner()).toBe(true);
    const bannerEl = (fixture.nativeElement as HTMLElement).querySelector('aside[role="region"]');
    expect(bannerEl).not.toBeNull();
    expect(bannerEl?.textContent).toContain('Zero Third-Party Trackers');
    expect(bannerEl?.textContent).toContain('DE');

    // Open Storage & Custody Ledger modal and inspect key inventory
    consent.openPreferences();
    fixture.detectChanges();
    const dialogEl = (fixture.nativeElement as HTMLElement).querySelector('div[role="dialog"]');
    expect(dialogEl).not.toBeNull();
    expect(dialogEl?.textContent).toContain('sovereign.consentPreferences.v1');
    expect(dialogEl?.textContent).toContain('lxv_lang');

    consent.saveCustom(true, false);
    fixture.detectChanges();
    expect(consent.preferences().decided).toBe(true);
    expect(consent.preferences().analytics).toBe(true);
    expect(consent.preferences().aiTelemetry).toBe(false);
    expect(consent.shouldShowBanner()).toBe(false);

    consent.rejectOptional();
    expect(consent.preferences().analytics).toBe(false);
  });

  it('TEST-007: resolves all 6 dedicated commercial pillar SEO metadata and route-scoped TechArticle graphs', () => {
    const seo = TestBed.inject(SeoMetaService);
    const structured = TestBed.inject(StructuredDataService);

    for (const path of ['/platform', '/pricing', '/compute', '/power', '/defense', '/materials']) {
      seo.updateForPath(path);
      structured.renderJsonLdGraph();

      const canonical = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
      expect(canonical?.getAttribute('href')).toContain(path);
      const robotsMeta = document.head.querySelector('meta[name="robots"]') as HTMLMetaElement | null;
      expect(robotsMeta?.content).toContain('index, follow');

      const graph = JSON.parse(
        document.head.querySelector('#schema-org-graph')?.textContent ?? '{}',
      ) as { '@graph': { '@type': string }[] };
      const types = graph['@graph'].map((n) => n['@type']);
      expect(types).not.toContain('FAQPage');
      if (path === '/compute' || path === '/power' || path === '/defense' || path === '/materials') {
        expect(types).toContain('TechArticle');
      }
    }
  });

  it('TEST-008: verifies interactive anti-cringe calculators (Lock & Fix, Pricing Estimator, Compute Egress, Defense Fleet)', () => {
    const platformFixture = TestBed.createComponent(PlatformPillar);
    platformFixture.detectChanges();
    expect(platformFixture.componentInstance.quarantined()).toBe(false);
    platformFixture.componentInstance.activateLockAndFix();
    platformFixture.detectChanges();
    expect(platformFixture.componentInstance.quarantined()).toBe(true);
    expect((platformFixture.nativeElement as HTMLElement).textContent).toContain('Quarantine Active');

    const pricingFixture = TestBed.createComponent(PricingEstimator);
    pricingFixture.detectChanges();
    pricingFixture.componentInstance.estimatorForm.setValue({
      staffCount: 20,
      seatRent: 120,
      hardCap: 400,
    });
    expect(pricingFixture.componentInstance.legacyMonthlyCost()).toBe(2400);
    expect(pricingFixture.componentInstance.annualHeadcountBleed()).toBe(28800);
    expect(pricingFixture.componentInstance.monthlyCapSavings()).toBe(2000);

    const computeFixture = TestBed.createComponent(ComputeLedger);
    computeFixture.detectChanges();
    computeFixture.componentInstance.selectVolume(100);
    expect(computeFixture.componentInstance.activeScenario().hyperscalerAnnualUsd).toBe(108000);
    expect(computeFixture.componentInstance.activeScenario().lxvMonthlyCad).toBe(0);

    const defenseFixture = TestBed.createComponent(DefenseDossier);
    defenseFixture.detectChanges();
    defenseFixture.componentInstance.setMultiplier(2);
    expect(defenseFixture.componentInstance.fleetCount()).toBe(16);
    expect((defenseFixture.nativeElement as HTMLElement).textContent).toContain('Helicopter (Right Tool for Vertical Hoist)');
  });
});
