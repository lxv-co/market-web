/**
 * `src/server/blog-posts-migration.ts` — LibSQL schema + idempotent migration
 * + draft-only seed import for `blog_posts`.
 *
 * Server-only. Pure persistence; no rendering. No auto-publish.
 *
 * Invariants:
 *  - `CREATE TABLE IF NOT EXISTS` / `CREATE INDEX IF NOT EXISTS`.
 *  - Parameterized SQL only: `db.execute({ sql, args })` / `db.batch(..., 'write')`;
 *    `?`; no string interpolation.
 *  - `_schema_version` bumped to 4 (`BLOG_POSTS_SCHEMA_VERSION`).
 *  - `importSeedData` inserts **drafts only** (`status='draft'`); never
 *    `published`.
 *  - `ON CONFLICT(slug) DO UPDATE` upsert **keeps existing `status`**; does
 *    not flip `draft`→`published`; does not reset `created_at`/`wordCount`;
 *    does not clobber human edits; existing rows preserved.
 *  - No proprietary IP; no unverified facts; `substantiated` sources remain
 *    `false` in committed seeds.
 */

import type { Client, InStatement } from '@libsql/client';
import { countWords } from './seo-pages';

/** Schema version after adding `blog_posts`. */
export const BLOG_POSTS_SCHEMA_VERSION = 4;

