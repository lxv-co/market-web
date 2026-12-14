import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ComputeLedger } from '../components/compute-ledger';
import { DefenseDossier } from '../components/defense-dossier';
import { LeadCapture } from '../components/lead-capture';
import { MaterialsDossier } from '../components/materials-dossier';
import { PlatformPillar } from '../components/platform-pillar';
import { PowerLedger } from '../components/power-ledger';
import { PricingEstimator } from '../components/pricing-estimator';
import { TablerIcon } from '../components/tabler-icon';
import { LeadBotService } from '../core/lead-bot.service';
import { LocaleStore } from '../core/locale.store';
import { type CommercialPillarSlug, PILLAR_METADATA } from '../core/portal-pillars.data';

@Component({
  selector: 'app-pillar-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    TablerIcon,
    PlatformPillar,
    PricingEstimator,
    ComputeLedger,
    PowerLedger,
    DefenseDossier,
    MaterialsDossier,
    LeadCapture,
  ],
  template: `
    @if (meta(); as copy) {
      <article class="py-12 px-6 max-w-7xl mx-auto space-y-14 relative z-10">
        <!-- Breadcrumb & Return Link -->
        <div class="flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" class="flex items-center gap-2 text-xs text-[#8C94A8]">
            <a routerLink="/" class="hover:text-[#3EB991] transition-colors">
              {{ localeStore.bundle().organization.brandName }}
            </a>
            <span aria-hidden="true">/</span>
            <span class="text-[#F5FFFA]">{{ copy.breadcrumb }}</span>
          </nav>

          <a
            routerLink="/"
            class="text-xs font-medium text-[#20B2AA] hover:text-[#3EB991] inline-flex items-center gap-1.5 transition-colors"
          >
            <span>Return to Root Hub</span>
            <app-tabler-icon name="arrow-right" [size]="14" />
          </a>
        </div>

        <!-- Pillar Executive Header -->
        <header class="roman-glass-elevated rounded-2xl p-8 sm:p-10 space-y-6">
          <p class="text-xs font-mono tracking-wide text-[#3EB991]">
            {{ copy.eyebrow }}
          </p>
          <h1 class="font-heading text-3xl sm:text-5xl font-bold text-[#F5FFFA] tracking-tight leading-[1.12] max-w-4xl text-balance">
            {{ copy.headline }}
          </h1>
          <p class="text-base sm:text-lg text-[#CFD2DC] font-light leading-relaxed max-w-[70ch]">
            {{ copy.subheadline }}
          </p>

          <div class="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              (click)="triggerPrimaryAction()"
              class="min-h-11 px-6 py-3 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-sm font-semibold transition-colors glow-patina inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>{{ copy.primaryCta }}</span>
              <app-tabler-icon name="arrow-right" [size]="16" />
            </button>

            @if (copy.slug !== 'defense') {
              <a
                [routerLink]="copy.secondaryRoute"
                class="min-h-11 px-5 py-3 rounded-lg roman-glass hover:bg-[#1f1f24] text-sm font-medium text-[#F5FFFA] transition-colors inline-flex items-center gap-2 whitespace-nowrap"
              >
                <span>{{ copy.secondaryCta }}</span>
                <app-tabler-icon name="arrow-up-right" [size]="16" iconClass="text-[#20B2AA]" />
              </a>
            }
          </div>
        </header>

        <!-- Dedicated Anti-Cringe Proof Engine for Route -->
        @switch (copy.slug) {
          @case ('platform') {
            <app-platform-pillar />
          }
          @case ('pricing') {
            <app-pricing-estimator />
          }
          @case ('compute') {
            <app-compute-ledger />
          }
          @case ('power') {
            <app-power-ledger />
          }
          @case ('defense') {
            <app-defense-dossier />
          }
          @case ('materials') {
            <app-materials-dossier />
          }
        }
      </article>

      <!-- Briefing / NDA Intake Studio -->
      <app-lead-capture />
    }
  `,
})
export class PillarPage {
  readonly localeStore = inject(LocaleStore);
  private readonly leadBot = inject(LeadBotService);
  private readonly doc = inject(DOCUMENT);

  readonly pillar = input<CommercialPillarSlug>('platform');

  readonly meta = computed(() => PILLAR_METADATA[this.pillar()] ?? PILLAR_METADATA.platform);

  triggerPrimaryAction(): void {
    const m = this.meta();
    const scopes = this.localeStore.bundle().contact.serviceScopes;
    const scope = scopes[m.trackIndex] ?? m.headline;
    this.leadBot.selectTrack(scope);
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
