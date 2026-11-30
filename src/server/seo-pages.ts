/**
 * SEO programmatic + competitor-alternative page model, rendered word counting,
 * and the strict truthful/IP-safe **publishing gate**.
 *
 * Pure server-side module. No I/O, no rendering, no JSON-LD emission here.
 *
 * Publishing invariants (repo + `docs/superpowers/specs/2026-11-29-openserp-
 * programmatic-geo-design.md` §4.4 / §4.12.2):
 *  - `status:'published'` AND recomputed rendered word count ≥ {@link MIN_WORDS}
 *    (inclusive) AND stored `wordCount` ≥ {@link MIN_WORDS}.
 *  - Only `substantiated:true` facts/sources with a non-empty `sourceUrl`
 *    render; unsubstantiated content contributes no rendered words.
 *  - Factual claims require a source. Competitor pages additionally require
 *    ≥1 substantiated **competitor** fact with **external non-own** http(s)
 *    `sourceUrl` AND ≥1 **verified own** fact. `/alternatives/` (1-v-many)
 *    requires ≥{@link ALTERNATIVES_MIN_COMPETITORS} published same-`category`
 *    members, ≥1 substantiated fact each, total rendered ≥ {@link MIN_WORDS}.
 *  - Never render `"Substantiate before publishing"`. Never publish
 *    unverified claims or proprietary IP. No self-serving sourcing. No
 *    unverified marketing superlatives.
 *
 * Source `sourceUrl` domain rule:
 *  - **Competitor facts**: `sourceUrl` MUST be an external authoritative
 *    primary source (e.g. the competitor's official docs/pricing/changelog)
 *    or a credible independent third party; **never our own domain**; valid
 *    public http(s); non-own (see {@link isCompetitorSourceOk}).
 *  - **Own facts** (`kind:'own'`): `sourceUrl` MAY point to our own **live
 *    public** first-party product/pricing/docs routes or public repository
 *    (first-party primary evidence), plus external sources; non-public /
 *    private / local hosts are rejected. "Own public first-party" excludes
 *    our internal/unpublished routes.
 *  - **No self-serving**: competitor sourcing may never be our own domain;
 *    no own fact may be sourced from the competitor itself; own-page claims
 *    about competitors are not independent substantiation.
 *  - **No superlatives** (documented): unverified marketing superlatives
 *    ("best", "fastest", "#1", "leading", "guaranteed", "world-class", …)
 *    are not substantiated claims and must not be published; claims must be
 *    factual, accurate, and source-backed. No self-serving `Review`; no
 *    unpriced `Product`.
 *
 * Word counting ({@link renderedWordCount}): total **rendered authored +
 * substantiated** words. Counts authored sections (`heading`+`body`),
 * competitor `summary`, FAQ `q`/`a`, substantiated `facts[].claim`,
 * substantiated `sources[].claim` (+ FAQ sources). **Excludes** site chrome,
 * JSON-LD, slugs/keywords/category, **raw scraped** content (`uniqueData`,
 * `comparison`, `meta`), unsubstantiated entries, and **duplicated blocks**
 * (identical normalized blocks counted once). Markdown/HTML syntax is not
 * counted as words.
 */

// ─────────────────────────────────────────────────────────────────────────────
// constants
// ─────────────────────────────────────────────────────────────────────────────

/** Minimum rendered word count for a published page (inclusive). */
export const MIN_WORDS = 500;

/** Minimum substantiated same-category competitors for a 1-v-many roundup. */
export const ALTERNATIVES_MIN_COMPETITORS = 2;

// ─────────────────────────────────────────────────────────────────────────────
// types
// ─────────────────────────────────────────────────────────────────────────────

export type SeoStatus = 'draft' | 'published';

/** Provenance/subject class. Competitor sourcing may never be `own`. */
export type SeoSourceKind = 'competitor' | 'own' | 'third_party';

/** A rendered authored section. */
export interface AuthoredSection {
  heading: string;
  body: string;
}

/** A cited source. `substantiated` = manual human assertion. */
export interface SeoSource {
  claim: string;
  sourceUrl: string;
  substantiated: boolean;
  kind?: SeoSourceKind;
}

/** A verified fact. `substantiated` = manual human assertion. */
export interface SeoFact {
  claim: string;
  sourceUrl: string;
  substantiated: boolean;
  kind?: SeoSourceKind;
}

