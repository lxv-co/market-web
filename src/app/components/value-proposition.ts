import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LeadBotService } from '../core/lead-bot.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

type TabKey = 'power' | 'compute' | 'minerals' | 'stewardship';

const TAB_IMAGE_MAP: Record<TabKey, { imageUrl: string; trackIndex: number }> = {
  power: {
    imageUrl: '/src/assets/images/hero_sovereign_architecture_1795349681508.jpg',
    trackIndex: 2,
  },
  compute: {
    imageUrl: '/src/assets/images/bento_local_inference_1795349680667.jpg',
    trackIndex: 0,
  },
  minerals: {
    imageUrl: '/src/assets/images/enterprise_vault_studio_1795357996046.jpg',
    trackIndex: 1,
  },
  stewardship: {
    imageUrl: '/src/assets/images/enterprise_vault_studio_1795357996046.jpg',
    trackIndex: 3,
  },
};

@Component({
  selector: 'app-value-proposition',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon, NgOptimizedImage],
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
            [attr.aria-label]="localeStore.bundle().valueProps.eyebrow"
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

        <!-- Layered Split Panels (all rendered in SSR DOM, inactive hidden visually) -->
        @for (tab of localeStore.bundle().valueProps.tabs; track tab.id; let idx = $index) {
          <div
            role="tabpanel"
            [id]="'vp-panel-' + tab.id"
            [attr.aria-labelledby]="'vp-tab-' + tab.id"
            [hidden]="activeIndex() !== idx"
            class="roman-glass rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 lg:items-stretch"
          >
            <div class="lg:col-span-7 p-8 sm:p-10 flex flex-col justify-between gap-8">
              <div class="space-y-5">
                <div class="text-xs font-medium text-[#20B2AA]">
                  {{ tab.eyebrow }}
                </div>
                <h3 class="font-heading text-2xl sm:text-3xl font-semibold text-[#F5FFFA]">
                  {{ tab.title }}
                </h3>
                <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed max-w-[65ch]">
                  {{ tab.summary }}
                </p>

                <ul class="space-y-3 pt-2">
                  @for (bullet of tab.bullets; track bullet) {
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
                    {{ tab.metricValue }}
                  </span>
                  <span class="text-xs text-[#8C94A8] ml-3">
                    {{ tab.metricCaption }}
                  </span>
                </div>
                <button
                  type="button"
                  (click)="routeTabTrack(tab.id)"
                  class="text-xs font-medium text-[#20B2AA] hover:text-[#3EB991] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span>{{ localeStore.bundle().hero.primaryCta }}</span>
                  <app-tabler-icon name="arrow-right" [size]="14" />
                </button>
              </div>
            </div>

            <figure class="lg:col-span-5 relative min-h-[280px] bg-[#121317] flex flex-col justify-end overflow-hidden">
              @if (!vaultImageFailed()) {
                <img
                  [ngSrc]="imageFor(tab.id)"
                  ngSrcset="480w, 768w, 1024w, 1376w"
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  [alt]="tab.title"
                  width="1376"
                  height="768"
                  loading="lazy"
                  decoding="async"
                  referrerpolicy="no-referrer"
                  (error)="vaultImageFailed.set(true)"
                  class="w-full h-full object-cover"
                />
              } @else {
                <div class="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-center bg-[#121317]">
                  <app-tabler-icon name="building" [size]="36" iconClass="text-[#20B2AA]" />
                  <span class="text-xs text-[#8C94A8]">{{ localeStore.bundle().valueProps.visualCaption }}</span>
                </div>
              }
              <figcaption class="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0D0E12]/95 via-[#0D0E12]/70 to-transparent p-6 space-y-1.5">
                <div class="text-xs font-medium text-[#3EB991]">
                  {{ visualSpecFor(tab.id).boundaryTag }}
                </div>
                <div class="text-xs text-[#CFD2DC]">
                  {{ visualSpecFor(tab.id).diligencePath }}
                </div>
              </figcaption>
            </figure>
          </div>
        }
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

  imageFor(tabId: string): string {
    return (TAB_IMAGE_MAP[tabId as TabKey] ?? TAB_IMAGE_MAP.power).imageUrl;
  }

  visualSpecFor(tabId: string) {
    const specs = this.localeStore.bundle().valueProps.visualSpecs;
    return specs[tabId as TabKey] ?? specs.power;
  }

  routeTabTrack(tabId: string): void {
    const spec = TAB_IMAGE_MAP[tabId as TabKey] ?? TAB_IMAGE_MAP.power;
    const scope =
      this.localeStore.bundle().contact.serviceScopes[spec.trackIndex] ??
      this.localeStore.bundle().contact.serviceScopes[0];
    if (scope) {
      this.leadBot.selectTrack(scope);
    }
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
