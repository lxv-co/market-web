import { ChangeDetectionStrategy, Component, inject, RESPONSE_INIT } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablerIcon } from '../components/tabler-icon';
import { LocaleStore } from '../core/locale.store';

@Component({
  selector: 'app-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <section aria-labelledby="not-found-heading" class="py-24 px-6 max-w-4xl mx-auto relative z-10">
      <div class="roman-glass-elevated rounded-2xl p-8 sm:p-12 space-y-6">
        <div class="flex items-center gap-3 text-xs font-mono uppercase tracking-wider text-[#dfb7ff]">
          <app-tabler-icon name="alert-triangle" [size]="18" iconClass="text-[#dfb7ff]" />
          <span>404 · {{ localeStore.bundle().notFoundPage.eyebrow }}</span>
        </div>

        <h1
          id="not-found-heading"
          class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
        >
          {{ localeStore.bundle().notFoundPage.title }}
        </h1>

        <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed max-w-[65ch]">
          {{ localeStore.bundle().notFoundPage.summary }}
        </p>

        <div class="pt-4 flex flex-wrap items-center gap-4">
          <a
            routerLink="/"
            class="px-5 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <span>{{ localeStore.bundle().notFoundPage.returnHomeLabel }}</span>
            <app-tabler-icon name="arrow-right" [size]="15" />
          </a>
          <a
            routerLink="/sitemap"
            class="px-5 py-2.5 rounded-lg roman-glass hover:bg-white/10 text-[#F5FFFA] text-xs font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <app-tabler-icon name="sitemap" [size]="15" iconClass="text-[#20B2AA]" />
            <span>{{ localeStore.bundle().notFoundPage.viewSitemapLabel }}</span>
          </a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundPage {
  readonly localeStore = inject(LocaleStore);
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });

  constructor() {
    if (this.responseInit) {
      this.responseInit.status = 404;
      const headers = new Headers(this.responseInit.headers);
      headers.set('X-Robots-Tag', 'noindex, nofollow');
      this.responseInit.headers = headers;
    }
  }
}
