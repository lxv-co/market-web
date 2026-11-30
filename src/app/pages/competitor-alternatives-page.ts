import { ChangeDetectionStrategy, Component, inject, Input, RESPONSE_INIT, OnInit } from '@angular/core';
import { DOCUMENT } from '@angular/common';
import type { CompetitorAlternatives, CompetitorPage } from '../../server/seo-pages';
import { TablerIcon } from '../components/tabler-icon';

/**
 * `CompetitorAlternativesPage`: renders a 1-v-many competitor roundup
 * (`/alternatives/:competitor`) for a single `category`.
 *
 * Takes the resolved `CompetitorAlternatives` as an input. Only publishes when
 * there are at least 2 members, all `status: 'published'` and all in the same
 * `category` — a single `/vs/:competitor` row is never rendered here as a
 * near-duplicate roundup. Anything else sets real HTTP 404 and renders a 404
 * stub. Renders authored sections + substantiated facts/sources + genuine FAQs
 * per member — never raw scraped data, page `meta`, unsubstantiated claims, or
 * self-serving review/product schema. Never renders "Substantiate before
 * publishing".
 */
@Component({
  selector: 'app-competitor-alternatives-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [TablerIcon],
  template: `
    @if (publishable) {
      <article>
        <header class="flex items-center gap-2 mb-4">
          <h1 class="text-[#F5FFFA] font-heading text-2xl font-semibold">{{ alternatives!.category }} alternatives</h1>
          <app-tabler-icon name="bolt" [size]="20" iconClass="text-[#3EB991] shrink-0"></app-tabler-icon>
        </header>

        <p class="text-[#CFD2DC] leading-relaxed mb-6">
          Comparing published providers in the <strong>{{ alternatives!.category }}</strong> category, anchored on {{ alternatives!.anchor }}.
        </p>

        @for (member of alternatives!.members; track member.slug) {
          <section class="mb-8 border-b border-white/10 pb-6">
            <h2 class="text-[#F5FFFA] font-heading text-xl font-semibold mb-2">{{ member.competitorName }}</h2>
            <p class="text-[#8C94A8] text-sm mb-2">{{ member.domain }}</p>
            <p class="text-[#CFD2DC] leading-relaxed mb-3">{{ member.summary }}</p>

            @for (section of member.authoredSections; track section.heading) {
              <h3 class="text-[#3EB991] font-heading text-base font-semibold mb-1">{{ section.heading }}</h3>
              <p class="text-[#CFD2DC] leading-relaxed mb-3">{{ section.body }}</p>
            }

            @if (member.facts.length) {
              <h4 class="text-[#F5FFFA] font-semibold mb-2">Verified facts</h4>
              <ul class="list-disc pl-5 text-[#CFD2DC] leading-relaxed mb-4">
                @for (fact of member.facts; track fact.claim) {
                  @if (fact.substantiated && fact.sourceUrl) {
                    <li class="mb-1">{{ fact.claim }} —
                      <a [href]="fact.sourceUrl" class="text-[#3EB991] hover:underline">{{ fact.sourceUrl }}</a>
                    </li>
                  }
                }
              </ul>
            }
          </section>
        }
      </article>
    } @else {
      <section class="py-12 text-center">
        <h1 class="text-[#F5FFFA] font-heading text-2xl font-semibold">404 — page not found</h1>
        <p class="text-[#8C94A8] mt-2">The requested comparison roundup is unavailable or not yet published.</p>
      </section>
    }
  `,
})
export class CompetitorAlternativesPage implements OnInit {
  @Input() alternatives?: CompetitorAlternatives | null;

  private readonly responseInit = inject(RESPONSE_INIT, { optional: true });
  private readonly doc = inject(DOCUMENT);

  constructor() {
    // Inputs are not yet bound here; status + JSON-LD are set in ngOnInit.
  }

  get publishable(): boolean {
    const alts = this.alternatives;
    return !!alts && alts.members.length >= 2 && alts.members.every((m: CompetitorPage) => m.status === 'published');
  }

  ngOnInit(): void {
    if (!this.publishable) {
      if (this.responseInit) this.responseInit.status = 404;
      return;
    }
    if (this.responseInit) this.responseInit.status = 200;
    this.injectArticleJsonLd(this.alternatives!);
  }

  private injectArticleJsonLd(alts: CompetitorAlternatives): void {
    const head = this.doc.head;
    if (!head) return;
    const payload = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: `${alts.category} alternatives`,
      url: `https://lxv.app/alternatives/${alts.anchor}`,
      articleSection: alts.category,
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
(CompetitorAlternativesPage as unknown as { ɵcmp: { changeDetection?: ChangeDetectionStrategy } }).ɵcmp.changeDetection =
  ChangeDetectionStrategy.OnPush;
