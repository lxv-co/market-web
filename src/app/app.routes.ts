import { Routes } from '@angular/router';
import { guideResolver } from './core/seo-page.resolver';
import { vsResolver } from './core/seo-page.resolver';
import { alternativesResolver } from './core/seo-page.resolver';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./pages/landing-home-page').then((m) => m.LandingHomePage),
  },
  {
    path: 'blog',
    loadComponent: () =>
      import('./pages/blog-list-page').then((m) => m.BlogListPage),
  },
  {
    path: 'blog/:slug',
    loadComponent: () =>
      import('./pages/blog-post-page').then((m) => m.BlogPostPage),
  },
  {
    path: 'capabilities',
    loadComponent: () =>
      import('./pages/landing-home-page').then((m) => m.LandingHomePage),
  },
  {
    path: 'faq',
    loadComponent: () =>
      import('./pages/landing-home-page').then((m) => m.LandingHomePage),
  },
  {
    path: 'l/:slug',
    loadComponent: () =>
      import('./pages/landing-home-page').then((m) => m.LandingHomePage),
  },
  {
    path: 'legal/:slug',
    loadComponent: () =>
      import('./pages/legal-page').then((m) => m.LegalPage),
  },
  {
    path: 'sitemap',
    loadComponent: () =>
      import('./pages/sitemap-page').then((m) => m.SitemapPage),
  },
  {
    path: 'guides/:slug',
    loadComponent: () =>
      import('./pages/guides-page').then((m) => m.GuidesPage),
    resolve: {
      page: guideResolver,
    },
  },
  {
    path: 'vs/:competitor',
    loadComponent: () =>
      import('./pages/competitor-comparison-page').then((m) => m.CompetitorComparisonPage),
    resolve: {
      page: vsResolver,
    },
  },
  {
    path: 'alternatives/:competitor',
    loadComponent: () =>
      import('./pages/competitor-alternatives-page').then((m) => m.CompetitorAlternativesPage),
    resolve: {
      alternatives: alternativesResolver,
    },
  },
  {
    path: '**',
    redirectTo: '',
  },
];
