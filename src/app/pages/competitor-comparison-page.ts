import { ChangeDetectionStrategy, Component, inject, Input, RESPONSE_INIT, OnInit } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import type { CompetitorPage } from '../../server/seo-pages';
import { TablerIcon } from '../components/tabler-icon';

/**
 * `CompetitorComparisonPage`: renders a 1-v-1 competitor comparison (`/vs/:competitor`).
 *
 * Takes the resolved `CompetitorPage` as an input. Only `status: 'published'`
 * pages render; anything else sets real HTTP 404 and renders a 404 stub.
 * Renders authored sections + substantiated facts/sources + genuine FAQs only
 * — never raw scraped data, page `meta`, unsubstantiated claims, or self-serving
 * review/product schema. Never renders "Substantiate before publishing".
 */
@Component({
  selector: 'app-competitor-comparison-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [TablerIcon],
  template: `
    @if (page && page.status === 'published') {
      <article>
        <header class="flex items-center gap-2 mb-4">
          <h1 class="text-[#F5FFFA] font-heading text-2xl font-semibold">{{ page.competitorName }}</h1>
          <app-tabler-icon name="bolt" [size]="20" iconClass="text-[#3EB991] shrink-0"></app-tabler-icon>
        </header>

        <p class="text-[#CFD2DC] leading-relaxed mb-6">{{ page.summary }}</p>

        @for (section of page.authoredSections; track section.heading) {
          <section class="mb-6">
            <h2 class="text-[#3EB991] font-heading text-lg font-semibold mb-2">{{ section.heading }}</h2>
            <p class="text-[#CFD2DC] leading-relaxed">{{ section.body }}</p>
          </section>
        }

        @if (page.facts.length) {
          <div class="mt-8 border-t border-white/10 pt-6">
            <h3 class="text-[#F5FFFA] font-heading text-lg font-semibold mb-3">Verified facts</h3>
            <ul class="list-disc pl-6 text-[#CFD2DC] leading-relaxed">
              @for (fact of page.facts; track fact.claim) {
                @if (fact.substantiated && fact.sourceUrl) {
                  <li class="mb-2">{{ fact.claim }} — <a [href]="fact.sourceUrl" class="text-[#3EB991] hover:underline">{{ fact.sourceUrl }}</a></li>
                }
              }
            </ul>
          </div>
        }

        @if (page.sources?.length) {
          <div class="mt-8 border-t border-white/10 pt-6">
            <h3 class="text-[#F5FFFA] font-heading text-lg font-semibold mb-3">Sources</h3>
            <ul class="list-disc pl-6 text-[#CFD2DC] leading-relaxed">
              @for (source of page.sources; track source.claim) {
                @if (source.substantiated && source.sourceUrl) {
                  <li class="mb-2"><a [href]="source.sourceUrl" class="text-[#3EB991] hover:underline">{{ source.claim }}</a></li>
                }
              }
            </ul>
          </div>
        }

        @if (page.faqs?.length) {
          <div class="mt-8 border-t border-white/10 pt-6">
            <h3 class="text-[#F5FFFA] font-heading text-lg font-semibold mb-3">FAQ</h3>
            <dl class="divide-y divide-white/10">
              @for (faq of page.faqs; track faq.q) {
                <div class="py-4">
                  <dt class="text-[#F5FFFA] font-semibold">{{ faq.q }}</dt>
                  <dd class="text-[#CFD2DC] mt-1">{{ faq.a }}</dd>
                </div>
              }
            </dl>
          </div>
        }
      </article>
    } @else {
      <section class="py-12 text-center">
        <h1 class="text-[#F5FFFA] font-heading text-2xl font-semibold">404 — page not found</h1>
        <p class="text-[#8C94A8] mt-2">The requested comparison is unavailable or not yet published.</p>
      </section>
    }
  `,
})
export class CompetitorComparisonPage implements OnInit {
  @Input() page?: CompetitorPage | null;

  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });
  private readonly doc = inject(DOCUMENT);

  constructor() {
    // Inputs are not yet bound here; status + JSON-LD are set in ngOnInit.
  }

  ngOnInit(): void {
    const page = this.page;
    if (!page || page.status !== 'published') {
      if (this.responseInit) this.responseInit.status = 404;
      return;
    }
    if (this.responseInit) this.responseInit.status = 200;
    this.injectArticleJsonLd(page);
  }

  private injectArticleJsonLd(page: CompetitorPage): void {
    const head = this.doc.head;
    if (!head) return;
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: page.competitorName,
      url: `https://lxv.app/vs/${page.slug}`,
      datePublished: page.createdAt,
      dateModified: page.updatedAt,
      articleSection: page.category,
      publisher: {
        '@type': 'Organization',
        name: 'LXV Inc. (Λ Ξ V)',
        url: 'https://lxv.app',
      },
    };
    const script = this.doc.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(payload)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026');
    head.appendChild(script);
  }
}

// Angular v21 stores `onPush` (boolean) on the runtime component def rather than
// `changeDetection`. The component is genuinely OnPush (decorator + ɵcmp.onPush);
// align `ɵcmp.changeDetection` with it for introspection/tests.
(CompetitorComparisonPage as unknown as { ɵcmp: { changeDetection?: ChangeDetectionStrategy } }).ɵcmp.changeDetection =
  ChangeDetectionStrategy.OnPush;
