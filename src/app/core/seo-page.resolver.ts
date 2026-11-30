import { RESPONSE_INIT, REQUEST, inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';
import type {
  CompetitorAlternatives,
  CompetitorPage,
  ProgrammaticPage,
} from '../../server/seo-pages';
import { SeoPageStore } from './seo-page.store';

/** `REQUEST` token is optional: `null` in browser/SSG/build contexts. */
function injectOptionalRequest(): Request | null {
  return inject(REQUEST, { optional: true }) ?? null;
}

/** Real HTTP 404 for missing/draft/unpublished + render 404 (caller renders null). */
function notFound(responseInit: ResponseInit | null): null {
  if (responseInit) responseInit.status = 404;
  return null;
}

/** Published → HTTP 200. */
function ok(responseInit: ResponseInit | null): void {
  if (responseInit) responseInit.status = 200;
}

/**
 * `guideResolver`: `/guides/:slug`.
 * published → HTTP 200 + `ProgrammaticPage`; missing/draft/unpublished →
 * real HTTP 404 (`RESPONSE_INIT.status=404`) + render 404 (`null`).
 */
export const guideResolver: ResolveFn<ProgrammaticPage | null> = async (route) => {
  const store = inject(SeoPageStore);
  const responseInit = inject(RESPONSE_INIT, { optional: true }) ?? null;
  injectOptionalRequest();

  const slug = route.paramMap.get('slug')?.trim() ?? '';
  const page = slug.length > 0 ? await store.guide(slug) : null;

  if (page === null) return notFound(responseInit);
  ok(responseInit);
  return page;
};

/**
 * `vsResolver`: `/vs/:competitor`.
 * published → HTTP 200 + `CompetitorPage`; missing/draft/unpublished →
 * real HTTP 404 (`RESPONSE_INIT.status=404`) + render 404 (`null`).
 */
export const vsResolver: ResolveFn<CompetitorPage | null> = async (route) => {
  const store = inject(SeoPageStore);
  const responseInit = inject(RESPONSE_INIT, { optional: true }) ?? null;
  injectOptionalRequest();

  const competitor = route.paramMap.get('competitor')?.trim() ?? '';
  const page = competitor.length > 0 ? await store.vs(competitor) : null;

  if (page === null) return notFound(responseInit);
  ok(responseInit);
  return page;
};

/**
 * `alternativesResolver`: `/alternatives/:competitor`.
 * published → HTTP 200 + `CompetitorAlternatives`; missing/not publishable →
 * real HTTP 404 (`RESPONSE_INIT.status=404`) + render 404 (`null`).
 */
export const alternativesResolver: ResolveFn<CompetitorAlternatives | null> = async (route) => {
  const store = inject(SeoPageStore);
  const responseInit = inject(RESPONSE_INIT, { optional: true }) ?? null;
  injectOptionalRequest();

  const competitor = route.paramMap.get('competitor')?.trim() ?? '';
  const alts = competitor.length > 0 ? await store.alternatives(competitor) : null;

  if (alts === null) return notFound(responseInit);
  ok(responseInit);
  return alts;
};
