import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LeadBotService } from '../core/lead-bot.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-bento-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon, NgOptimizedImage],
  template: `
    <section id="features" class="py-20 px-6 relative">
      <div class="max-w-7xl mx-auto space-y-12">
        <!-- Section Header -->
        <div class="max-w-2xl space-y-3">
          <p class="text-xs font-medium tracking-wider text-[#20B2AA]">
            {{ localeStore.bundle().bento.eyebrow }}
          </p>
          <h2 class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight text-balance">
            {{ localeStore.bundle().bento.heading }}
          </h2>
          <p class="text-[#8C94A8] text-base font-light leading-relaxed">
            {{ localeStore.bundle().bento.subheading }}
          </p>
        </div>

        <!-- Asymmetric Bento Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Marquee Card (2 columns) -->
          <article class="lg:col-span-2 roman-glass roman-glass-hover rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div class="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div class="space-y-4">
                <div class="text-xs text-[#3EB991] font-medium">
                  {{ localeStore.bundle().bento.corridor.eyebrow }}
                </div>
                <h3 class="font-heading text-2xl font-semibold text-[#F5FFFA]">
                  {{ localeStore.bundle().bento.corridor.title }}
                </h3>
                <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                  {{ localeStore.bundle().bento.corridor.body }}
                </p>
              </div>
              <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-[#8C94A8]">
                <span>{{ localeStore.bundle().bento.corridor.badge }}</span>
                <button
                  type="button"
                  (click)="routeTrackIndex(2)"
                  class="text-[#3EB991] hover:underline inline-flex items-center gap-1 font-medium whitespace-nowrap cursor-pointer"
                >
                  <span>{{ localeStore.bundle().bento.corridor.cta }}</span>
                  <app-tabler-icon name="arrow-up-right" [size]="15" />
                </button>
              </div>
            </div>

            <div class="md:col-span-5 relative min-h-[220px] bg-[#121317] flex items-center justify-center overflow-hidden">
              @if (!bentoImageFailed()) {
                <img
                  ngSrc="/src/assets/images/bento_local_inference_1795349680667.jpg"
                  ngSrcset="480w, 768w, 1024w, 1376w"
                  sizes="(max-width: 768px) 100vw, 33vw"
                  [alt]="localeStore.bundle().bento.imageAlt"
                  width="1376"
                  height="768"
                  loading="lazy"
                  decoding="async"
                  referrerpolicy="no-referrer"
                  (error)="bentoImageFailed.set(true)"
                  class="w-full h-full object-cover"
                />
              } @else {
                <div class="w-full h-full flex flex-col items-center justify-center gap-2 p-6 text-center bg-[#121317]">
                  <app-tabler-icon name="cpu" [size]="32" iconClass="text-[#20B2AA]" />
                  <span class="text-xs text-[#8C94A8]">{{ localeStore.bundle().bento.imageAlt }}</span>
                </div>
              }
            </div>
          </article>

          <!-- Card 2 (1 column): Modular Sovereign Nodes -->
          <article class="roman-glass roman-glass-hover rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div class="text-xs text-[#20B2AA] font-medium">
                {{ localeStore.bundle().bento.modular.eyebrow }}
              </div>
              <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
                {{ localeStore.bundle().bento.modular.title }}
              </h3>
              <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                {{ localeStore.bundle().bento.modular.body }}
              </p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-[#8C94A8]">
              <span>{{ localeStore.bundle().bento.modular.badge }}</span>
              <button
                type="button"
                (click)="routeTrackIndex(0)"
                class="text-[#20B2AA] hover:underline font-medium whitespace-nowrap cursor-pointer"
              >
                {{ localeStore.bundle().bento.modular.cta }}
              </button>
            </div>
          </article>

          <!-- Card 3 (1 column): Commercial Mineral & Compute Hubs -->
          <article class="roman-glass roman-glass-hover rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div class="text-xs text-[#dfb7ff] font-medium">
                {{ localeStore.bundle().bento.hubs.eyebrow }}
              </div>
              <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
                {{ localeStore.bundle().bento.hubs.title }}
              </h3>
              <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                {{ localeStore.bundle().bento.hubs.body }}
              </p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-[#8C94A8]">
              <span>{{ localeStore.bundle().bento.hubs.badge }}</span>
              <button
                type="button"
                (click)="routeTrackIndex(1)"
                class="text-[#dfb7ff] hover:underline font-medium whitespace-nowrap cursor-pointer"
              >
                {{ localeStore.bundle().bento.hubs.cta }}
              </button>
            </div>
          </article>

          <!-- Proof / Validation Discipline Card (2 columns) -->
          <article
            id="proof"
            class="lg:col-span-2 roman-glass rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div class="space-y-3">
              <div class="text-xs text-[#3EB991] font-medium">
                {{ localeStore.bundle().bento.diligence.eyebrow }}
              </div>
              <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
                {{ localeStore.bundle().bento.diligence.title }}
              </h3>
              <p class="text-sm text-[#CFD2DC] font-light leading-relaxed max-w-[65ch]">
                {{ localeStore.bundle().bento.diligence.body }}
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/10">
              @for (stat of localeStore.bundle().bento.diligence.stats; track stat.value; let idx = $index) {
                <div>
                  <div
                    class="font-heading text-xl font-bold tabular-nums"
                    [class.text-[#F5FFFA]]="idx === 0"
                    [class.text-[#3EB991]]="idx === 1"
                    [class.text-[#20B2AA]]="idx >= 2"
                  >
                    {{ stat.value }}
                  </div>
                  <div class="text-xs text-[#8C94A8] mt-1">
                    {{ stat.caption }}
                  </div>
                </div>
              }
            </div>
          </article>
        </div>
      </div>
    </section>
  `,
})
export class BentoGrid {
  readonly localeStore = inject(LocaleStore);
  private readonly leadBot = inject(LeadBotService);
  private readonly doc = inject(DOCUMENT);
  readonly bentoImageFailed = signal(false);

  routeTrackIndex(index: number): void {
    const scope =
      this.localeStore.bundle().contact.serviceScopes[index] ??
      this.localeStore.bundle().contact.serviceScopes[0];
    if (scope) {
      this.leadBot.selectTrack(scope);
    }
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth' });
  }
}
