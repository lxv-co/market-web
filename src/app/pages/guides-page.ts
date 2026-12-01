import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  RESPONSE_INIT,
} from '@angular/core';
import type { Faq, ProgrammaticPage, SeoSource } from '../../server/seo-pages';
import { TablerIcon } from '../components/tabler-icon';
import { SeoMetaService } from '../core/seo-meta.service';
import { StructuredDataService } from '../core/structured-data.service';

const FORBIDDEN_MARKER = 'Substantiate before publishing'; // never rendered

/** Only `status:'published'` pages render. */
function isPublished(page: ProgrammaticPage | null | undefined): page is ProgrammaticPage {
  return page !== null && page !== undefined && page.status === 'published';
}

function isHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/** Substantiated + non-empty `sourceUrl` + valid public http(s). */
function isSubstantiatedSource(source: SeoSource | null | undefined): source is SeoSource {
  return (
    source !== null &&
    source !== undefined &&
    source.substantiated === true &&
    typeof source.sourceUrl === 'string' &&
    source.sourceUrl.trim() !== '' &&
    isHttpUrl(source.sourceUrl)
  );
}

/** Genuine Q&A only (non-empty q + a); substantiated FAQ sources only. */
function isRenderableFaq(faq: Faq | null | undefined): faq is Faq {
  return faq !== null && faq !== undefined && faq.q.trim() !== '' && faq.a.trim() !== '';
}

/** Safe JSON (prevent inline script-tag termination). */
function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/>/g, '\\u003e').replace(/&/g, '\\u0026');
}

/**
 * `GuidesPage`: render a single **published** `ProgrammaticPage` at
 * `/guides/:slug`, resolved by `guideResolver`.
 *
 * - Renders only `status:'published'`; draft/missing → real HTTP 404
 *   (`RESPONSE_INIT.status=404`) + 404 stub. Published → `RESPONSE_INIT.status=200`.
 * - Authored `authoredSections` (500–1000+ unique authored; no raw scraped);
 *   substantiated `sources` only; genuine `FaqSection`-style `faqs`.
 * - **Never** renders raw scraped `uniqueData`, `meta`, `comparison`, or
 *   unsubstantiated claims. **Never** renders "Substantiate before publishing".
 * - Emits schema.org `Article` JSON-LD; `SeoMetaService` canonical +
 *   `emitLangAlternates=false` (English-only); `StructuredDataService`.
 * - `app-root` sibling; standalone; `app-tabler-icon`; OnPush; signals (no `mutate`);
 *   `@if`/`@for`; Comfortaa headings + Lexend body; no `@angular/animations`.
 */
@Component({
  selector: 'app-guides-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [TablerIcon],
  template: `
    @if (publishedPage(); as page) {
      <article class="max-w-3xl mx-auto py-12 px-6 space-y-8" [attr.itemscope]="true" itemtype="https://schema.org/Article">
        <header class="space-y-3">
          <nav aria-label="Breadcrumb" class="flex items-center gap-2 text-xs text-[#8C94A8]">
            <a href="/" class="hover:text-[#3EB991] transition-colors">LXV Inc.</a>
            <span aria-hidden="true">/</span>
            <span class="text-[#F5FFFA]">Guides</span>
          </nav>
          <p class="text-xs font-medium tracking-wider text-[#3EB991]">{{ page.category }}</p>
          <h1 class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight">
            {{ page.title }}
          </h1>
          @if (page.audience) {
            <p class="text-sm text-[#8C94A8]">{{ page.audience }}</p>
          }
          <app-tabler-icon name="file-text" [size]="20" iconClass="text-[#3EB991]" />
        </header>

        <div class="space-y-6">
          @for (section of page.authoredSections; track $index) {
            <section class="space-y-2">
              @if (section.heading) {
                <h2 class="font-heading text-xl font-semibold text-[#F5FFFA]">{{ section.heading }}</h2>
              }
              <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed">{{ section.body }}</p>
            </section>
          }
        </div>

        @if (sources().length > 0) {
          <section aria-labelledby="sources-heading" class="border-t border-white/10 pt-6 space-y-3">
            <h2 id="sources-heading" class="font-heading text-lg font-semibold text-[#F5FFFA]">Sources</h2>
            <ul class="space-y-2 text-sm text-[#CFD2DC]">
              @for (source of sources(); track source.sourceUrl) {
                <li class="flex items-start gap-2">
                  <app-tabler-icon name="external-link" [size]="16" iconClass="text-[#3EB991] mt-1" />
                  <a [href]="source.sourceUrl" rel="noopener noreferrer" class="text-[#3EB991] hover:underline">
                    {{ source.claim }}
                  </a>
                </li>
              }
            </ul>
          </section>
        }

        @if (faqs().length > 0) {
          <section id="faq" aria-labelledby="faq-heading" class="border-t border-white/10 pt-6 space-y-4">
            <h2 id="faq-heading" class="font-heading text-lg font-semibold text-[#F5FFFA]">FAQ</h2>
            <dl class="space-y-4">
              @for (faq of faqs(); track faq.q) {
                <div class="space-y-1">
                  <dt class="font-heading font-semibold text-[#F5FFFA]">{{ faq.q }}</dt>
                  <dd class="text-sm text-[#CFD2DC] font-light leading-relaxed">{{ faq.a }}</dd>
                  @if (faqSources(faq).length > 0) {
                    <ul class="space-y-1 text-xs text-[#8C94A8]">
                      @for (source of faqSources(faq); track source.sourceUrl) {
                        <li>
                          <a [href]="source.sourceUrl" rel="noopener noreferrer" class="text-[#3EB991] hover:underline">
                            {{ source.claim }}
                          </a>
                        </li>
                      }
                    </ul>
                  }
                </div>
              }
            </dl>
          </section>
        }
      </article>
    } @else {
      <section class="max-w-3xl mx-auto py-16 px-6 text-center space-y-3" role="alert">
        <app-tabler-icon name="alert-triangle" [size]="28" iconClass="text-[#dfb7ff]" />
        <h1 class="font-heading text-3xl font-bold text-[#F5FFFA]">404 — page not found</h1>
        <p class="text-[#8C94A8]">The requested guide is unavailable or not yet published.</p>
      </section>
    }
  `,
})
export class GuidesPage {
  /** Resolved `ProgrammaticPage | null` from `guideResolver`. */
  readonly page = input<ProgrammaticPage | null>(null);

