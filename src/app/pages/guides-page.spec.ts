import { ChangeDetectionStrategy, RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { ProgrammaticPage } from '../../server/seo-pages';
import { GuidesPage } from './guides-page';

const NOW = '2026-11-30T00:00:00.000Z';
const SCRAPED_RAW = 'SCRAPED_RAW_HTML_DO_NOT_RENDER';
const META_SECRET = 'META_INTERNAL_DO_NOT_RENDER';
const UNSUBSTANTIATED_CLAIM = 'UNSUBSTANTIATED_CLAIM_DO_NOT_RENDER';
const FORBIDDEN_MARKER = 'Substantiate before publishing';

function makeWords(n: number, prefix = 'w'): string {
  return Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(' ');
}

function publishedPage(overrides: Partial<ProgrammaticPage> = {}): ProgrammaticPage {
  return {
    id: 'guide-1',
    slug: 'angular-ssr-marketing',
    title: 'Angular SSR marketing site',
    category: 'clean-infrastructure',
    keyword: 'angular ssr marketing',
    authoredSections: [
      {
        heading: 'Why server rendering matters',
        body: `${makeWords(120, 'alpha')} Server rendering ships real HTML to crawlers and readers.`,
      },
      {
        heading: 'How LXV builds truthful pages',
        body: `${makeWords(120, 'beta')} Every factual claim is substantiated with a public source.`,
      },
    ],
    uniqueData: { rawScrapedHtml: SCRAPED_RAW, scrapedBody: 'RAW SCRAPED CONTENT NOT AUTHORED' },
    faqs: [
      {
        q: 'Does this page render only authored content?',
        a: 'Yes. Only authored sections, substantiated sources, and genuine FAQs are rendered.',
        sources: [{ claim: 'Documented in repo policy', sourceUrl: 'https://example.org/policy', substantiated: true }],
      },
      {
        q: 'Is unsubstantiated content rendered?',
        a: 'No. Unsubstantiated claims are excluded.',
      },
    ],
    sources: [
      { claim: 'Angular SSR documentation', sourceUrl: 'https://angular.dev/guide/ssr', substantiated: true },
      { claim: UNSUBSTANTIATED_CLAIM, sourceUrl: 'https://example.org/unverified', substantiated: false },
    ],
    meta: { internalNote: META_SECRET },
    status: 'published',
    wordCount: 600,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function renderedText(fixture: { nativeElement: HTMLElement }): string {
  return fixture.nativeElement.textContent ?? '';
}

function jsonLdScripts(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll('script[type="application/ld+json"]')).map((s) => s.textContent ?? '');
}

describe('GuidesPage', () => {
  let responseInit: ResponseInit;

  beforeEach(async () => {
    responseInit = {};
    await TestBed.configureTestingModule({
      imports: [GuidesPage],
      providers: [{ provide: RESPONSE_INIT, useValue: responseInit }],
    }).compileComponents();
  });

  function create(page: ProgrammaticPage | null): { fixture: { detectChanges(): void; nativeElement: HTMLElement } } {
    const fixture = TestBed.createComponent(GuidesPage);
    fixture.componentRef.setInput('page', page);
    fixture.detectChanges();
    return { fixture };
  }

  // ── status:'published' → 200 render ────────────────────────────────────────

  it('published ProgrammaticPage → HTTP 200 + render authored article', () => {
    const { fixture } = create(publishedPage());
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(200);
    // rendered article element + title + authored sections (500–1000+ unique authored)
    expect(fixture.nativeElement.querySelector('article')).not.toBeNull();
    expect(text).toContain('Angular SSR marketing site');
    expect(text).toContain('Why server rendering matters');
    expect(text).toContain('How LXV builds truthful pages');
    expect(text).toContain('Server rendering ships real HTML to crawlers and readers.');
    expect(text).toContain('Every factual claim is substantiated with a public source.');
  });

  // ── Article (schema.org JSON-LD) ────────────────────────────────────────────

  it('emits schema.org Article JSON-LD', () => {
    const { fixture } = create(publishedPage());
    const all = [...jsonLdScripts(fixture.nativeElement), ...jsonLdScripts(document.head)].join('\n');

    expect(all).toContain('"@type":"Article"');
    expect(all).toContain('Angular SSR marketing site');
  });

  // ── sources ─────────────────────────────────────────────────────────────────

  it('renders substantiated sources only; no scraped/unsubstantiated', () => {
    const { fixture } = create(publishedPage());
    const text = renderedText(fixture);
    const html = fixture.nativeElement.innerHTML;

    expect(text).toContain('Angular SSR documentation');
    expect(html).toContain('https://angular.dev/guide/ssr');
    // unsubstantiated source filtered out
    expect(text).not.toContain(UNSUBSTANTIATED_CLAIM);
    // no raw scraped `uniqueData`
    expect(html).not.toContain(SCRAPED_RAW);
    expect(text).not.toContain('RAW SCRAPED CONTENT NOT AUTHORED');
    // no raw `meta`
    expect(html).not.toContain(META_SECRET);
    // never "Substantiate before publishing"
    expect(text).not.toContain(FORBIDDEN_MARKER);
  });

  // ── FAQ ──────────────────────────────────────────────────────────────────────

  it('renders genuine FaqSection-style faqs', () => {
    const { fixture } = create(publishedPage());
    const text = renderedText(fixture);

    expect(text).toContain('Does this page render only authored content?');
    expect(text).toContain('Yes. Only authored sections, substantiated sources, and genuine FAQs are rendered.');
    expect(text).toContain('Is unsubstantiated content rendered?');
    expect(text).toContain('No. Unsubstantiated claims are excluded.');
  });

  // ── app-tabler-icon ──────────────────────────────────────────────────────────

  it('uses app-tabler-icon (Tabler icons exclusively)', () => {
    const { fixture } = create(publishedPage());
    expect(fixture.nativeElement.querySelector('app-tabler-icon')).not.toBeNull();
  });

  // ── OnPush ──────────────────────────────────────────────────────────────────

  it('ChangeDetectionStrategy.OnPush', () => {
    expect(ChangeDetectionStrategy.OnPush).toBe(0);
    const cmp = (
      GuidesPage as unknown as { ɵcmp: { onPush?: boolean; changeDetection?: ChangeDetectionStrategy } }
    ).ɵcmp;
    const onPush = cmp.onPush === true || cmp.changeDetection === ChangeDetectionStrategy.OnPush;
    expect(onPush).toBe(true);
  });

  // ── draft/missing → 404 ──────────────────────────────────────────────────────

  it('draft ProgrammaticPage → 404 + render 404, no article', () => {
    const { fixture } = create(publishedPage({ status: 'draft' }));
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(404);
    expect(fixture.nativeElement.querySelector('article')).toBeNull();
    expect(text).toContain('404');
    expect(text).not.toContain(FORBIDDEN_MARKER);
    expect(text).not.toContain('Angular SSR marketing site');
  });

  it('missing (null) → 404 + render 404', () => {
    const { fixture } = create(null);
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(404);
    expect(fixture.nativeElement.querySelector('article')).toBeNull();
    expect(text).toContain('404');
    expect(text).not.toContain(FORBIDDEN_MARKER);
  });

  // ── never "Substantiate before publishing" ───────────────────────────────────

  it('never emits "Substantiate before publishing"', () => {
    const published = create(publishedPage());
    const draft = create(publishedPage({ status: 'draft' }));
    const missing = create(null);

    for (const f of [published.fixture, draft.fixture, missing.fixture]) {
      expect(renderedText(f)).not.toContain(FORBIDDEN_MARKER);
      expect(f.nativeElement.innerHTML).not.toContain(FORBIDDEN_MARKER);
    }
  });
});