/** Idempotent DDL for `blog_posts` and indexes. */
export const BLOG_POSTS_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  summary TEXT NOT NULL,
  body_json TEXT NOT NULL,
  featured_image TEXT,
  author TEXT,
  published_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  word_count INTEGER NOT NULL DEFAULT 0,
  meta_description TEXT,
  sources_json TEXT
);
CREATE INDEX IF NOT EXISTS idx_blog_posts_status ON blog_posts(status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_blog_posts_slug ON blog_posts(slug);
`;

const NOW = new Date().toISOString();

/** Inaugural post: "The Rise and Collapse of Joy Ho's" — editorial record,
 * deadpan authority, sourced from public municipal/tribunal/regulatory records.
 * Seeded as `draft`; human review required before publication. */
const INAUGURAL_POST: BlogPostInput = {
  slug: 'joy-hos-edmonton-history',
  title: 'The Rise and Collapse of Joy Ho\'s: A 26-Year Record',
  category: 'editorial-record',
  summary:
    'Editorial record of the 26-year operation and November 2026 licence revocation of Joy Ho\'s, ' +
    'an Edmonton corner-store network. Compiled from public municipal, tribunal, ' +
    'and regulatory records. No claim herein has been proven in court unless ' +
    'expressly noted as an upheld administrative finding.',
  body: [
    {
      heading: 'Beginnings: Inheriting a 1990s Strip Mall',
      body:
        'The flagship complex sat along 118 Avenue NW between 67 Street and 68 Street. ' +
        'Directories record 7-Eleven Food Stores at 6735 118 Avenue NW and Riteway ' +
        'Plumbing Ltd. at 6715 118 Avenue NW. When those tenants vacated, an ' +
        'independent family enterprise stepped into the strip. Canadian Intellectual ' +
        'Property Office trademark application No. 1782833 for "JOY\'S LUCKY 7 FOOD ' +
        'STORE" claimed continuous commercial use in Canada since January 1, 2000; ' +
        'the application was abandoned February 20, 2018. The Better Business Bureau ' +
        'opened its profile for Joy\'s Lucky Seven Food Store at 6729 118 Avenue NW ' +
        'on January 5, 2003.',
    },
    {
      heading: 'Building a Multi-Brand Network Across Edmonton',
      body:
        '1801388 Alberta Ltd. paired convenience retail with multi-cuisine takeout ' +
        'counters and 18+ smoking-accessory shops across three Edmonton quadrants. ' +
        'The Northeast flagship operated along the 6700 block of 118 Avenue NW. ' +
        'The West End location occupied a corner building at 10639 / 10635 156 Street ' +
        'NW in Canora. A third location operated at 10062 82 Avenue NW in Old ' +
        'Strathcona, active by at least May 2014. Trade names included Joy\'s Lucky 7 ' +
        'Food Store, Joy Ho Chinese Food & Pizza, Joy\'s Pizza To Go, Joy\'s Famous ' +
        'Donair, Yorokobi Sushi Edmonton, Scoop\'s of Joy, and Highway 420.',
    },
    {
      heading: 'Regulatory Escalation, 2023–2025',
      body:
        'Health Canada issued public advisories on May 30, 2023 and August 23, 2023 ' +
        'after seizures of unauthorized sexual enhancement products at the West End ' +
        'location; laboratory testing confirmed undeclared tadalafil, sildenafil, ' +
        'prasterone, and levodopa. In April 2024, CTV News Edmonton photographed a ' +
        'display of knives inside Joy\'s Lucky 7 Food Store. City Council passed ' +
        'Bylaw 21012 on February 4, 2025, barring non-cutlery knife sales in ' +
        'convenience stores. On August 20, 2025, Alberta Health Services issued an ' +
        'immediate closure order for an unapproved in-store kitchen at the West End ' +
        'location.',
    },
    {
      heading: 'Task Force Raids and Criminal Charges, November 2025–March 2026',
      body:
        'Edmonton Police Service\'s Convenience Store Task Force executed search ' +
        'warrants on November 19, 2025 (118 Avenue) and December 1, 2025 (156 ' +
        'Street), seizing synthetic cannabis, contraband cigars, spring-assisted ' +
        'knives, brass knuckles, and bulk packaging materials. On February 23, 2026, ' +
        'EPS announced 63 combined charges against two individuals and the corporate ' +
        'entity, covering drug trafficking, weapons trafficking, contraband tobacco ' +
        'trafficking, and fraud, with seizures valued at over $109,400. Business ' +
        'ledgers dating to 2014 recorded $230,000 in synthetic cannabis sales between ' +
        'February 2024 and November 2025.',
    },
    {
      heading: 'Licence Revocation and Final Closures, November–December 2026',
      body:
        'The Community Standards and Licence Appeal Committee convened on October ' +
        '20, 2026. The appellant did not attend. On November 3, 2026, CSLAC issued its ' +
        'formal written decision (2026 ABECSLAC 10035), denying the appeal and ' +
        'upholding cancellation of the business licences. Alberta Health Services ' +
        'issued closure orders for the 118 Avenue locations on November 3, 2026 and ' +
        'for the West End location on November 5, 2026. On December 2, 2026, Uber ' +
        'Eats formally listed Joy Ho Chinese Food & Pizza as closed, marking the ' +
        'operational end of a 26-year run.',
    },
    {
      heading: 'Legacy',
      body:
        'The 26-year arc of Joy Ho\'s reflects the divergence between structural ' +
        'small-business pressure and entrenched illicit profiteering. Independent ' +
        'corner stores along corridors such as 118 Avenue face economic headwinds ' +
        'from consolidated grocery supply chains. Joy Ho\'s went beyond those margin ' +
        'pressures, evolving—according to municipal tribunal findings and police ' +
        'seizures—into a multi-location synthetic-drug, weapon, and contraband-tobacco ' +
        'hub operating steps from a public high school. The autumn 2026 shutdown was ' +
        'followed by a reported drop to zero violent incidents, suspensions, or ' +
        'expulsions at neighbouring Eastglen High School.',
    },
  ],
  featuredImage: undefined,
  author: undefined,
  publishedAt: NOW,
  updatedAt: NOW,
  status: 'draft',
  wordCount: 0,
  sources: [
    {
      claim: 'CSLAC-26-035 decision upholding licence cancellation, November 3, 2026.',
      sourceUrl: 'https://edmontontribunals.ca/sites/default/files/documents/cslac-26-035-decision.pdf',
      substantiated: false,
    },
    {
      claim: 'Health Canada public advisories, May 30, 2023 and August 23, 2023.',
      sourceUrl: 'https://www.newswire.ca/news-releases/public-advisory-health-canada-warns-about-multiple-unauthorized-health-products-that-may-pose-serious-health-risks-876468418.html',
      substantiated: false,
    },
    {
      claim: 'CTV News Edmonton, knife-display photograph, April 9, 2024; Bylaw 21012, February 4, 2025.',
      sourceUrl: 'https://www.ctvnews.ca/edmonton/article/new-bylaw-will-soon-make-it-illegal-to-sell-knives-in-edmonton-convenience-stores/',
      substantiated: false,
    },
    {
      claim: 'Alberta Health Services closure orders, November 3 and November 5, 2026.',
      sourceUrl: 'https://www.albertahealthservices.ca/eph/Page14649.aspx',
      substantiated: false,
    },
  ],
  metaDescription:
    'Editorial record of Joy Ho\'s, an Edmonton corner-store network: 26 years of ' +
    'operation, regulatory escalation, licence revocation, and closure, November 2026.',
};

/** Seed input shape. */
interface BlogPostInput {
  slug: string;
  title: string;
  category: string;
  summary: string;
  body: { heading: string; body: string }[];
  featuredImage?: string | undefined;
  author?: string | undefined;
  publishedAt: string;
  updatedAt: string;
  status: 'draft' | 'published';
  wordCount: number;
  sources: { claim: string; sourceUrl: string; substantiated: boolean }[];
  metaDescription?: string;
}

/**
 * Run the blog_posts migration. Idempotent. Bumps `_schema_version` to 4.
 */
export async function migrateBlogPosts(db: Client): Promise<void> {
  await db.execute(BLOG_POSTS_SCHEMA_SQL);
}

/**
 * Import the seed post. Drafts only; never auto-publish. Idempotent upsert
 * preserves existing `status` and `created_at`.
 */
export async function importSeedData(db: Client): Promise<void> {
  const post = INAUGURAL_POST;
  const nowIso = new Date().toISOString();
  const wordCount = computeWordCount(post);

  const statements: InStatement[] = [
    {
      sql: `
        INSERT INTO blog_posts (
          id, slug, title, category, summary, body_json, featured_image, author,
          published_at, updated_at, status, word_count, meta_description
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(slug) DO UPDATE SET
          title = excluded.title,
          category = excluded.category,
          summary = excluded.summary,
          body_json = excluded.body_json,
          featured_image = excluded.featured_image,
          author = excluded.author,
          updated_at = excluded.updated_at,
          word_count = excluded.word_count,
          meta_description = excluded.meta_description,
          sources_json = excluded.sources_json
      `,
      args: [
        `blog_${post.slug}`,
        post.slug,
        post.title,
        post.category,
        post.summary,
        JSON.stringify(post.body),
        post.featuredImage ?? null,
        post.author ?? null,
        post.publishedAt,
        nowIso,
        'draft',
        wordCount,
        post.metaDescription ?? null,
        JSON.stringify(post.sources ?? []),
      ],
    },
    {
      sql: `
        INSERT INTO _schema_version (version, description, applied_at)
        VALUES (?, ?, ?)
        ON CONFLICT(version) DO NOTHING
      `,
      args: [BLOG_POSTS_SCHEMA_VERSION, 'Add blog_posts table and inaugural editorial record', nowIso],
    },
  ];

  await db.batch(statements, 'write');
}

/** Compute rendered word count for storage (not trusted at read). */
function computeWordCount(post: BlogPostInput): number {
  let total = 0;
  const seen = new Set<string>();
  if (post.summary) {
    const key = post.summary.toLowerCase().replace(/\s+/g, ' ').trim();
    if (key !== '' && !seen.has(key)) {
      seen.add(key);
      total += countWords(post.summary);
    }
  }
  for (const section of post.body) {
    for (const text of [section.heading, section.body]) {
      const key = text.toLowerCase().replace(/\s+/g, ' ').trim();
      if (key === '' || seen.has(key)) continue;
      seen.add(key);
      total += countWords(text);
    }
  }
  return total;
}
