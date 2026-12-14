import { ChangeDetectionStrategy, Component, computed, inject, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../core/consent.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-cookie-consent-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon, RouterLink],
  template: `
    @if (consent.shouldShowBanner()) {
      <aside
        role="region"
        aria-labelledby="consent-banner-title"
        class="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[440px] z-40 roman-glass-elevated rounded-xl p-5 space-y-4 transition-all duration-300"
      >
        <div class="flex items-start justify-between gap-3">
          <div class="space-y-1.5 min-w-0">
            <div class="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#20B2AA]">
              <app-tabler-icon name="shield-lock" [size]="15" iconClass="text-[#3EB991] shrink-0" />
              <span>{{ localeStore.bundle().cookieConsent.eyebrowEu }}</span>
              @if (jurisdictionContext()) {
                <span aria-hidden="true">·</span>
                <span class="tabular-nums text-[#8C94A8]">{{ jurisdictionContext() }}</span>
              }
            </div>
            <h2
              id="consent-banner-title"
              class="font-heading text-base font-semibold text-[#F5FFFA] tracking-tight"
            >
              {{ localeStore.bundle().cookieConsent.bannerTitle }}
            </h2>
          </div>

          <button
            type="button"
            (click)="consent.rejectOptional()"
            [attr.aria-label]="localeStore.bundle().cookieConsent.rejectOptional"
            class="p-1.5 -mt-1 -mr-1 rounded-lg text-[#8C94A8] hover:text-[#F5FFFA] hover:bg-white/5 transition-colors cursor-pointer"
          >
            <app-tabler-icon name="x" [size]="16" />
          </button>
        </div>

        <p class="text-xs text-[#CFD2DC] font-light leading-relaxed">
          {{ localeStore.bundle().cookieConsent.bannerBody }}
        </p>

        @if (consent.jurisdiction().gpcActive) {
          <p class="text-[11px] text-[#3EB991] pt-2 border-t border-white/10 leading-snug">
            {{ localeStore.bundle().cookieConsent.gpcActiveNotice }}
          </p>
        }

        <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
          <button
            type="button"
            (click)="openPreferences()"
            class="min-h-10 px-2.5 py-2 rounded-lg text-xs text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <app-tabler-icon name="adjustments" [size]="15" />
            <span>{{ localeStore.bundle().cookieConsent.inspectStorageCta }}</span>
          </button>

          <div class="flex items-center gap-2">
            <button
              type="button"
              (click)="consent.rejectOptional()"
              class="min-h-10 px-3 py-2 rounded-lg border border-white/20 text-xs font-medium text-[#F5FFFA] hover:border-[#20B2AA]/70 hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
            >
              {{ localeStore.bundle().cookieConsent.rejectOptional }}
            </button>
            <button
              type="button"
              (click)="consent.acceptOptional()"
              class="min-h-10 px-3.5 py-2 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              {{ localeStore.bundle().cookieConsent.acceptAll }}
            </button>
          </div>
        </div>
      </aside>
    }

    @if (consent.preferencesModalOpen()) {
      <div
        class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-dialog-title"
        (click)="onBackdropClick($event)"
        (keydown.escape)="consent.closePreferences()"
      >
        <div class="roman-glass-elevated rounded-xl max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
          <!-- Header -->
          <div class="flex items-start justify-between gap-4 pb-4 border-b border-white/10">
            <div class="space-y-1">
              <div class="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#20B2AA]">
                <app-tabler-icon name="shield-lock" [size]="15" iconClass="text-[#3EB991] shrink-0" />
                <span>{{ regionEyebrow() }}</span>
              </div>
              <h3 id="consent-dialog-title" class="font-heading text-lg font-semibold text-[#F5FFFA]">
                {{ localeStore.bundle().cookieConsent.managePreferences }}
              </h3>
              <p class="text-xs text-[#8C94A8] leading-relaxed">
                {{ localeStore.bundle().cookieConsent.drawerSubtitle }}
              </p>
            </div>
            <button
              type="button"
              (click)="consent.closePreferences()"
              [attr.aria-label]="localeStore.bundle().cookieConsent.closeLabel"
              class="p-2 rounded-lg text-[#8C94A8] hover:text-[#F5FFFA] hover:bg-white/5 transition-colors cursor-pointer"
            >
              <app-tabler-icon name="x" [size]="18" />
            </button>
          </div>

          <!-- Live Jurisdiction & Rule Telemetry -->
          <dl class="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-white/10 text-xs">
            <div class="space-y-1">
              <dt class="text-[#8C94A8]">{{ localeStore.bundle().cookieConsent.jurisdictionLabel }}</dt>
              <dd class="text-[#F5FFFA] font-medium tabular-nums">
                {{ regionSummary() }}
              </dd>
            </div>
            <div class="space-y-1">
              <dt class="text-[#8C94A8]">{{ localeStore.bundle().cookieConsent.frameworkLabel }}</dt>
              <dd class="text-[#F5FFFA] font-medium">
                {{ frameworkLabel() }}
              </dd>
            </div>
            <div class="space-y-1">
              <dt class="text-[#8C94A8]">{{ localeStore.bundle().cookieConsent.signalSourceLabel }}</dt>
              <dd class="font-mono text-[#3EB991]">
                {{ signalSourceLabel() }}
              </dd>
            </div>
          </dl>

          @if (consent.jurisdiction().gpcActive) {
            <div class="pb-4 border-b border-white/10 flex items-start gap-2.5 text-xs text-[#3EB991]">
              <app-tabler-icon name="shield-lock" [size]="16" iconClass="shrink-0 mt-0.5" />
              <span>{{ localeStore.bundle().cookieConsent.gpcActiveNotice }}</span>
            </div>
          }

          <!-- Browser Key & Toggleable Diagnostics Inventory -->
          <div class="space-y-3">
            <h4 class="text-xs font-medium uppercase tracking-wider text-[#8C94A8]">
              {{ localeStore.bundle().cookieConsent.storageInventoryHeading }}
            </h4>

            <div class="divide-y divide-white/10 border-y border-white/10">
              <div class="py-3.5 flex items-start justify-between gap-4">
                <div class="space-y-1 min-w-0">
                  <div class="text-sm font-medium text-[#F5FFFA]">
                    {{ localeStore.bundle().cookieConsent.essentialTitle }}
                  </div>
                  <p class="text-xs text-[#8C94A8] leading-relaxed">
                    {{ localeStore.bundle().cookieConsent.essentialDesc }}
                  </p>
                </div>
                <span class="text-xs font-mono text-[#3EB991] shrink-0 pt-0.5">
                  {{ localeStore.bundle().cookieConsent.activeLabel }}
                </span>
              </div>

              <label class="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
                <div class="space-y-1 min-w-0">
                  <div class="text-sm font-medium text-[#F5FFFA]">
                    {{ localeStore.bundle().cookieConsent.analyticsTitle }}
                  </div>
                  <p class="text-xs text-[#8C94A8] leading-relaxed">
                    {{ localeStore.bundle().cookieConsent.analyticsDesc }}
                  </p>
                </div>
                <input
                  type="checkbox"
                  [checked]="draftAnalytics()"
                  (change)="toggleAnalytics($event)"
                  class="mt-1 h-4 w-4 accent-[#3EB991] shrink-0 cursor-pointer"
                />
              </label>

              <label class="py-3.5 flex items-start justify-between gap-4 cursor-pointer">
                <div class="space-y-1 min-w-0">
                  <div class="text-sm font-medium text-[#F5FFFA]">
                    {{ localeStore.bundle().cookieConsent.aiTelemetryTitle }}
                  </div>
                  <p class="text-xs text-[#8C94A8] leading-relaxed">
                    {{ localeStore.bundle().cookieConsent.aiTelemetryDesc }}
                  </p>
                </div>
                <input
                  type="checkbox"
                  [checked]="draftAiTelemetry()"
                  (change)="toggleAiTelemetry($event)"
                  class="mt-1 h-4 w-4 accent-[#3EB991] shrink-0 cursor-pointer"
                />
              </label>
            </div>
          </div>

          <!-- Radical Honesty & Residency Footnote -->
          <div class="space-y-1.5 text-xs text-[#8C94A8] leading-relaxed">
            <p class="text-[#CFD2DC]">{{ localeStore.bundle().cookieConsent.zeroAdTechNote }}</p>
            <p>{{ localeStore.bundle().cookieConsent.custodyNote }}</p>
          </div>

          <!-- Footer Actions -->
          <div class="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10">
            <a
              routerLink="/legal/cookies"
              (click)="consent.closePreferences()"
              class="text-xs text-[#20B2AA] hover:underline whitespace-nowrap"
            >
              {{ localeStore.bundle().legal.cookies.title }}
            </a>
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="consent.rejectOptional()"
                class="min-h-10 px-3.5 py-2 rounded-lg border border-white/15 text-xs text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors whitespace-nowrap cursor-pointer"
              >
                {{ localeStore.bundle().cookieConsent.rejectOptional }}
              </button>
              <button
                type="button"
                (click)="saveCustom()"
                class="min-h-10 px-4 py-2 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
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

  readonly draftAnalytics = linkedSignal(() => this.consent.preferences().analytics);
  readonly draftAiTelemetry = linkedSignal(() => this.consent.preferences().aiTelemetry);

  readonly jurisdictionContext = computed(() => {
    const j = this.consent.jurisdiction();
    return j.countryCode ?? j.timeZone ?? '';
  });

  readonly regionEyebrow = computed(() =>
    this.consent.jurisdiction().bannerRequired
      ? this.localeStore.bundle().cookieConsent.eyebrowEu
      : this.localeStore.bundle().cookieConsent.eyebrowNonEu,
  );

  readonly regionSummary = computed(() => {
    const j = this.consent.jurisdiction();
    const base = j.bannerRequired
      ? this.localeStore.bundle().cookieConsent.euRegionLabel
      : this.localeStore.bundle().cookieConsent.nonEuRegionLabel;
    const detail = j.countryCode ?? j.timeZone;
    return detail ? `${base} (${detail})` : base;
  });

  readonly frameworkLabel = computed(() =>
    this.consent.jurisdiction().bannerRequired
      ? this.localeStore.bundle().cookieConsent.euFrameworkName
      : this.localeStore.bundle().cookieConsent.nonEuFrameworkName,
  );

  readonly signalSourceLabel = computed(() => {
    const source = this.consent.jurisdiction().signalSource;
    return this.localeStore.bundle().cookieConsent.signalLabels[source];
  });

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

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.consent.closePreferences();
    }
  }
}
