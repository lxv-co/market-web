import { HttpClient } from '@angular/common/http';
import { Injectable, REQUEST, inject } from '@angular/core';
import { catchError, firstValueFrom, map, of } from 'rxjs';
import type {
  CompetitorAlternatives,
  CompetitorPage,
  ProgrammaticPage,
} from '../../server/seo-pages';

/** Public SEO JSON API base (`/api/seo/*`). */
const SEO_API_BASE = '/api/seo';

/**
 * `SeoPageStore`: fetch published SEO pages from the server `/api/seo/*` API.
 *
 * Returns `null` on missing / draft / unpublished / any error so callers can
 * render 404 + set `RESPONSE_INIT.status=404`. Only `status:'published'`
 * records are returned (server already recomputes the full publishing gate).
 *
 * `REQUEST` is injected optionally: in SSR it provides the incoming request
 * origin to resolve `/api/seo/*` to an absolute URL; on the browser, during
 * SSG, or at build time it is `null` and relative `/api/seo/*` is used.
 */
@Injectable({ providedIn: 'root' })
export class SeoPageStore {
  private readonly http = inject(HttpClient);
  private readonly request = inject(REQUEST, { optional: true });

  /** `/guides/:slug`. `null` when missing/draft/unpublished/error. */
  async guide(slug: string): Promise<ProgrammaticPage | null> {
    const key = typeof slug === 'string' ? slug.trim() : '';
    if (!key) return null;

    const page = await this.get<ProgrammaticPage>(this.apiUrl('guides', key));
    return page !== null && page.status === 'published' ? page : null;
  }

  /** `/vs/:competitor`. `null` when missing/draft/unpublished/error. */
  async vs(competitor: string): Promise<CompetitorPage | null> {
    const key = typeof competitor === 'string' ? competitor.trim() : '';
    if (!key) return null;

    const page = await this.get<CompetitorPage>(this.apiUrl('vs', key));
    return page !== null && page.status === 'published' ? page : null;
  }

  /** `/alternatives/:competitor`. `null` when missing/not publishable/error. */
  async alternatives(competitor: string): Promise<CompetitorAlternatives | null> {
    const key = typeof competitor === 'string' ? competitor.trim() : '';
    if (!key) return null;

    return this.get<CompetitorAlternatives>(this.apiUrl('alternatives', key));
  }

  // ── internals ──────────────────────────────────────────────────────────

  private async get<T>(url: string): Promise<T | null> {
    return firstValueFrom(
      this.http.get<T>(url).pipe(
        catchError(() => of(null)),
        map((value) => (value === undefined ? null : value)),
      ),
    );
  }

  private apiUrl(kind: string, segment: string): string {
    return `${this.apiBase()}/${kind}/${encodeURIComponent(segment)}`;
  }

  private apiBase(): string {
    const base = this.requestBase();
    return base + SEO_API_BASE;
  }

  /** SSR: resolve `/api/seo` against the incoming request origin; else `''`. */
  private requestBase(): string {
    if (this.request === null || this.request === undefined) return '';
    try {
      return new URL(this.request.url).origin;
    } catch {
      return '';
    }
  }
}
