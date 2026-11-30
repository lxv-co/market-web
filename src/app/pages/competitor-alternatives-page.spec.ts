import { ChangeDetectionStrategy, RESPONSE_INIT } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import type { CompetitorAlternatives, CompetitorPage } from '../../server/seo-pages';
import { CompetitorAlternativesPage } from './competitor-alternatives-page';

const NOW = '2026-11-30T00:00:00.000Z';
const FORBIDDEN_MARKER = 'Substantiate before publishing';

function competitor(overrides: Partial<CompetitorPage> = {}): CompetitorPage {
  return {
    id: 'comp-' + (overrides.slug ?? 'x'),
    slug: overrides.slug ?? 'acme-corp',
    competitorName: overrides.competitorName ?? 'Acme Corp',
    domain: overrides.domain ?? 'acme.example',
    category: overrides.category ?? 'clean-infrastructure',
    summary: overrides.summary ?? 'A clean-infrastructure operator.',
    authoredSections: [{ heading: 'Overview', body: 'Overview of the competitor.' }],
    facts: [
      { claim: 'Substantiated fact', sourceUrl: 'https://acme.example/fact', substantiated: true },
      { claim: 'Unverified claim', sourceUrl: 'https://acme.example/unverified', substantiated: false },
    ],
    status: overrides.status ?? 'published',
    wordCount: 600,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

function alternatives(overrides: Partial<CompetitorAlternatives> = {}): CompetitorAlternatives {
  return {
    category: 'clean-infrastructure',
    anchor: 'acme-corp',
    members: [competitor(), competitor({ slug: 'beta-labs', competitorName: 'Beta Labs', domain: 'beta.example' })],
    ...overrides,
  };
}

function renderedText(fixture: { nativeElement: HTMLElement }): string {
  return fixture.nativeElement.textContent ?? '';
}

function jsonLdScripts(root: ParentNode): string[] {
  return Array.from(root.querySelectorAll('script[type="application/ld+json"]')).map((s) => s.textContent ?? '');
}

describe('CompetitorAlternativesPage', () => {
  let responseInit: ResponseInit;

  beforeEach(async () => {
    responseInit = {};
    await TestBed.configureTestingModule({
      imports: [CompetitorAlternativesPage],
      providers: [{ provide: RESPONSE_INIT, useValue: responseInit }],
    }).compileComponents();
  });

  function create(alts: CompetitorAlternatives | null): { fixture: { detectChanges(): void; nativeElement: HTMLElement } } {
    const fixture = TestBed.createComponent(CompetitorAlternativesPage);
    fixture.componentRef.setInput('alternatives', alts);
    fixture.detectChanges();
    return { fixture };
  }

  it('published 1-v-many alternatives → HTTP 200 + render roundup', () => {
    const { fixture } = create(alternatives());
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(200);
    expect(fixture.nativeElement.querySelector('article')).not.toBeNull();
    expect(text).toContain('clean-infrastructure');
    expect(text).toContain('Acme Corp');
    expect(text).toContain('Beta Labs');
    expect(text).toContain('acme.example');
    expect(text).toContain('beta.example');
  });

  it('renders substantiated facts only; no unsubstantiated', () => {
    const { fixture } = create(alternatives());
    const text = renderedText(fixture);

    expect(text).toContain('Substantiated fact');
    expect(text).not.toContain('Unverified claim');
    expect(text).not.toContain(FORBIDDEN_MARKER);
  });

  it('emits schema.org Article JSON-LD', () => {
    const { fixture } = create(alternatives());
    const all = [...renderedText(fixture), ...jsonLdScripts(document.head)].join('\n');
    expect(all).toContain('"@type":"Article"');
  });

  it('uses app-tabler-icon (Tabler icons exclusively)', () => {
    const { fixture } = create(alternatives());
    expect(fixture.nativeElement.querySelector('app-tabler-icon')).not.toBeNull();
  });

  it('ChangeDetectionStrategy.OnPush', () => {
    expect(ChangeDetectionStrategy.OnPush).toBe(0);
    const cmp = (CompetitorAlternativesPage as unknown as { ɵcmp: { changeDetection: number } }).ɵcmp;
    expect(cmp.changeDetection).toBe(ChangeDetectionStrategy.OnPush);
  });

  it('fewer than 2 members → 404', () => {
    const { fixture } = create({ ...alternatives(), members: [competitor()] });
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(404);
    expect(fixture.nativeElement.querySelector('article')).toBeNull();
    expect(text).toContain('404');
    expect(text).not.toContain(FORBIDDEN_MARKER);
  });

  it('unpublished member → 404', () => {
    const { fixture } = create({
      ...alternatives(),
      members: [competitor(), competitor({ status: 'draft' })],
    });
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(404);
    expect(text).toContain('404');
  });

  it('missing (null) → 404', () => {
    const { fixture } = create(null);
    const text = renderedText(fixture);

    expect(responseInit.status).toBe(404);
    expect(text).toContain('404');
  });

  it('never emits "Substantiate before publishing"', () => {
    for (const alts of [alternatives(), null]) {
      const { fixture } = create(alts);
      expect(renderedText(fixture)).not.toContain(FORBIDDEN_MARKER);
      expect(fixture.nativeElement.innerHTML).not.toContain(FORBIDDEN_MARKER);
    }
  });
});
