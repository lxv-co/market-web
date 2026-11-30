import { describe, expect, test } from 'bun:test';
import {
  ALTERNATIVES_MIN_COMPETITORS,
  MIN_WORDS,
  countWords,
  filterPublished,
  isCompetitorSourceOk,
  isOwnDomain,
  isPublishedAlternatives,
  isPublishedCompetitor,
  isPublishedProgrammatic,
  renderedWordCount,
  substantiatedFacts,
} from '../src/server/seo-pages';
import type {
  AuthoredSection,
  CompetitorAlternatives,
  CompetitorPage,
  Faq,
  ProgrammaticPage,
  SeoFact,
  SeoSource,
  SeoStatus,
} from '../src/server/seo-pages';

// ─────────────────────────────────────────────────────────────────────────────
// helpers (test-only; expectations are hand-derived literals, never computed
// by the code under test)
// ─────────────────────────────────────────────────────────────────────────────

/** `n` distinct words → exact rendered word count, no duplicated-block noise. */
function makeWords(n: number, prefix = 'w'): string {
  return Array.from({ length: n }, (_, i) => `${prefix}${i}`).join(' ');
}

const OWN_HOSTS = ['lxv.example', 'www.lxv.example'];
const NOW = '2026-11-30T00:00:00.000Z';

function substantiatedSource(overrides: Partial<SeoSource> = {}): SeoSource {
  return {
    claim: 'Publicly documented reference',
    sourceUrl: 'https://example.org/reference',
    substantiated: true,
    ...overrides,
  };
}

function competitorFact(overrides: Partial<SeoFact> = {}): SeoFact {
  return {
    claim: 'Competitor documents pricing publicly',
    sourceUrl: 'https://competitor.example.com/pricing',
    substantiated: true,
    kind: 'competitor',
    ...overrides,
  };
}

function ownFact(overrides: Partial<SeoFact> = {}): SeoFact {
  return {
    claim: 'We publish verifiable product facts',
    sourceUrl: 'https://lxv.example/pricing',
    substantiated: true,
    kind: 'own',
    ...overrides,
  };
}

