import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  computed,
  inject,
  Injectable,
  makeStateKey,
  PLATFORM_ID,
  REQUEST,
  signal,
  TransferState,
} from '@angular/core';
import {
  detectJurisdiction,
  type JurisdictionAssessment,
  type JurisdictionInputSignals,
} from './eu-jurisdiction';

export interface ConsentPreferences {
  essential: true;
  analytics: boolean;
  aiTelemetry: boolean;
  decided: boolean;
  updatedAt: string | null;
}

const CONSENT_STORAGE_KEY = 'sovereign.consentPreferences.v1';
const JURISDICTION_STATE_KEY = makeStateKey<JurisdictionAssessment>('sovereign.jurisdiction.v1');

const DEFAULT_ASSESSMENT: JurisdictionAssessment = {
  region: 'NON_EU',
  bannerRequired: false,
  countryCode: null,
  timeZone: null,
  signalSource: 'default',
  gpcActive: false,
};

@Injectable({
  providedIn: 'root',
})
export class ConsentService {
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly req = inject(REQUEST, { optional: true });
  private readonly transferState = inject(TransferState);

  readonly preferences = signal<ConsentPreferences>({
    essential: true,
    analytics: false,
    aiTelemetry: false,
    decided: false,
    updatedAt: null,
  });

  readonly jurisdiction = signal<JurisdictionAssessment>(this.resolveInitialJurisdiction());

  readonly preferencesModalOpen = signal(false);

  // Strict ePrivacy/GDPR gating: proactive floating notice is rendered only for EU/EEA/UK/CH visitors
  readonly shouldShowBanner = computed(
    () =>
      this.jurisdiction().bannerRequired &&
      !this.preferences().decided &&
      !this.preferencesModalOpen(),
  );

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.restoreFromStorage();

      if (this.transferState.hasKey(JURISDICTION_STATE_KEY)) {
        afterNextRender(() => {
          this.refineJurisdictionInBrowser();
        });
      }
    }
  }

  acceptOptional(): void {
    this.persist({
      essential: true,
      analytics: true,
      aiTelemetry: true,
      decided: true,
      updatedAt: new Date().toISOString(),
    });
    this.preferencesModalOpen.set(false);
  }

  rejectOptional(): void {
    this.persist({
      essential: true,
      analytics: false,
      aiTelemetry: false,
      decided: true,
      updatedAt: new Date().toISOString(),
    });
    this.preferencesModalOpen.set(false);
  }

  saveCustom(analytics: boolean, aiTelemetry: boolean): void {
    this.persist({
      essential: true,
      analytics,
      aiTelemetry,
      decided: true,
      updatedAt: new Date().toISOString(),
    });
    this.preferencesModalOpen.set(false);
  }

  openPreferences(): void {
    this.preferencesModalOpen.set(true);
  }

  closePreferences(): void {
    this.preferencesModalOpen.set(false);
  }

  applyJurisdictionSignals(signals: JurisdictionInputSignals): JurisdictionAssessment {
    const assessed = detectJurisdiction(signals);
    this.jurisdiction.set(assessed);
    return assessed;
  }

  private resolveInitialJurisdiction(): JurisdictionAssessment {
    if (this.transferState.hasKey(JURISDICTION_STATE_KEY)) {
      return this.transferState.get(JURISDICTION_STATE_KEY, DEFAULT_ASSESSMENT);
    }

    if (!isPlatformBrowser(this.platformId)) {
      const serverAssessed = this.evaluateServerJurisdiction();
      this.transferState.set(JURISDICTION_STATE_KEY, serverAssessed);
      return serverAssessed;
    }

    return this.evaluateBrowserJurisdiction();
  }

  private evaluateServerJurisdiction(): JurisdictionAssessment {
    if (!this.req) return DEFAULT_ASSESSMENT;
    try {
      const url = new URL(this.req.url);
      const override = url.searchParams.get('region') ?? url.searchParams.get('jurisdiction');
      return detectJurisdiction({
        queryOverride: override,
        headers: this.req.headers,
      });
    } catch {
      return DEFAULT_ASSESSMENT;
    }
  }

  private evaluateBrowserJurisdiction(): JurisdictionAssessment {
    const win = this.doc?.defaultView as
      | (Window & { navigator: Navigator & { globalPrivacyControl?: boolean } })
      | null
      | undefined;

    let queryOverride: string | null = null;
    try {
      if (this.doc?.location?.search) {
        const params = new URLSearchParams(this.doc.location.search);
        queryOverride = params.get('region') ?? params.get('jurisdiction');
      }
    } catch {
      queryOverride = null;
    }

    let timeZone: string | null = null;
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? null;
    } catch {
      timeZone = null;
    }

    const languages = win?.navigator?.languages ?? (win?.navigator?.language ? [win.navigator.language] : []);
    const navigatorGpc = Boolean(win?.navigator?.globalPrivacyControl);

    return detectJurisdiction({
      queryOverride,
      timeZone,
      languages,
      navigatorGpc,
    });
  }

  private refineJurisdictionInBrowser(): void {
    const current = this.jurisdiction();
    const browserEval = this.evaluateBrowserJurisdiction();

    if (browserEval.signalSource === 'override') {
      this.jurisdiction.set(browserEval);
      return;
    }

    if (current.signalSource === 'edge-header') {
      // Preserve authoritative server/CDN country code while enriching client timezone & GPC flag
      this.jurisdiction.set({
        ...current,
        timeZone: browserEval.timeZone ?? current.timeZone,
        gpcActive: current.gpcActive || browserEval.gpcActive,
      });
      return;
    }

    this.jurisdiction.set({
      ...browserEval,
      gpcActive: current.gpcActive || browserEval.gpcActive,
    });
  }

  private persist(next: ConsentPreferences): void {
    this.preferences.set(next);
    try {
      this.doc.defaultView?.localStorage?.setItem(CONSENT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable
    }
  }

  private restoreFromStorage(): void {
    try {
      const raw = this.doc.defaultView?.localStorage?.getItem(CONSENT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<ConsentPreferences>;
      this.preferences.set({
        essential: true,
        analytics: Boolean(parsed.analytics),
        aiTelemetry: Boolean(parsed.aiTelemetry),
        decided: Boolean(parsed.decided),
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : null,
      });
    } catch {
      // Malformed storage ignored cleanly
    }
  }
}
