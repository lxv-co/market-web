import { PrerenderFallback, RenderMode, ServerRoute } from '@angular/ssr';

const LEGAL_PRERENDER_SLUGS = ['privacy', 'terms', 'cookies', 'dpa', 'accessibility'] as const;

export const serverRoutes: ServerRoute[] = [
  {
    path: 'sitemap',
    renderMode: RenderMode.Prerender,
  },
  {
    path: 'legal/:slug',
    renderMode: RenderMode.Prerender,
    fallback: PrerenderFallback.Server,
    async getPrerenderParams() {
      return LEGAL_PRERENDER_SLUGS.map((slug) => ({ slug }));
    },
  },
  {
    path: '',
    renderMode: RenderMode.Server,
  },
  {
    path: 'platform',
    renderMode: RenderMode.Server,
  },
  {
    path: 'pricing',
    renderMode: RenderMode.Server,
  },
  {
    path: 'compute',
    renderMode: RenderMode.Server,
  },
  {
    path: 'power',
    renderMode: RenderMode.Server,
  },
  {
    path: 'defense',
    renderMode: RenderMode.Server,
  },
  {
    path: 'materials',
    renderMode: RenderMode.Server,
  },
  {
    path: 'l/:slug',
    renderMode: RenderMode.Server,
  },
  {
    path: '**',
    renderMode: RenderMode.Server,
    status: 404,
    headers: {
      'X-Robots-Tag': 'noindex, nofollow',
    },
  },
];