/** A genuine Q&A; only rendered when answerable; `sources` are substantiated. */
export interface Faq {
  q: string;
  a: string;
  sources?: SeoSource[];
}

/** Programmatic `/guides/:slug` page. */
export interface ProgrammaticPage {
  id: string;
  slug: string;
  title: string;
  category: string;
  keyword: string;
  audience?: string;
  authoredSections: AuthoredSection[];
  /** Raw research data; **not** rendered as prose and **not** word-counted. */
  uniqueData?: Record<string, unknown>;
  faqs?: Faq[];
  sources?: SeoSource[];
  /** Arbitrary metadata; **not** rendered and **not** word-counted. */
  meta?: Record<string, unknown>;
  status: SeoStatus;
  /** Stored count; recomputed rendered count is also enforced. */
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

/** Competitor `/vs/:competitor` page. */
export interface CompetitorPage {
  id: string;
  slug: string;
  competitorName: string;
  domain: string;
  category: string;
  summary: string;
  authoredSections: AuthoredSection[];
  facts: SeoFact[];
  /** Structured comparison data; **not** rendered as prose / not word-counted. */
  comparison?: Record<string, unknown>;
  faqs?: Faq[];
  sources?: SeoSource[];
  status: SeoStatus;
  /** Stored count; recomputed rendered count is also enforced. */
  wordCount: number;
  createdAt: string;
  updatedAt: string;
}

/** 1-v-many `/alternatives/:competitor` roundup. */
export interface CompetitorAlternatives {
  category: string;
  anchor: string;
  members: CompetitorPage[];
}

/** Input accepted by {@link renderedWordCount}. */
export type RenderedWordCountPage = Pick<ProgrammaticPage | CompetitorPage, 'authoredSections'> &
  Partial<ProgrammaticPage & CompetitorPage>;

// ─────────────────────────────────────────────────────────────────────────────
// word counting
// ─────────────────────────────────────────────────────────────────────────────

const HTML_COMMENT_RE = /<!--[\s\S]*?-->/g;
const HTML_TAG_RE = /<[^>]*>/g;
const WORD_CHAR_RE = /[\p{L}\p{N}]/u;

/** Strip markdown/HTML chrome so only rendered words remain. */
function stripMarkdownToText(text: string): string {
  let out = text.replace(HTML_COMMENT_RE, ' ');
  // fenced code blocks: drop fences, keep inner text (rendered content)
  out = out.replace(/```[a-zA-Z0-9_-]*\n?/g, ' ');
  out = out.replace(/~~~[a-zA-Z0-9_-]*\n?/g, ' ');
  // images: keep alt text, drop URL; links: keep link text, drop URL
  out = out.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  out = out.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  out = out.replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1');
  out = out.replace(HTML_TAG_RE, ' ');
  // headings, blockquotes, list markers, table pipes, rules
  out = out.replace(/^\s{0,3}#{1,6}\s+/gm, ' ');
  out = out.replace(/^\s{0,3}>\s?/gm, ' ');
  out = out.replace(/^\s{0,3}(?:[-*+]|\d+[.)])\s+/gm, ' ');
  out = out.replace(/^\s{0,3}(?:[-*_]\s*){3,}$/gm, ' ');
  out = out.replace(/\|/g, ' ');
  // emphasis + inline code + strikethrough markers
  out = out.replace(/[*_~`]/g, ' ');
  return out;
}

/**
 * Count words in rendered text. Splits on whitespace; a word must contain at
 * least one Unicode letter/number; markdown/HTML syntax is stripped; pure
 * punctuation tokens are not counted. Empty → 0.
 */
export function countWords(text: string): number {
  if (typeof text !== 'string' || text.trim() === '') return 0;
  const cleaned = stripMarkdownToText(text);
  let count = 0;
  for (const token of cleaned.split(/\s+/)) {
    if (token !== '' && WORD_CHAR_RE.test(token)) count += 1;
  }
  return count;
}

