import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../core/consent.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-cookie-consent-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon, RouterLink],
  template: `
    @if (!consent.preferences().decided && !consent.preferencesModalOpen()) {
      <aside
        role="region"
        aria-label="Cookie consent"
        class="fixed bottom-3 inset-x-3 z-40 max-w-4xl mx-auto roman-glass-elevated rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div class="flex items-start gap-2.5 min-w-0">
          <app-tabler-icon name="cookie" [size]="18" iconClass="text-[#3EB991] mt-0.5 shrink-0" />
          <p class="text-xs text-[#CFD2DC] leading-snug">
            <strong class="text-[#F5FFFA] font-medium">{{ localeStore.bundle().cookieConsent.bannerTitle }}:</strong>
            {{ localeStore.bundle().cookieConsent.bannerBody }}
          </p>
        </div>
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            (click)="openPreferences()"
            class="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors whitespace-nowrap cursor-pointer"
          >
            {{ localeStore.bundle().cookieConsent.managePreferences }}
          </button>
          <button
            type="button"
            (click)="consent.rejectOptional()"
            class="px-3 py-1.5 rounded-lg border border-[#20B2AA]/60 text-xs text-[#F5FFFA] hover:bg-[#20B2AA]/15 transition-colors whitespace-nowrap cursor-pointer"
          >
            {{ localeStore.bundle().cookieConsent.rejectOptional }}
          </button>
          <button
            type="button"
            (click)="consent.acceptOptional()"
            class="px-3.5 py-1.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
          >
            {{ localeStore.bundle().cookieConsent.acceptAll }}
          </button>
        </div>
      </aside>
    }

    @if (consent.preferencesModalOpen()) {
      <div
        class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-dialog-title"
        (keydown.escape)="consent.closePreferences()"
      >
        <div class="roman-glass-elevated rounded-xl max-w-lg w-full p-6 space-y-5">
          <div class="flex items-center justify-between gap-4">
            <h3 id="consent-dialog-title" class="font-heading text-lg font-semibold text-[#F5FFFA]">
              {{ localeStore.bundle().cookieConsent.managePreferences }}
            </h3>
            <button
              type="button"
              (click)="consent.closePreferences()"
              aria-label="Close consent dialog"
              class="p-1.5 rounded-lg text-[#8C94A8] hover:text-[#F5FFFA] hover:bg-white/5 transition-colors cursor-pointer"
            >
              <app-tabler-icon name="x" [size]="18" />
            </button>
          </div>

          <div class="space-y-3">
            <div class="p-3.5 rounded-lg bg-[#12141A] border border-white/10 flex items-start justify-between gap-4">
              <div class="space-y-1">
                <div class="text-sm font-medium text-[#F5FFFA]">
                  {{ localeStore.bundle().cookieConsent.essentialTitle }}
                </div>
                <p class="text-xs text-[#8C94A8]">
                  {{ localeStore.bundle().cookieConsent.essentialDesc }}
                </p>
              </div>
              <span class="text-xs font-mono text-[#3EB991] shrink-0">Active</span>
            </div>

            <label class="p-3.5 rounded-lg bg-[#12141A] border border-white/10 flex items-start justify-between gap-4 cursor-pointer">
              <div class="space-y-1">
                <div class="text-sm font-medium text-[#F5FFFA]">
                  {{ localeStore.bundle().cookieConsent.analyticsTitle }}
                </div>
                <p class="text-xs text-[#8C94A8]">
                  {{ localeStore.bundle().cookieConsent.analyticsDesc }}
                </p>
              </div>
              <input
                type="checkbox"
                [checked]="draftAnalytics()"
                (change)="toggleAnalytics($event)"
                class="mt-1 h-4 w-4 accent-[#3EB991] cursor-pointer"
              />
            </label>

            <label class="p-3.5 rounded-lg bg-[#12141A] border border-white/10 flex items-start justify-between gap-4 cursor-pointer">
              <div class="space-y-1">
                <div class="text-sm font-medium text-[#F5FFFA]">
                  {{ localeStore.bundle().cookieConsent.aiTelemetryTitle }}
                </div>
                <p class="text-xs text-[#8C94A8]">
                  {{ localeStore.bundle().cookieConsent.aiTelemetryDesc }}
                </p>
              </div>
              <input
                type="checkbox"
                [checked]="draftAiTelemetry()"
                (change)="toggleAiTelemetry($event)"
                class="mt-1 h-4 w-4 accent-[#3EB991] cursor-pointer"
              />
            </label>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
            <a
              routerLink="/legal/cookies"
              (click)="consent.closePreferences()"
              class="text-xs text-[#20B2AA] hover:underline"
            >
              {{ localeStore.bundle().legal.cookies.title }}
            </a>
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="consent.rejectOptional()"
                class="px-3.5 py-2 rounded-lg border border-white/15 text-xs text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors cursor-pointer"
              >
                {{ localeStore.bundle().cookieConsent.rejectOptional }}
              </button>
              <button
                type="button"
                (click)="saveCustom()"
                class="px-4 py-2 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors cursor-pointer"
              >
                {{ localeStore.bundle().cookieConsent.savePreferences }}
              </button>
            </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class CookieConsentBar {
  readonly consent = inject(ConsentService);
  readonly localeStore = inject(LocaleStore);

  readonly draftAnalytics = signal(this.consent.preferences().analytics);
  readonly draftAiTelemetry = signal(this.consent.preferences().aiTelemetry);

  openPreferences(): void {
    this.draftAnalytics.set(this.consent.preferences().analytics);
    this.draftAiTelemetry.set(this.consent.preferences().aiTelemetry);
    this.consent.openPreferences();
  }

  toggleAnalytics(event: Event): void {
    this.draftAnalytics.set((event.target as HTMLInputElement).checked);
  }

  toggleAiTelemetry(event: Event): void {
    this.draftAiTelemetry.set((event.target as HTMLInputElement).checked);
  }

  saveCustom(): void {
    this.consent.saveCustom(this.draftAnalytics(), this.draftAiTelemetry());
  }
}
