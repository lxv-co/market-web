import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-faq-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon],
  template: `
    <section
      id="faq"
      aria-labelledby="faq-heading"
      class="py-20 px-6 relative border-t border-white/5"
    >
      <div class="max-w-5xl mx-auto space-y-10">
        <div class="max-w-2xl space-y-3">
          <p class="text-xs font-medium tracking-wider text-[#dfb7ff]">
            {{ localeStore.bundle().faq.eyebrow }}
          </p>
          <h2
            id="faq-heading"
            class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
          >
            {{ localeStore.bundle().faq.heading }}
          </h2>
          <p class="text-[#8C94A8] text-base font-light leading-relaxed">
            {{ localeStore.bundle().faq.subheading }}
          </p>
        </div>

        <dl class="space-y-4">
          @for (item of localeStore.bundle().faq.items; track item.id) {
            <div class="roman-glass rounded-xl overflow-hidden">
              <dt>
                <button
                  type="button"
                  [id]="'faq-btn-' + item.id"
                  [attr.aria-expanded]="isOpen(item.id)"
                  [attr.aria-controls]="'faq-ans-' + item.id"
                  (click)="toggle(item.id)"
                  class="w-full px-6 py-5 text-left flex items-center justify-between gap-4 text-[#F5FFFA] hover:text-[#3EB991] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#3EB991]"
                >
                  <span class="font-heading text-base sm:text-lg font-medium leading-snug">
                    {{ item.question }}
                  </span>
                  <app-tabler-icon
                    name="chevron-down"
                    [size]="18"
                    [iconClass]="isOpen(item.id) ? 'rotate-180 transition-transform text-[#3EB991]' : 'transition-transform text-[#8C94A8]'"
                  />
                </button>
              </dt>
              @if (isOpen(item.id)) {
                <dd
                  [id]="'faq-ans-' + item.id"
                  [attr.aria-labelledby]="'faq-btn-' + item.id"
                  class="px-6 pb-6 pt-1 text-sm text-[#CFD2DC] font-light leading-relaxed border-t border-white/10"
                >
                  {{ item.answer }}
                </dd>
              }
            </div>
          }
        </dl>

        <div class="roman-glass rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div class="space-y-1">
            <div class="font-heading text-base font-semibold text-[#F5FFFA]">
              Require site-level filings, hydrogeological context, or commercial terms?
            </div>
            <p class="text-xs text-[#8C94A8]">
              Qualified counterparties may request mutual-NDA access to our Calgary diligence data room.
            </p>
          </div>
          <a
            href="#agent-studio"
            class="px-4 py-2.5 rounded-lg border border-[#3EB991]/50 text-xs font-medium text-[#3EB991] hover:bg-[#3EB991]/10 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Request NDA Data Room</span>
            <app-tabler-icon name="arrow-right" [size]="14" />
          </a>
        </div>
      </div>
    </section>
  `,
})
export class FaqSection {
  readonly localeStore = inject(LocaleStore);
  readonly expandedIds = signal<Record<string, boolean>>({ 'groundwater-safety': true });

  isOpen(id: string): boolean {
    return Boolean(this.expandedIds()[id]);
  }

  toggle(id: string): void {
    this.expandedIds.update((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }
}
