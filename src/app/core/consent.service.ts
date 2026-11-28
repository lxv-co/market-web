import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

export interface ConsentPreferences {
  essential: true;
  analytics: boolean;
  aiTelemetry: boolean;
  decided: boolean;
  updatedAt: string | null;
}

const CONSENT_STORAGE_KEY = 'sovereign.consentPreferences.v1';

@Injectable({
  providedIn: 'root',
})
export class ConsentService {
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  readonly preferences = signal<ConsentPreferences>({
    essential: true,
    analytics: false,
    aiTelemetry: false,
    decided: false,
    updatedAt: null,
  });

  readonly preferencesModalOpen = signal(false);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.restoreFromStorage();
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