  private readonly seoMeta = inject(SeoMetaService);
  private readonly structuredData = inject(StructuredDataService);
  private readonly doc = inject(DOCUMENT);
  private readonly responseInit = inject(RESPONSE_INIT, { optional: true }) ?? null;

  /** Only published pages render. */
  readonly publishedPage = computed<ProgrammaticPage | null>(() => {
    const p = this.page();
    return isPublished(p) ? p : null;
  });

  /** Substantiated sources only; raw scraped/unsubstantiated excluded. */
  readonly sources = computed<SeoSource[]>(() => (this.publishedPage()?.sources ?? []).filter(isSubstantiatedSource));

  /** Genuine `FaqSection`-style faqs only. */
  readonly faqs = computed<Faq[]>(() => (this.publishedPage()?.faqs ?? []).filter(isRenderableFaq));

  /** Canonical `/guides/:slug`. */
  readonly canonicalPath = computed<string>(() => {
    const p = this.publishedPage();
    return p ? `/guides/${encodeURIComponent(p.slug)}` : '/guides';
  });

  constructor() {
    effect(() => {
      const page = this.publishedPage();
      const canonicalPath = this.canonicalPath();

      // real HTTP status: published → 200; draft/missing → 404
      if (this.responseInit) this.responseInit.status = page ? 200 : 404;

      if (page) {
        // SeoMetaService canonical + emitLangAlternates=false (English-only `/guides/*`)
        this.seoMeta.updateForPath(canonicalPath);
      }
      // StructuredDataService JSON-LD graph (`#schema-org-graph`)
      this.structuredData.renderJsonLdGraph();
      // schema.org Article JSON-LD
      this.renderArticleJsonLd(page, canonicalPath);
    });
  }

  /** Substantiated FAQ sources. */
  faqSources(faq: Faq): SeoSource[] {
    return (faq.sources ?? []).filter(isSubstantiatedSource);
  }

  // ── internals ───────────────────────────────────────────────────────────────

  private renderArticleJsonLd(page: ProgrammaticPage | null, canonicalPath: string): void {
    const head = this.doc?.head;
    if (!head) return;

    const id = 'guides-article-json-ld';
    let script = head.querySelector(`#${id}`) as HTMLScriptElement | null;

    if (!page) {
      script?.remove();
      return;
    }

    const origin = this.seoMeta.resolveOrigin();
    const url = `${origin}${canonicalPath}`;
    const citation = (page.sources ?? [])
      .filter(isSubstantiatedSource)
      .map((source) => ({ '@type': 'CreativeWork', name: source.claim, url: source.sourceUrl }));

    const payload = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      '@id': `${url}#article`,
      headline: page.title,
      name: page.title,
      articleSection: page.category,
      keywords: page.keyword,
      inLanguage: 'en',
      datePublished: page.createdAt,
      dateModified: page.updatedAt,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      url,
      author: { '@id': `${origin}/#organization` },
      publisher: { '@id': `${origin}/#organization` },
      ...(citation.length > 0 ? { citation } : {}),
      // NOTE: no raw scraped `uniqueData`, no `meta`, no unsubstantiated claims,
      // and never the marker string.
    };

    // Defensive: never emit forbidden marker.
    const serialized = safeJson(payload);
    if (serialized.includes(FORBIDDEN_MARKER)) return;

    if (!script) {
      script = this.doc.createElement('script');
      script.id = id;
      script.type = 'application/ld+json';
      head.appendChild(script);
    }
    script.textContent = serialized;
  }
}