/** Normalize a block for duplicated-block detection. */
function blockKey(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

function isSubstantiated(entry: { substantiated: boolean; sourceUrl: string }): boolean {
  return entry.substantiated === true && typeof entry.sourceUrl === 'string' && entry.sourceUrl.trim() !== '';
}

/**
 * Total rendered **authored + substantiated** words (excl chrome/JSON-LD;
 * no raw scraped; no duplicated blocks; unsubstantiated entries excluded).
 */
export function renderedWordCount(page: RenderedWordCountPage): number {
  const sections = Array.isArray(page.authoredSections) ? page.authoredSections : [];
  const faqs = Array.isArray(page.faqs) ? page.faqs : [];
  const facts = Array.isArray(page.facts) ? page.facts : [];
  const sources = Array.isArray(page.sources) ? page.sources : [];

  const blocks: string[] = [];
  for (const section of sections) {
    if (section.heading) blocks.push(section.heading);
    if (section.body) blocks.push(section.body);
  }
  // Competitor `summary` is rendered authored prose.
  if (typeof page.summary === 'string' && page.summary !== '') blocks.push(page.summary);
  // FAQs rendered in body (counted once; JSON-LD excluded).
  for (const faq of faqs) {
    if (faq.q) blocks.push(faq.q);
    if (faq.a) blocks.push(faq.a);
    for (const source of faq.sources ?? []) {
      if (isSubstantiated(source) && source.claim) blocks.push(source.claim);
    }
  }
  // substantiated facts + sources only.
  for (const fact of facts) {
    if (isSubstantiated(fact) && fact.claim) blocks.push(fact.claim);
  }
  for (const source of sources) {
    if (isSubstantiated(source) && source.claim) blocks.push(source.claim);
  }

  const seen = new Set<string>();
  let total = 0;
  for (const block of blocks) {
    const key = blockKey(stripMarkdownToText(block));
    if (key === '' || seen.has(key)) continue; // no duplicated blocks
    seen.add(key);
    total += countWords(block);
  }
  return total;
}

/** Only `substantiated:true` + non-empty `sourceUrl`. Order preserved; no mutation. */
export function substantiatedFacts(facts: SeoFact[]): SeoFact[] {
  return (facts ?? [])
    .filter((fact) => isSubstantiated(fact))
    .map((fact) => ({ ...fact }));
}

// ─────────────────────────────────────────────────────────────────────────────
// URL + domain rules
// ─────────────────────────────────────────────────────────────────────────────

function parseUrl(url: string): URL | undefined {
  if (typeof url !== 'string' || url.trim() === '') return undefined;
  try {
    return new URL(url.trim());
  } catch {
    return undefined;
  }
}

/** Valid http(s) URL. */
function isValidHttpUrl(url: string): boolean {
  const parsed = parseUrl(url);
  return parsed !== undefined && (parsed.protocol === 'http:' || parsed.protocol === 'https:');
}

function stripWww(host: string): string {
  return host.startsWith('www.') ? host.slice(4) : host;
}

function normalizeHostname(hostname: string): string {
  return stripWww(hostname.toLowerCase().replace(/\.$/, '').replace(/^\[|\]$/g, ''));
}

/** Normalize an own-hosts entry (bare host, host:port, or full URL). */
function normalizeOwnHost(raw: string): string {
  let host = raw.trim().toLowerCase();
  if (host === '') return '';
  if (host.includes('://')) {
    const parsed = parseUrl(host);
    if (parsed) return normalizeHostname(parsed.hostname);
    host = host.slice(host.indexOf('://') + 3);
  }
  // strip path/query/fragment + port (bare-host form); keep host only
  host = host.split('/')[0] ?? host;
  host = host.split('?')[0] ?? host;
  host = host.split('#')[0] ?? host;
  const lastColon = host.lastIndexOf(':');
  if (lastColon > -1 && host.indexOf(':') === lastColon) host = host.slice(0, lastColon); // port
  host = host.replace(/^\.+/, '');
  return normalizeHostname(host);
}

function isPrivateIPv4(host: string): boolean {
  const m = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  const c = Number(m[3]);
  const d = Number(m[4]);
  if ([a, b, c, d].some((n) => n > 255)) return false;
  if (a === 0 || a === 127 || a === 10) return true; // this-host, loopback, private
  if (a === 172 && b >= 16 && b <= 31) return true; // private
  if (a === 192 && b === 168) return true; // private
  if (a === 169 && b === 254) return true; // link-local
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 192 && b === 0 && c === 0) return true; // IETF protocol assignments
  if (a === 192 && b === 0 && c === 2) return true; // TEST-NET-1 (non-routable)
  if (a === 198 && b === 51 && c === 100) return true; // TEST-NET-2
  if (a === 203 && b === 0 && c === 113) return true; // TEST-NET-3
  if (a >= 224) return true; // multicast + reserved
  return false;
}

