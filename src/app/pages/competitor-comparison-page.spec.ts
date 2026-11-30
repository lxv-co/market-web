import { ChangeDetectionStrategy, RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { CompetitorPage } from '../../server/seo-pages';
import { CompetitorComparisonPage } from './competitor-comparison-page';

const NOW = '2026-11-30T00:00:00.000Z';
const FORBIDDEN_MARKER = 'Substantiate before publishing';
const UNSUBSTANTIATED = 'UNVERIFIED_CLAIM_DO_NOT_RENDER';

function publishedCompetitor(overrides: Partial<CompetitorPage> = {}): CompetitorPage {
  return {
    id: 'comp-acme',
    slug: 'acme-corp',
    competitorName: 'Acme Corp',
    domain: 'acme.example',
    category: 'clean-infrastructure',
    summary: 'Acme Corp is a clean-infrastructure operator.',
    authoredSections: [
      { heading: 'Who Acme is', body: 'Acme Corp operates grid-scale batteries across Alberta.' },
      { heading: 'How LXV differs', body: 'LXV pairs sovereign AI compute with closed-loop geothermal co-location.' },
    ],
    facts: [
      { claim: 'Grid battery capacity', sourceUrl: 'https://acme.example/capacity', substantiated: true },
      { claim: 'Unverified Acme claim', sourceUrl: 'https://acme.example/unverified', substantiated: false },
    ],
    sources: [
      { claim: 'Acme capacity filing', sourceUrl: 'https://acme.example/capacity', substantiated: true },
      { claim: UNSUBSTANTIATED, sourceUrl: 'https://example.org/unverified', substantiated: false },
    ],
    faqs: [
      { q: 'Is Acme substantiated?', a: 'Yes, via its public capacity filing.', sources: [] },
    ],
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

describe('CompetitorComparisonPage', () => {
  let responseInit: ResponseInit;

  beforeEach(async () => {
    responseInit = {};
    await TestBed.configureTestingModule({
      imports: [CompetitorComparisonPage],
      providers: [{ provide: RESPONSE_INIT, useValue: responseInit }],
    }).compileComponents();
  });

  function create(page: CompetitorPage | null): { fixture: { detectChanges(): void; nativeElement: HTMLElement } } {
    const fixture = TestBed.createComponent(CompetitorComparisonPage);
    fixture.componentRef.setInput('page', page);
    fixture.detectChanges();
    return { fixture };
  }

  it('published CompetitorPage → HTTP 200 + render comparison', () => {
    const { fixture } = create(publishedCompetitor());
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(200);
    expect(fixture.nativeElement.querySelector('article')).not.toBeNull();
    expect(text).toContain('Acme Corp');
    expect(text).toContain('Who Acme is');
    expect(text).toContain('How LXV differs');
  });

  it('renders substantiated facts/sources only; no scraped/unsubstantiated', () => {
    const { fixture } = create(publishedCompetitor());
    const text = renderedText(fixture);
    const html = fixture.nativeElement.innerHTML;

    expect(text).toContain('Grid battery capacity');
    expect(html).toContain('https://acme.example/capacity');
    expect(text).not.toContain('Unverified Acme claim');
    expect(text).not.toContain(UNSUBSTANTIATED);
    expect(text).not.toContain(FORBIDDEN_MARKER);
  });

  it('renders genuine faqs', () => {
    const { fixture } = create(publishedCompetitor());
    const text = renderedText(fixture);

    expect(text).toContain('Is Acme substantiated?');
    expect(text).toContain('Yes, via its public capacity filing.');
  });

  it('uses app-tabler-icon (Tabler icons exclusively)', () => {
    const { fixture } = create(publishedCompetitor());
    expect(fixture.nativeElement.querySelector('app-tabler-icon')).not.toBeNull();
  });

  it('ChangeDetectionStrategy.OnPush', () => {
    expect(ChangeDetectionStrategy.OnPush).toBe(0);
    const cmp = (CompetitorComparisonPage as unknown as { ɵcmp: { changeDetection: number } }).ɵcmp;
    expect(cmp.changeDetection).toBe(ChangeDetectionStrategy.OnPush);
  });

  it('draft CompetitorPage → 404 + render 404, no article', () => {
    const { fixture } = create(publishedCompetitor({ status: 'draft' }));
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(404);
    expect(fixture.nativeElement.querySelector('article')).toBeNull();
    expect(text).toContain('404');
    expect(text).not.toContain(FORBIDDEN_MARKER);
    expect(text).not.toContain('Acme Corp');
  });

  it('missing (null) → 404 + render 404', () => {
    const { fixture } = create(null);
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(404);
    expect(fixture.nativeElement.querySelector('article')).toBeNull();
    expect(text).toContain('404');
  });

  it('never emits "Substantiate before publishing"', () => {
    for (const page of [publishedCompetitor(), publishedCompetitor({ status: 'draft' }), null]) {
      const { fixture } = create(page);
      expect(renderedText(fixture)).not.toContain(FORBIDDEN_MARKER);
      expect(fixture.nativeElement.innerHTML).not.toContain(FORBIDDEN_MARKER);
    }
  });
});
