import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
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
    path: '**',
    redirectTo: '',
  },
];