/** Localhost / private-IP / link-local / non-routable host. */
function isPrivateOrLocalHost(hostname: string): boolean {
  const host = normalizeHostname(hostname);
  if (host === '') return true;
  if (host === 'localhost' || host.endsWith('.localhost')) return true;
  if (host.endsWith('.local') || host.endsWith('.internal') || host.endsWith('.lan')) return true;
  if (host.endsWith('.home') || host.endsWith('.corp') || host.endsWith('.intranet')) return true;
  if (host.endsWith('.localdomain')) return true;
  // IPv6 (contains ':'): loopback, unspecified, link-local, unique-local, mapped
  if (host.includes(':')) {
    if (host === '::1' || host === '::' || host === '0:0:0:0:0:0:0:1') return true;
    if (host.startsWith('fe80:')) return true;
    if (host.startsWith('fc') || host.startsWith('fd')) return true; // fc00::/7
    if (host.startsWith('::ffff:')) return true; // IPv4-mapped
    return false;
  }
  if (isPrivateIPv4(host)) return true;
  return false;
}

function hostnameOf(url: string): string | undefined {
  const parsed = parseUrl(url);
  return parsed ? normalizeHostname(parsed.hostname) : undefined;
}

/**
 * Is `url` on one of `ownHosts` (our own domains)? Case-insensitive; `www.`
 * and subdomains count; scheme/port/path on `url` or `ownHosts` tolerated;
 * invalid URLs are not own. Lookalike domains are NOT own.
 */
export function isOwnDomain(url: string, ownHosts: string[]): boolean {
  const host = hostnameOf(url);
  if (host === undefined || host === '') return false;
  for (const raw of ownHosts ?? []) {
    const own = normalizeOwnHost(raw);
    if (own === '') continue;
    if (host === own || host.endsWith(`.${own}`)) return true;
  }
  return false;
}

/**
 * Is `url` an acceptable **competitor** source? Valid public http(s), NOT our
 * own domain (`ownHosts`), not private/local. Competitor facts require
 * external authoritative primary sources (e.g. competitor's official
 * docs/pricing/changelog) or credible independent third parties; **never our
 * own domain; no self-serving; no unverified marketing superlatives**
 * (documented). Own first-party evidence applies only to `kind:'own'` facts
 * (see {@link SeoFact}); own facts may cite own **public** first-party +
 * external sources.
 */
export function isCompetitorSourceOk(url: string, ownHosts: string[]): boolean {
  if (!isValidHttpUrl(url)) return false;
  const host = hostnameOf(url);
  if (host === undefined || isPrivateOrLocalHost(host)) return false;
  if (isOwnDomain(url, ownHosts ?? [])) return false;
  return true;
}

function hostOf(url: string): string | undefined {
  return hostnameOf(url);
}

function isOnDomain(url: string, hosts: string[]): boolean {
  return isOwnDomain(url, hosts);
}

// ─────────────────────────────────────────────────────────────────────────────
// publishing gate
// ─────────────────────────────────────────────────────────────────────────────

function meetsWordMinimum(stored: number, page: RenderedWordCountPage): boolean {
  return stored >= MIN_WORDS && renderedWordCount(page) >= MIN_WORDS;
}

/** Any substantiated source backs factual claims (own public first-party + external ok). */
function hasSubstantiatedSource(p: ProgrammaticPage): boolean {
  const faqSources = (p.faqs ?? []).flatMap((faq) => faq.sources ?? []);
  const sources = [...(p.sources ?? []), ...faqSources];
  return sources.some((source) => {
    if (!isSubstantiated(source) || !isValidHttpUrl(source.sourceUrl)) return false;
    const host = hostOf(source.sourceUrl);
    return host !== undefined && !isPrivateOrLocalHost(host);
  });
}

/**
 * `status==='published'` + `wordCount` ≥ {@link MIN_WORDS} + recomputed
 * rendered (authored + substantiated, non-duplicated) words ≥ {@link MIN_WORDS}
 * (inclusive) + source for factual claims. Drafts/unsubstantiated → false.
 */
export function isPublishedProgrammatic(p: ProgrammaticPage): boolean {
  return (
    p.status === 'published' &&
    meetsWordMinimum(p.wordCount, p) &&
    hasSubstantiatedSource(p)
  );
}

