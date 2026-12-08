/**
 * `src/server/blog-posts-api.ts` — public + admin JSON API for blog posts.
 *
 * Reads `blog_posts` (LibSQL, parameterized `?` bindings only; table created
 * by `migrateBlogPosts`). **Recompute at read**: the publishing gate
 * (`isPublishedBlog`) is re-evaluated against freshly loaded rows; stored
 * `status`/`word_count` are never trusted alone. **Drafts are never exposed
 * publicly.**
 *
 * Public (published + gated or `{error}` 404):
 *  - `GET /api/blog/:slug`
 *  - `GET /api/blog/` — list of published posts (slug, title, category,
 *    summary, published_at, updated_at, featured_image, author, word_count)
 *
 * Admin-only draft preview (no publication gate; `{error}` 401 unauthenticated,
 * `{error}` 404 missing; `Authorization: Bearer <ADMIN_API_TOKEN>`,
 * constant-time `timingSafeEqual`, reused `adminBearerAuthMiddleware`):
 *  - `GET /api/admin/blog/:slug`
 */

import { Hono } from 'hono';
import type { MiddlewareHandler } from 'hono';
import type { TimingVariables } from 'hono/timing';
import type { Client } from '@libsql/client';
import { getLibsqlClient } from './libsql-i18n';
import { isPublishedBlog, type BlogPost } from './blog-posts';

// ─────────────────────────────────────────────────────────────────────────────
// types
// ─────────────────────────────────────────────────────────────────────────────

/** Hono app shape used by `createEnterpriseHonoApp`. */
export type BlogPostsApp = Hono<{ Variables: TimingVariables }>;

/** Admin auth middleware (reused `adminBearerAuthMiddleware`). */
export type BlogPostsAdminAuth = MiddlewareHandler<{ Variables: TimingVariables }>;

/** Returns a LibSQL client. Production: `getLibsqlClient`. */
export type BlogPostsDatabaseProvider = () => Client;

/** Public list item. */
export interface BlogListItem {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  featuredImage: string | null;
  author: string | null;
  publishedAt: string;
  updatedAt: string;
  wordCount: number;
}

/** Database row shape. */
interface BlogPostRow {
  id: string;
  slug: string;
  title: string;
  category: string;
  summary: string;
  body_json: string;
  featured_image: string | null;
  author: string | null;
  published_at: string;
  updated_at: string;
  status: string;
  word_count: number;
  meta_description: string | null;
  sources_json: string | null;
}

/** Parse a DB row into a `BlogPost`. */
function parseBlogPost(row: BlogPostRow): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    summary: row.summary,
    body: JSON.parse(row.body_json ?? '[]'),
    featuredImage: row.featured_image ?? undefined,
    author: row.author ?? undefined,
    publishedAt: row.published_at,
    updatedAt: row.updated_at,
    status: (row.status as 'draft' | 'published') ?? 'draft',
    wordCount: row.word_count ?? 0,
    metaDescription: row.meta_description ?? undefined,
    sources: JSON.parse(row.sources_json ?? '[]'),
  };
}

/** Map a published post to a public list item (body/sources stripped). */
function toListItem(post: BlogPost): BlogListItem {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    category: post.category,
    summary: post.summary,
    featuredImage: post.featuredImage ?? null,
    author: post.author ?? null,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    wordCount: post.wordCount,
  };
}

/** Register routes on an existing app. Mirrors `registerSeoPagesRoutes`. */
export function registerBlogPostsRoutes(
  app: BlogPostsApp,
  adminAuth: BlogPostsAdminAuth,
  getDb: BlogPostsDatabaseProvider = getLibsqlClient,
): void {
  // ── Public list ─────────────────────────────────────────────────────────
  app.get('/api/blog/', async (c) => {
    const db = getDb();
    const { rows } = await db.execute(
      `SELECT id, slug, title, category, summary, featured_image, author,
              published_at, updated_at, status, word_count
       FROM blog_posts
       WHERE status = 'published'
       ORDER BY published_at DESC`,
    );
    const posts = (rows as unknown as BlogPostRow[]).map(parseBlogPost).filter(isPublishedBlog);
    return c.json({ posts: posts.map(toListItem) });
  });

  // ── Public single ───────────────────────────────────────────────────────
  app.get('/api/blog/:slug', async (c) => {
    const db = getDb();
    const { rows } = await db.execute(
      `SELECT id, slug, title, category, summary, body_json, featured_image, author,
              published_at, updated_at, status, word_count, meta_description, sources_json
       FROM blog_posts
       WHERE slug = ?`,
      [c.req.param('slug')],
    );
    const post = (rows as unknown as BlogPostRow[]).map(parseBlogPost)[0];
    if (!post || !isPublishedBlog(post)) {
      return c.json({ error: 'Not found' }, 404);
    }
    return c.json({ post });
  });

  // ── Admin draft preview ─────────────────────────────────────────────────
  app.get('/api/admin/blog/:slug', adminAuth, async (c) => {
    const db = getDb();
    const { rows } = await db.execute(
      `SELECT id, slug, title, category, summary, body_json, featured_image, author,
              published_at, updated_at, status, word_count, meta_description, sources_json
       FROM blog_posts
       WHERE slug = ?`,
      [c.req.param('slug')],
    );
    const post = (rows as unknown as BlogPostRow[]).map(parseBlogPost)[0];
    if (!post) {
      return c.json({ error: 'Not found' }, 404);
    }
    return c.json({ post });
  });
}
