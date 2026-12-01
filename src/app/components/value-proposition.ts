import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LeadBotService } from '../core/lead-bot.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

interface TabVisualSpec {
  imageUrl: string;
  boundaryTag: string;
  diligencePath: string;
  targetScope: string;
}

const TAB_VISUAL_MAP: Record<string, TabVisualSpec> = {
  power: {
    imageUrl: '/src/assets/images/hero_sovereign_architecture_1795349681508.jpg',
    boundaryTag: 'Primary Generation · Sealed Subsurface Exchange',
    diligencePath: 'Grid Interconnection & Storage Envelope (NDA)',
    targetScope: 'Clean Baseload Power & Infrastructure Capital',
  },
  compute: {
    imageUrl: '/src/assets/images/bento_local_inference_1795349680667.jpg',
    boundaryTag: 'Sovereign Residency · Direct Liquid Capture',
    diligencePath: 'Tenancy Isolation & Thermal Handoff Spec (NDA)',
    targetScope: 'Sovereign AI Compute & Data Residency',
  },
  minerals: {
    imageUrl: '/src/assets/images/enterprise_vault_studio_1795357996046.jpg',
    boundaryTag: 'Offtake Co-Location · Non-Fossil Thermal Supply',
    diligencePath: 'Extraction Kinetics & 180-Day Pilot Gates (NDA)',
    targetScope: 'Critical Minerals & Thermal Co-Location',
  },
  stewardship: {
    imageUrl: '/src/assets/images/enterprise_vault_studio_1795357996046.jpg',
    boundaryTag: 'Site Renewal · Circular Water Containment',
    diligencePath: 'AER / Municipal Corridor Assessment Portfolio (NDA)',
    targetScope: 'Municipal, Landowner & Regulatory Partnerships',
  },
};

@Component({
  selector: 'app-value-proposition',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon],
  template: `
    <section
      id="capabilities"
      aria-labelledby="value-prop-heading"
      class="py-20 px-6 relative border-t border-white/5"
    >
      <div class="max-w-7xl mx-auto space-y-12">
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
          <div class="max-w-2xl space-y-3">
            <p class="text-xs font-medium tracking-wider text-[#3EB991]">
              {{ localeStore.bundle().valueProps.eyebrow }}
            </p>
            <h2
              id="value-prop-heading"
              class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
            >
              {{ localeStore.bundle().valueProps.heading }}
            </h2>
            <p class="text-[#8C94A8] text-base font-light leading-relaxed">
              {{ localeStore.bundle().valueProps.subheading }}
            </p>
          </div>

          <!-- Accessible Tablist -->
          <div
            role="tablist"
            aria-label="Architecture capabilities"
            class="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-[#12141A] border border-white/10"
          >
            @for (tab of localeStore.bundle().valueProps.tabs; track tab.id; let idx = $index) {
              <button
                type="button"
                role="tab"
                [id]="'vp-tab-' + tab.id"
                [attr.aria-selected]="activeIndex() === idx"
                [attr.aria-controls]="'vp-panel-' + tab.id"
                (click)="activeIndex.set(idx)"
                class="px-3.5 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EB991]"
                [class.bg-[#3EB991]]="activeIndex() === idx"
                [class.text-[#0D0E12]]="activeIndex() === idx"
                [class.font-semibold]="activeIndex() === idx"
                [class.text-[#CFD2DC]]="activeIndex() !== idx"
                [class.hover:text-[#F5FFFA]]="activeIndex() !== idx"
              >
                {{ tab.label }}
              </button>
            }
          </div>
        </div>

        <!-- Layered Split Panel -->
        <div
          role="tabpanel"
          [id]="'vp-panel-' + activeTab().id"
          [attr.aria-labelledby]="'vp-tab-' + activeTab().id"
          class="roman-glass rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 lg:items-stretch"
        >
          <div class="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-8">
            <div class="space-y-5">
              <div class="text-xs font-medium text-[#20B2AA]">
                {{ activeTab().eyebrow }}
              </div>
              <h3 class="font-heading text-2xl sm:text-3xl font-semibold text-[#F5FFFA]">
                {{ activeTab().title }}
              </h3>
              <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed max-w-[65ch]">
                {{ activeTab().summary }}
              </p>

              <ul class="space-y-3 pt-2">
                @for (bullet of activeTab().bullets; track bullet) {
                  <li class="flex items-start gap-3 text-sm text-[#E3E2E7]">
                    <app-tabler-icon
                      name="check"
                      [size]="16"
                      iconClass="text-[#3EB991] mt-0.5 shrink-0"
                    />
                    <span>{{ bullet }}</span>
                  </li>
                }
              </ul>
            </div>

            <div class="pt-6 border-t border-white/10 flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <span class="font-heading text-2xl font-bold text-[#3EB991] tabular-nums">
                  {{ activeTab().metricValue }}
                </span>
                <span class="text-xs text-[#8C94A8] ml-3">
                  {{ activeTab().metricCaption }}
                </span>
              </div>
              <button
                type="button"
                (click)="routeActiveTrack()"
                class="text-xs font-medium text-[#20B2AA] hover:text-[#3EB991] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <span>{{ localeStore.bundle().hero.primaryCta }}</span>
                <app-tabler-icon name="arrow-right" [size]="14" />
              </button>
            </div>
          </div>

          <figure class="lg:col-span-5 relative min-h-[280px] bg-[#121317] flex flex-col justify-end overflow-hidden group">
            <div class="absolute inset-0 bg-gradient-to-tr from-[#6A0DAD]/15 via-[#20B2AA]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
            @if (!vaultImageFailed()) {
              <img
                [src]="activeVisual().imageUrl"
                [alt]="activeTab().title"
                width="1376"
                height="768"
                loading="lazy"
                decoding="async"
                referrerpolicy="no-referrer"
                (error)="vaultImageFailed.set(true)"
                class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
            } @else {
              <div class="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-center bg-gradient-to-br from-[#121317] via-[#1a1b20] to-[#0d0e12] border border-white/10">
                <app-tabler-icon name="building" [size]="36" iconClass="text-[#3EB991]" />
                <span class="text-xs text-[#8C94A8]">{{ localeStore.bundle().valueProps.visualCaption }}</span>
              </div>
            }
            <figcaption class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D0E12]/95 via-[#0D0E12]/70 to-transparent p-6 space-y-1.5">
              <div class="text-xs font-medium text-[#3EB991]">
                {{ activeVisual().boundaryTag }}
              </div>
              <div class="text-xs text-[#CFD2DC]">
                {{ activeVisual().diligencePath }}
              </div>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  `,
})
export class ValuePropositionSection {
  readonly localeStore = inject(LocaleStore);
  private readonly leadBot = inject(LeadBotService);
  private readonly doc = inject(DOCUMENT);

  readonly activeIndex = signal(0);
  readonly vaultImageFailed = signal(false);

  readonly activeTab = computed(() => {
    const tabs = this.localeStore.bundle().valueProps.tabs;
    return tabs[this.activeIndex()] ?? tabs[0];
  });

  readonly activeVisual = computed(() => {
    const id = this.activeTab().id;
    return TAB_VISUAL_MAP[id] ?? TAB_VISUAL_MAP['power'];
  });

  routeActiveTrack(): void {
    this.leadBot.selectTrack(this.activeVisual().targetScope);
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