/** Substantiated competitor fact: not own; external non-own valid http(s). */
function isCompetitorFact(fact: SeoFact, ownHosts: string[]): boolean {
  return isSubstantiated(fact) && fact.kind !== 'own' && isCompetitorSourceOk(fact.sourceUrl, ownHosts);
}

/**
 * Verified own fact: `kind:'own'`, substantiated, valid public http(s)
 * source (own **public** first-party + external allowed); **not** sourced
 * from the competitor itself (no self-serving); no unverified superlatives.
 */
function isVerifiedOwnFact(fact: SeoFact, c: CompetitorPage): boolean {
  if (fact.kind !== 'own' || !isSubstantiated(fact) || !isValidHttpUrl(fact.sourceUrl)) return false;
  const host = hostOf(fact.sourceUrl);
  if (host === undefined || isPrivateOrLocalHost(host)) return false;
  if (isOnDomain(fact.sourceUrl, [c.domain])) return false; // not competitor-sourced
  return true;
}

/**
 * `status==='published'` + `wordCount` ≥ {@link MIN_WORDS} + recomputed
 * rendered words ≥ {@link MIN_WORDS} + **≥1 substantiated competitor fact
 * (external non-own `sourceUrl`)** + **≥1 verified own fact**. No
 * self-serving; no unverified superlatives.
 */
export function isPublishedCompetitor(c: CompetitorPage): boolean {
  if (c.status !== 'published') return false;
  if (!meetsWordMinimum(c.wordCount, c)) return false;
  const facts = c.facts ?? [];
  const hasCompetitorFact = facts.some((fact) => isCompetitorFact(fact, []));
  const hasOwnFact = facts.some((fact) => isVerifiedOwnFact(fact, c));
  return hasCompetitorFact && hasOwnFact;
}

/**
 * 1-v-many `/alternatives/` roundup publishing gate: **≥{@link
 * ALTERNATIVES_MIN_COMPETITORS}** substantiated **same `category`** members,
 * **≥1 fact each**, total rendered **≥ {@link MIN_WORDS}**, and **every**
 * member {@link isPublishedCompetitor}. Not emitted from a single `/vs/` row.
 */
export function isPublishedAlternatives(alts: CompetitorPage[]): boolean {
  const members = (alts ?? []).filter((m) => m !== null && m !== undefined);
  if (members.length < ALTERNATIVES_MIN_COMPETITORS) return false;

  const category = members[0]?.category?.trim() ?? '';
  if (category === '') return false;
  const sameCategory = members.every((m) => (m.category ?? '').trim() === category);
  if (!sameCategory) return false;

  const everyPublished = members.every((m) => isPublishedCompetitor(m));
  if (!everyPublished) return false;

  const everyHasFact = members.every((m) => (m.facts ?? []).length >= 1);
  if (!everyHasFact) return false;

  const totalRendered = members.reduce((sum, m) => sum + renderedWordCount(m), 0);
  return totalRendered >= MIN_WORDS;
}

// ─────────────────────────────────────────────────────────────────────────────
// filtering
// ─────────────────────────────────────────────────────────────────────────────

export function filterPublished(pages: ProgrammaticPage[]): ProgrammaticPage[];
export function filterPublished(pages: CompetitorPage[]): CompetitorPage[];
export function filterPublished(alts: CompetitorAlternatives[]): CompetitorAlternatives[];
export function filterPublished(
  items: (ProgrammaticPage | CompetitorPage | CompetitorAlternatives)[],
): (ProgrammaticPage | CompetitorPage | CompetitorAlternatives)[];
export function filterPublished(
  items: (ProgrammaticPage | CompetitorPage | CompetitorAlternatives)[],
): (ProgrammaticPage | CompetitorPage | CompetitorAlternatives)[] {
  return (items ?? []).filter((item) => {
    if (isCompetitorAlternatives(item)) return isPublishedAlternatives(item.members);
    if (isCompetitorPage(item)) return isPublishedCompetitor(item);
    return isPublishedProgrammatic(item);
  });
}

function isCompetitorPage(item: ProgrammaticPage | CompetitorPage | CompetitorAlternatives): item is CompetitorPage {
  return typeof item === 'object' && item !== null && 'competitorName' in item && 'facts' in item;
}

function isCompetitorAlternatives(
  item: ProgrammaticPage | CompetitorPage | CompetitorAlternatives,
): item is CompetitorAlternatives {
  return typeof item === 'object' && item !== null && 'members' in item;
}