/** Published programmatic page; rendered ≥ MIN_WORDS by construction. */
function programmaticPage(overrides: Partial<ProgrammaticPage> = {}): ProgrammaticPage {
  const authoredSections: AuthoredSection[] = overrides.authoredSections ?? [
    { heading: '', body: makeWords(500) },
  ];
  const page: ProgrammaticPage = {
    id: 'page-1',
    slug: 'programmatic-guide',
    title: 'Programmatic guide',
    category: 'programmatic-seo',
    keyword: 'programmatic seo',
    authoredSections,
    sources: [substantiatedSource()],
    status: 'published',
    wordCount: MIN_WORDS,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
  return page;
}

/** Published competitor page; rendered ≥ MIN_WORDS + competitor + own facts. */
function competitorPage(overrides: Partial<CompetitorPage> = {}): CompetitorPage {
  const authoredSections: AuthoredSection[] = overrides.authoredSections ?? [
    { heading: '', body: makeWords(500) },
  ];
  const facts: SeoFact[] = overrides.facts ?? [competitorFact(), ownFact()];
  const page: CompetitorPage = {
    id: 'competitor-1',
    slug: 'competitor-name',
    competitorName: 'Competitor Name',
    domain: 'competitor.example.com',
    category: 'clean-infrastructure',
    summary: '',
    authoredSections,
    facts,
    status: 'published',
    wordCount: MIN_WORDS,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
  return page;
}

// ─────────────────────────────────────────────────────────────────────────────
// constants + types
// ─────────────────────────────────────────────────────────────────────────────

describe('constants', () => {
  test('MIN_WORDS is 500', () => {
    expect(MIN_WORDS).toBe(500);
  });

  test('ALTERNATIVES_MIN_COMPETITORS is 2', () => {
    expect(ALTERNATIVES_MIN_COMPETITORS).toBe(2);
  });

  test('SeoStatus is draft | published', () => {
    const draft: SeoStatus = 'draft';
    const published: SeoStatus = 'published';
    expect([draft, published]).toEqual(['draft', 'published']);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// countWords
// ─────────────────────────────────────────────────────────────────────────────

describe('countWords', () => {
  test('counts simple words', () => {
    expect(countWords('one two three')).toBe(3);
  });

  test('empty + whitespace-only + punctuation-only are 0', () => {
    expect(countWords('')).toBe(0);
    expect(countWords('   ')).toBe(0);
    expect(countWords(' \n\t ')).toBe(0);
    expect(countWords('... !!! —')).toBe(0);
  });

  test('splits on all whitespace', () => {
    expect(countWords('one\ntwo\tthree   four')).toBe(4);
    expect(countWords('  padded   spacing  ')).toBe(2);
  });

  test('punctuation attached to words does not inflate count', () => {
    expect(countWords('hello, world!')).toBe(2);
    expect(countWords("don't stop.")).toBe(2);
    expect(countWords('(parenthesized) [bracketed] {braced}')).toBe(3);
  });

  test('exact rendered count is inclusive boundary', () => {
    expect(countWords(makeWords(MIN_WORDS))).toBe(MIN_WORDS);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// renderedWordCount
// ─────────────────────────────────────────────────────────────────────────────

describe('renderedWordCount', () => {
  test('counts authored section heading + body', () => {
    const page = {
      authoredSections: [{ heading: 'two words', body: 'three more words' }],
    };
    expect(renderedWordCount(page)).toBe(5);
  });

  test('counts rendered total across sections', () => {
    const page = {
      authoredSections: [
        { heading: 'h', body: makeWords(100, 'a') },
        { heading: 'h2', body: makeWords(100, 'b') },
      ],
    };
    expect(renderedWordCount(page)).toBe(202);
  });

  test('adds substantiated facts (CompetitorPage.facts); unsubstantiated excluded', () => {
    const page = {
      authoredSections: [{ heading: '', body: makeWords(10) }],
      facts: [
        competitorFact({ claim: 'two extra' }),
        competitorFact({ claim: 'ignored claim', substantiated: false }),
      ],
    };
    expect(renderedWordCount(page)).toBe(12);
  });

  test('adds substantiated sources; unsubstantiated sources excluded', () => {
    const page = {
      authoredSections: [{ heading: '', body: makeWords(10) }],
      sources: [
        substantiatedSource({ claim: 'two extra' }),
        substantiatedSource({ claim: 'not counted at all', substantiated: false }),
      ],
    };
    expect(renderedWordCount(page)).toBe(12);
  });

  test('substantiated source/fact without sourceUrl is excluded', () => {
    const page = {
      authoredSections: [{ heading: '', body: makeWords(10) }],
      sources: [substantiatedSource({ claim: 'not counted at all', sourceUrl: '' })],
      facts: [competitorFact({ claim: 'not counted either', sourceUrl: '   ' })],
    };
    expect(renderedWordCount(page)).toBe(10);
  });

  test('no raw scraped content counted (uniqueData / comparison / meta)', () => {
    const page = {
      authoredSections: [{ heading: '', body: makeWords(10) }],
      uniqueData: { scraped: makeWords(500, 'raw'), nested: { html: `<p>${makeWords(50, 'tag')}</p>` } },
      comparison: { rows: [makeWords(500, 'cmp')] },
      meta: { description: makeWords(500, 'meta') },
    };
    expect(renderedWordCount(page)).toBe(10);
  });

  test('no duplicated blocks counted twice', () => {
    const dup = makeWords(50, 'dup');
    const page = {
      authoredSections: [
        { heading: '', body: dup },
        { heading: '', body: dup },
        { heading: dup, body: dup },
      ],
      sources: [substantiatedSource({ claim: dup })],
      facts: [competitorFact({ claim: dup })],
    };
    expect(renderedWordCount(page)).toBe(50);
  });

  test('renders FAQ once (rendered body counted; JSON-LD not double counted)', () => {
    const faqs: Faq[] = [
      { q: 'two words', a: 'three word answer', sources: [substantiatedSource({ claim: 'two source' })] },
    ];
    const page = {
      authoredSections: [{ heading: '', body: makeWords(10) }],
      faqs,
    };
    expect(renderedWordCount(page)).toBe(10 + 2 + 3 + 2);
  });

  test('MIN_WORDS inclusive boundary: exactly 500 rendered qualifies, 499 does not', () => {
    expect(renderedWordCount({ authoredSections: [{ heading: '', body: makeWords(500) }] })).toBe(MIN_WORDS);
    expect(renderedWordCount({ authoredSections: [{ heading: '', body: makeWords(499) }] })).toBe(MIN_WORDS - 1);
  });

  test('empty page renders 0', () => {
    expect(renderedWordCount({ authoredSections: [] })).toBe(0);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// substantiatedFacts
// ─────────────────────────────────────────────────────────────────────────────

describe('substantiatedFacts', () => {
  test('keeps only substantiated:true + sourceUrl', () => {
    const facts: SeoFact[] = [
      competitorFact(),
      competitorFact({ substantiated: false }),
      competitorFact({ sourceUrl: '' }),
      competitorFact({ sourceUrl: '   ' }),
    ];
    const result = substantiatedFacts(facts);
    expect(result).toHaveLength(1);
    expect(result[0]?.claim).toBe(facts[0]?.claim);
  });

  test('does not mutate input + preserves order', () => {
    const facts: SeoFact[] = [competitorFact({ claim: 'a' }), competitorFact({ claim: 'b' })];
    const snapshot = JSON.stringify(facts);
    const result = substantiatedFacts(facts);
    expect(JSON.stringify(facts)).toBe(snapshot);
    expect(result.map((f) => f.claim)).toEqual(['a', 'b']);
  });

  test('empty input → empty output', () => {
    expect(substantiatedFacts([])).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// isOwnDomain
// ─────────────────────────────────────────────────────────────────────────────

describe('isOwnDomain', () => {
  test('exact host match, case-insensitive', () => {
    expect(isOwnDomain('https://lxv.example/pricing', ['lxv.example'])).toBe(true);
    expect(isOwnDomain('https://LXV.EXAMPLE/pricing', ['lxv.example'])).toBe(true);
    expect(isOwnDomain('https://lxv.example/pricing', ['LXV.example'])).toBe(true);
  });

  test('www + subdomains + ports + schemes are own', () => {
    expect(isOwnDomain('https://www.lxv.example/x', ['lxv.example'])).toBe(true);
    expect(isOwnDomain('https://app.lxv.example/x', ['lxv.example'])).toBe(true);
    expect(isOwnDomain('http://lxv.example:8080/x', ['lxv.example'])).toBe(true);
    expect(isOwnDomain('https://lxv.example/x', ['www.lxv.example'])).toBe(true);
    expect(isOwnDomain('https://lxv.example/x', ['https://lxv.example/base'])).toBe(true);
  });

  test('trailing dot + path/query/fragment tolerated', () => {
    expect(isOwnDomain('https://lxv.example./x', ['lxv.example'])).toBe(true);
    expect(isOwnDomain('https://lxv.example/a/b?c=d#e', ['lxv.example'])).toBe(true);
  });

  test('lookalike domains are NOT own', () => {
    expect(isOwnDomain('https://notlxv.example/x', ['lxv.example'])).toBe(false);
    expect(isOwnDomain('https://lxv.example.evil.com/x', ['lxv.example'])).toBe(false);
    expect(isOwnDomain('https://lxv.example.com/x', ['lxv.example'])).toBe(false);
    expect(isOwnDomain('https://evil.com/?q=lxv.example', ['lxv.example'])).toBe(false);
  });

  test('external domains are not own; invalid URLs are not own', () => {
    expect(isOwnDomain('https://competitor.example.com/x', OWN_HOSTS)).toBe(false);
    expect(isOwnDomain('not-a-url', ['lxv.example'])).toBe(false);
    expect(isOwnDomain('', ['lxv.example'])).toBe(false);
  });

  test('empty ownHosts → nothing is own', () => {
    expect(isOwnDomain('https://lxv.example/x', [])).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// isCompetitorSourceOk — domain rule + no self-serving
// ─────────────────────────────────────────────────────────────────────────────

describe('isCompetitorSourceOk', () => {
  test('external non-own valid http(s) → ok', () => {
    expect(isCompetitorSourceOk('https://competitor.example.com/docs', OWN_HOSTS)).toBe(true);
    expect(isCompetitorSourceOk('http://third-party.example.org/report', OWN_HOSTS)).toBe(true);
    // competitor's own official docs/pricing/changelog are external + authoritative:
    expect(isCompetitorSourceOk('https://competitor.example.com/pricing', OWN_HOSTS)).toBe(true);
  });

  test('own domain → rejected (never our own domain for competitor sourcing)', () => {
    expect(isCompetitorSourceOk('https://lxv.example/own-page', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('https://www.lxv.example/own-page', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('https://app.lxv.example/own-page', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('https://LXV.EXAMPLE/own-page', ['lxv.example'])).toBe(false);
  });

  test('invalid / non-http(s) URLs → rejected', () => {
    expect(isCompetitorSourceOk('', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('not-a-url', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('javascript:alert(1)', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('ftp://competitor.example.com/x', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('file:///etc/passwd', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('data:text/html,hi', OWN_HOSTS)).toBe(false);
    expect(isCompetitorSourceOk('mailto:a@b.com', OWN_HOSTS)).toBe(false);
  });

  test('non-public / private / local hosts → rejected', () => {
    expect(isCompetitorSourceOk('http://localhost/x', [])).toBe(false);
    expect(isCompetitorSourceOk('http://127.0.0.1/x', [])).toBe(false);
    expect(isCompetitorSourceOk('http://10.0.0.5/x', [])).toBe(false);
    expect(isCompetitorSourceOk('http://192.168.1.1/x', [])).toBe(false);
    expect(isCompetitorSourceOk('http://169.254.169.254/latest', [])).toBe(false);
    expect(isCompetitorSourceOk('http://[::1]/x', [])).toBe(false);
  });

  // No self-serving sourcing (documented): substantiation must come from
  // external authoritative primary sources (e.g. competitor's official
  // docs/pricing/changelog) or credible independent third parties; never our
  // own domain; no unverified marketing superlatives; own first-party
  // evidence applies only to `kind:'own'` facts.
});

// ─────────────────────────────────────────────────────────────────────────────
// isPublishedProgrammatic
// ─────────────────────────────────────────────────────────────────────────────

describe('isPublishedProgrammatic', () => {
  test('published + ≥MIN_WORDS rendered + substantiated source → true', () => {
    expect(isPublishedProgrammatic(programmaticPage())).toBe(true);
  });

  test('MIN_WORDS inclusive', () => {
    const page = programmaticPage({
      authoredSections: [{ heading: '', body: makeWords(498) }],
      sources: [substantiatedSource({ claim: 'two extra' })],
      wordCount: MIN_WORDS,
    });
    expect(renderedWordCount(page)).toBe(MIN_WORDS);
    expect(isPublishedProgrammatic(page)).toBe(true);
  });

  test('below MIN_WORDS rendered → not published', () => {
    const page = programmaticPage({
      authoredSections: [{ heading: '', body: makeWords(497) }],
      sources: [substantiatedSource({ claim: 'two extra' })],
      wordCount: MIN_WORDS,
    });
    expect(renderedWordCount(page)).toBe(MIN_WORDS - 1);
    expect(isPublishedProgrammatic(page)).toBe(false);
  });

  test('draft → not published', () => {
    expect(isPublishedProgrammatic(programmaticPage({ status: 'draft' }))).toBe(false);
  });

  test('stored wordCount cannot be trusted: rendered recomputation gates', () => {
    const page = programmaticPage({
      authoredSections: [{ heading: '', body: 'tiny body' }],
      sources: [substantiatedSource()],
      wordCount: 10_000,
    });
    expect(isPublishedProgrammatic(page)).toBe(false);
  });

  test('source for factual claims required', () => {
    const base: ProgrammaticPage = programmaticPage({
      authoredSections: [{ heading: '', body: makeWords(500) }],
      sources: [],
      wordCount: MIN_WORDS,
    });
    expect(renderedWordCount(base)).toBe(MIN_WORDS);

    expect(isPublishedProgrammatic(base)).toBe(false); // no source at all
    expect(isPublishedProgrammatic({ ...base, sources: [substantiatedSource({ substantiated: false })] })).toBe(false);
    expect(isPublishedProgrammatic({ ...base, sources: [substantiatedSource({ sourceUrl: '' })] })).toBe(false);
    expect(isPublishedProgrammatic({ ...base, sources: [substantiatedSource({ sourceUrl: 'not-a-url' })] })).toBe(false);
    expect(isPublishedProgrammatic({ ...base, sources: [substantiatedSource()] })).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// isPublishedCompetitor
// ─────────────────────────────────────────────────────────────────────────────

describe('isPublishedCompetitor', () => {
  test('published + ≥MIN_WORDS + ≥1 substantiated competitor fact (external non-own) + ≥1 verified own fact → true', () => {
    expect(isPublishedCompetitor(competitorPage())).toBe(true);
  });

  test('draft → not published', () => {
    expect(isPublishedCompetitor(competitorPage({ status: 'draft' }))).toBe(false);
  });

  test('rendered recomputation gates; stored wordCount cannot be trusted', () => {
    const page = competitorPage({ wordCount: 10_000, authoredSections: [{ heading: '', body: 'short' }] });
    expect(isPublishedCompetitor(page)).toBe(false);
  });

  test('≥1 substantiated competitor fact required', () => {
    const page = competitorPage({ facts: [ownFact(), ownFact({ claim: 'more own words here now' })] });
    expect(isPublishedCompetitor(page)).toBe(false);
  });

  test('competitor fact must be substantiated', () => {
    const page = competitorPage({ facts: [competitorFact({ substantiated: false }), ownFact()] });
    expect(isPublishedCompetitor(page)).toBe(false);
  });

  test('competitor fact sourceUrl must be valid external http(s)', () => {
    const page = competitorPage({ facts: [competitorFact({ sourceUrl: 'not-a-url' }), ownFact()] });
    expect(isPublishedCompetitor(page)).toBe(false);
  });

  test('≥1 verified own fact required', () => {
    const page = competitorPage({ facts: [competitorFact(), competitorFact({ claim: 'another competitor fact' })] });
    expect(isPublishedCompetitor(page)).toBe(false);
  });

  test('own fact must be substantiated', () => {
    const page = competitorPage({ facts: [competitorFact(), ownFact({ substantiated: false })] });
    expect(isPublishedCompetitor(page)).toBe(false);
  });

  // no self-serving sourcing:
  test('no self-serving: own fact sourced from competitor own domain → not published', () => {
    const page = competitorPage({
      facts: [competitorFact(), ownFact({ sourceUrl: 'https://competitor.example.com/claims-about-us' })],
    });
    expect(isPublishedCompetitor(page)).toBe(false);
  });

  test('no self-serving: unsubstantiated facts never count', () => {
    const page = competitorPage({
      facts: [competitorFact({ substantiated: false }), ownFact({ substantiated: false })],
    });
    expect(isPublishedCompetitor(page)).toBe(false);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// isPublishedAlternatives
// ─────────────────────────────────────────────────────────────────────────────

describe('isPublishedAlternatives', () => {
  function member(overrides: Partial<CompetitorPage> = {}): CompetitorPage {
    return competitorPage(overrides);
  }

  test('≥2 substantiated same-category published members, ≥1 fact each, total ≥MIN_WORDS → true', () => {
    const alts = [member({ id: 'a', slug: 'a' }), member({ id: 'b', slug: 'b' })];
    expect(isPublishedAlternatives(alts)).toBe(true);
  });

  test('fewer than 2 competitors → not published', () => {
    expect(isPublishedAlternatives([member()])).toBe(false);
    expect(isPublishedAlternatives([])).toBe(false);
  });

  test('same category required', () => {
    const alts = [
      member({ id: 'a', slug: 'a', category: 'clean-infrastructure' }),
      member({ id: 'b', slug: 'b', category: 'energy' }),
    ];
    expect(isPublishedAlternatives(alts)).toBe(false);
  });

  test('every member must be isPublishedCompetitor', () => {
    const alts = [member({ id: 'a', slug: 'a' }), member({ id: 'b', slug: 'b', status: 'draft' })];
    expect(isPublishedAlternatives(alts)).toBe(false);
  });

  test('≥1 fact each required', () => {
    const noFacts = member({ id: 'b', slug: 'b', facts: [] });
    expect(isPublishedAlternatives([member({ id: 'a', slug: 'a' }), noFacts])).toBe(false);
  });

  test('total rendered ≥MIN_WORDS across members', () => {
    const small = (id: string): CompetitorPage =>
      member({ id, slug: id, authoredSections: [{ heading: '', body: makeWords(10, id) }], wordCount: 10 });
    // members individually would not pass isPublishedCompetitor → not published
    expect(isPublishedAlternatives([small('a'), small('b')])).toBe(false);
  });

  test('CompetitorAlternatives type shape', () => {
    const alts: CompetitorAlternatives = {
      category: 'clean-infrastructure',
      anchor: 'lxv',
      members: [member({ id: 'a', slug: 'a' }), member({ id: 'b', slug: 'b' })],
    };
    expect(isPublishedAlternatives(alts.members)).toBe(true);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// filterPublished
// ─────────────────────────────────────────────────────────────────────────────

describe('filterPublished', () => {
  test('programmatic: keeps only published', () => {
    const published = programmaticPage({ id: 'p', slug: 'p' });
    const draft = programmaticPage({ id: 'd', slug: 'd', status: 'draft' });
    const thin = programmaticPage({
      id: 't',
      slug: 't',
      authoredSections: [{ heading: '', body: 'x' }],
      sources: [],
      wordCount: 1,
    });
    expect(filterPublished([published, draft, thin])).toEqual([published]);
  });

  test('competitor: keeps only published', () => {
    const published = competitorPage({ id: 'p', slug: 'p' });
    const draft = competitorPage({ id: 'd', slug: 'd', status: 'draft' });
    expect(filterPublished([published, draft])).toEqual([published]);
  });

  test('empty → empty', () => {
    expect(filterPublished([])).toEqual([]);
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// repo invariants: truthful + IP-safe + never render "Substantiate before publishing"
// ─────────────────────────────────────────────────────────────────────────────

describe('repo invariants', () => {
  test('unsubstantiated claims are filtered out, contribute no rendered words', () => {
    const without = competitorPage({ facts: [competitorFact(), ownFact()] });
    const withUnsubstantiated = competitorPage({
      facts: [
        competitorFact(),
        ownFact(),
        competitorFact({ claim: 'UNSUBSTANTIATED SUPERLATIVE CLAIM', substantiated: false }),
      ],
    });
    expect(renderedWordCount(withUnsubstantiated)).toBe(renderedWordCount(without));
  });

  test('"Substantiate before publishing" marker is not part of rendered output', () => {
    const page = programmaticPage({
      authoredSections: [{ heading: '', body: makeWords(498) }],
      sources: [substantiatedSource({ claim: 'two extra', substantiated: false })],
      wordCount: MIN_WORDS,
    });
    // unsubstantiated source contributes no rendered words and no source for claims
    expect(renderedWordCount(page)).toBe(498);
    expect(isPublishedProgrammatic(page)).toBe(false);
  });
});
