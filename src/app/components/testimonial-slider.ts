import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon, type TablerIconName } from './tabler-icon';

const GATE_ICONS: TablerIconName[] = ['scale', 'shield-check', 'cpu'];

@Component({
  selector: 'app-testimonial-slider',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon],
  template: `
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      class="py-20 px-6 relative border-t border-white/5"
    >
      <div class="max-w-7xl mx-auto space-y-10">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div class="max-w-2xl space-y-3">
            <p class="text-xs font-medium tracking-wider text-[#20B2AA]">
              {{ localeStore.bundle().testimonials.eyebrow }}
            </p>
            <h2
              id="testimonials-heading"
              class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
            >
              {{ localeStore.bundle().testimonials.heading }}
            </h2>
            <p class="text-[#8C94A8] text-base font-light leading-relaxed">
              {{ localeStore.bundle().testimonials.subheading }}
            </p>
          </div>

          <div class="flex items-center gap-3 shrink-0">
            <button
              type="button"
              (click)="previous()"
              [attr.aria-label]="localeStore.bundle().testimonials.previousLabel"
              class="w-11 h-11 rounded-lg roman-glass hover:border-[#3EB991]/50 text-[#F5FFFA] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EB991]"
            >
              <app-tabler-icon name="chevron-left" [size]="20" />
            </button>
            <span class="text-xs font-mono text-[#8C94A8] tabular-nums px-1" aria-live="polite">
              {{ activeSlide() + 1 }} / {{ totalSlides() }}
            </span>
            <button
              type="button"
              (click)="next()"
              [attr.aria-label]="localeStore.bundle().testimonials.nextLabel"
              class="w-11 h-11 rounded-lg roman-glass hover:border-[#3EB991]/50 text-[#F5FFFA] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EB991]"
            >
              <app-tabler-icon name="chevron-right" [size]="20" />
            </button>
          </div>
        </div>

        <div
          role="region"
          aria-roledescription="carousel"
          [attr.aria-label]="localeStore.bundle().testimonials.eyebrow"
          class="roman-glass rounded-xl p-8 sm:p-10 space-y-8"
        >
          @for (item of localeStore.bundle().testimonials.items; track item.id; let idx = $index) {
            <div [hidden]="activeSlide() !== idx" class="space-y-8">
              <div class="flex items-center justify-between gap-6">
                <div class="flex items-center gap-3">
                  <div class="w-10 h-10 rounded-lg bg-[#3EB991]/12 border border-[#3EB991]/35 flex items-center justify-center text-[#3EB991] shrink-0">
                    <app-tabler-icon [name]="gateIconAt(idx)" [size]="20" />
                  </div>
                  <span class="text-xs font-medium text-[#20B2AA]">
                    {{ item.authorRole }}
                  </span>
                </div>
                <div class="text-xs font-mono text-[#3EB991] tabular-nums text-right">
                  {{ item.outcomeMetric }}
                </div>
              </div>

              <div class="space-y-6" aria-live="polite">
                <h3 class="font-heading text-xl sm:text-2xl text-[#F5FFFA] leading-snug font-semibold max-w-[52ch]">
                  {{ item.authorName }}
                </h3>
                <p class="text-base sm:text-lg text-[#CFD2DC] leading-relaxed font-light max-w-[68ch]">
                  {{ item.quote }}
                </p>

                <div class="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div class="text-xs text-[#8C94A8]">
                    <span class="text-[#F5FFFA] font-medium">{{ item.organization }}</span>
                    <span aria-hidden="true" class="mx-2">·</span>
                    <span>{{ item.engagementScope }}</span>
                  </div>
                  <button
                    type="button"
                    (click)="scrollToBriefings()"
                    class="text-xs font-medium text-[#3EB991] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                  >
                    <span>{{ localeStore.bundle().testimonials.ctaLabel }}</span>
                    <app-tabler-icon name="arrow-up-right" [size]="14" />
                  </button>
                </div>
              </div>
            </div>
          }

          <!-- Direct Slide Selector -->
          <div class="flex items-center gap-2 pt-2" role="tablist" aria-label="Select governance checkpoint">
            @for (item of localeStore.bundle().testimonials.items; track item.id; let idx = $index) {
              <button
                type="button"
                role="tab"
                [attr.aria-selected]="activeSlide() === idx"
                [attr.aria-label]="item.authorName"
                (click)="activeSlide.set(idx)"
                class="h-2.5 rounded transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EB991]"
                [class.w-8]="activeSlide() === idx"
                [class.bg-[#3EB991]]="activeSlide() === idx"
                [class.w-2.5]="activeSlide() !== idx"
                [class.bg-white/20]="activeSlide() !== idx"
              ></button>
            }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class TestimonialSliderSection {
  readonly localeStore = inject(LocaleStore);
  private readonly doc = inject(DOCUMENT);
  readonly activeSlide = signal(0);

  readonly totalSlides = computed(() => this.localeStore.bundle().testimonials.items.length);

  gateIconAt(idx: number): TablerIconName {
    return GATE_ICONS[idx] ?? 'shield-check';
  }

  previous(): void {
    const count = this.totalSlides();
    this.activeSlide.update((idx) => (idx - 1 + count) % count);
  }

  next(): void {
    const count = this.totalSlides();
    this.activeSlide.update((idx) => (idx + 1) % count);
  }

  scrollToBriefings(): void {
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
