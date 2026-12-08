/**
 * `src/server/blog-posts.ts` — Blog post model, rendered word counting,
 * and the strict truthful/IP-safe publishing gate.
 *
 * Pure server-side module. No I/O, no rendering, no JSON-LD emission here.
 *
 * Publishing invariants:
 *  - `status: 'published'` AND recomputed rendered word count >= {@link MIN_WORDS}
 *    (inclusive) AND stored `wordCount` >= {@link MIN_WORDS}.
 *  - Only `substantiated: true` facts/sources with a non-empty `sourceUrl`
 *    render; unsubstantiated content contributes no rendered words.
 *  - Never render "Substantiate before publishing". Never publish unverified
 *    claims or proprietary IP. No self-serving sourcing. No unverified
 *    marketing superlatives.
 *  - Blog posts are editorial record. Factual claims require a source.
 *    `sourceUrl` may point to public first-party Corporation routes, public
 *    repositories, or credible independent third-party sources; never to
 *    non-public / private / local hosts.
 */

import type { SeoStatus } from './seo-pages';

/** A rendered authored section. */
export interface BlogSection {
  heading: string;
  body: string;
}

/** A cited source. `substantiated` = manual human assertion. */
export interface BlogSource {
  claim: string;
  sourceUrl: string;
  substantiated: boolean;
}

/** A blog post. */
export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string; // editorial deck
  body: BlogSection[]; // authored sections, in order
  featuredImage?: string;
  author?: string; // byline; optional, collective voice default
  publishedAt: string;
  updatedAt: string;
  status: SeoStatus;
  /** Stored count; recomputed rendered count is also enforced. */
  wordCount: number;
  metaDescription?: string;
  sources?: BlogSource[];
}

/** Minimum rendered word count for a published post (inclusive). */
export const MIN_WORDS = 500;

/** Strip markdown/HTML chrome so only rendered words remain. */
function stripMarkdownToText(text: string): string {
  let out = text.replace(/<!--[\s\S]*?-->/g, ' ');
  out = out.replace(/```[a-zA-Z0-9_-]*\n?/g, ' ');
  out = out.replace(/~~~[a-zA-Z0-9_-]*\n?/g, ' ');
  out = out.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
  out = out.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  out = out.replace(/\[([^\]]*)\]\[[^\]]*\]/g, '$1');
  out = out.replace(/<[^>]*>/g, ' ');
  out = out.replace(/^\s{0,3}#{1,6}\s+/gm, ' ');
  out = out.replace(/^\s{0,3}>\s?/gm, ' ');
  out = out.replace(/^\s{0,3}(?:[-*+]|\d+[.)])\s+/gm, ' ');
  out = out.replace(/^\s{0,3}(?:[-*_]\s*){3,}$/gm, ' ');
  out = out.replace(/\|/g, ' ');
  out = out.replace(/[*_~`]/g, ' ');
  return out;
}

/** Count words in rendered text. Splits on whitespace; a word must contain at
 * least one Unicode letter/number; markdown/HTML syntax is stripped. */
function countWords(text: string): number {
  if (typeof text !== 'string' || text.trim() === '') return 0;
  const cleaned = stripMarkdownToText(text);
  let count = 0;
  for (const token of cleaned.split(/\s+/)) {
    if (token !== '' && /[\p{L}\p{N}]/u.test(token)) count += 1;
  }
  return count;
}

function isSubstantiated(entry: { substantiated: boolean; sourceUrl: string }): boolean {
  return entry.substantiated === true && typeof entry.sourceUrl === 'string' && entry.sourceUrl.trim() !== '';
}

/**
 * Total rendered words (authored sections + substantiated sources; excl chrome;
 * no raw scraped; no duplicated blocks; unsubstantiated entries excluded).
 */
export function renderedWordCount(post: BlogPost): number {
  const blocks: string[] = [];
  for (const section of post.body ?? []) {
    if (section.heading) blocks.push(section.heading);
    if (section.body) blocks.push(section.body);
  }
  if (post.summary) blocks.push(post.summary);
  for (const source of post.sources ?? []) {
    if (isSubstantiated(source) && source.claim) blocks.push(source.claim);
  }

  const seen = new Set<string>();
  let total = 0;
  for (const block of blocks) {
    const key = stripMarkdownToText(block).toLowerCase().replace(/\s+/g, ' ').trim();
    if (key === '' || seen.has(key)) continue;
    seen.add(key);
    total += countWords(block);
  }
  return total;
}

/** Publishing gate. Recomputed at read; stored fields are never trusted alone. */
export function isPublishedBlog(post: BlogPost): boolean {
  return (
    post.status === 'published' &&
    renderedWordCount(post) >= MIN_WORDS &&
    post.wordCount >= MIN_WORDS
  );
}

/** Only `substantiated: true` + non-empty `sourceUrl`. Order preserved; no mutation. */
export function substantiatedSources(sources: BlogSource[]): BlogSource[] {
  return (sources ?? [])
    .filter((source) => isSubstantiated(source))
    .map((source) => ({ ...source }));
}
