import { type CanMatchFn, type Route, Routes, type UrlSegment } from '@angular/router';

const LANDING_SLUGS = new Set(['architecture', 'benchmarks', 'lead-studio']);
const LEGAL_SLUGS = new Set(['privacy', 'terms', 'cookies', 'dpa', 'accessibility']);

function allowSlugMatch(allowed: Set<string>): CanMatchFn {
  return (_route: Route, segments: UrlSegment[]) => {
    const candidate = segments[1]?.path;
    return segments.length === 2 && Boolean(candidate && allowed.has(candidate));
  };
}

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/landing-home-page').then((m) => m.LandingHomePage),
  },
  {
    path: 'platform',
    pathMatch: 'full',
    data: { pillar: 'platform' },
    loadComponent: () =>
      import('./pages/pillar-page').then((m) => m.PillarPage),
  },
  {
    path: 'pricing',
    pathMatch: 'full',
    data: { pillar: 'pricing' },
    loadComponent: () =>
      import('./pages/pillar-page').then((m) => m.PillarPage),
  },
  {
    path: 'compute',
    pathMatch: 'full',
    data: { pillar: 'compute' },
    loadComponent: () =>
      import('./pages/pillar-page').then((m) => m.PillarPage),
  },
  {
    path: 'power',
    pathMatch: 'full',
    data: { pillar: 'power' },
    loadComponent: () =>
      import('./pages/pillar-page').then((m) => m.PillarPage),
  },
  {
    path: 'defense',
    pathMatch: 'full',
    data: { pillar: 'defense' },
    loadComponent: () =>
      import('./pages/pillar-page').then((m) => m.PillarPage),
  },
  {
    path: 'materials',
    pathMatch: 'full',
    data: { pillar: 'materials' },
    loadComponent: () =>
      import('./pages/pillar-page').then((m) => m.PillarPage),
  },
  {
    path: 'l/:slug',
    canMatch: [allowSlugMatch(LANDING_SLUGS)],
    loadComponent: () =>
      import('./pages/landing-home-page').then((m) => m.LandingHomePage),
  },
  {
    path: 'legal/:slug',
    canMatch: [allowSlugMatch(LEGAL_SLUGS)],
    loadComponent: () =>
      import('./pages/legal-page').then((m) => m.LegalPage),
  },
  {
    path: 'sitemap',
    pathMatch: 'full',
    loadComponent: () =>
      import('./pages/sitemap-page').then((m) => m.SitemapPage),
  },
  {
    path: '**',
    data: { noindex: true },
    loadComponent: () =>
      import('./pages/not-found-page').then((m) => m.NotFoundPage),
  },
];
