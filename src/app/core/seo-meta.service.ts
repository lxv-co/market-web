import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject, Injectable, REQUEST, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SUPPORTED_LOCALES } from './default-i18n.data';
import type { EnterpriseLocaleBundle, LegalDocSlug } from './enterprise-i18n.model';
import { LocaleStore } from './locale.store';
import { type CommercialPillarSlug, PILLAR_METADATA } from './portal-pillars.data';

export interface RouteSeoOverride {
  title: string;
  description: string;
  canonicalPath: string;
  breadcrumbName: string;
  isNotFound?: boolean;
  isLegal?: boolean;
}

const PILLAR_SLUGS = new Set<string>([
  'platform',
  'pricing',
  'compute',
  'power',
  'defense',
  'materials',
]);

const VALID_LANDING_ROUTES = new Set([
  '/',
  '/platform',
  '/pricing',
  '/compute',
  '/power',
  '/defense',
  '/materials',
  '/l/architecture',
  '/l/benchmarks',
  '/l/lead-studio',
]);
const VALID_LEGAL_SLUGS = new Set<string>(['privacy', 'terms', 'cookies', 'dpa', 'accessibility']);

export function normalizeSeoUrlPath(raw: string): string {
  const clean = raw.split('?')[0]?.split('#')[0]?.replace(/\/+$/, '') || '/';
  return clean || '/';
}

export function resolveRouteSeoFromBundle(
  bundle: EnterpriseLocaleBundle,
  path: string,
): RouteSeoOverride {
  const clean = normalizeSeoUrlPath(path);

  if (clean === '/') {
    return {
      title: bundle.seo.metaTitle,
      description: bundle.seo.metaDescription,
      canonicalPath: '/',
      breadcrumbName: bundle.organization.brandName,
    };
  }

  const candidateSlug = clean.slice(1);
  if (PILLAR_SLUGS.has(candidateSlug)) {
    const pillar = PILLAR_METADATA[candidateSlug as CommercialPillarSlug];
    return {
      title: pillar.seoTitle,
      description: pillar.seoDescription,
      canonicalPath: pillar.route,
      breadcrumbName: pillar.breadcrumb,
    };
  }

  if (clean === '/l/architecture') {
    const hdr = bundle.viewHeaders.modes.architecture;
    return {
      title: `${hdr.breadcrumb} | ${bundle.organization.brandName}`,
      description: hdr.summary,
      canonicalPath: '/l/architecture',
      breadcrumbName: hdr.breadcrumb,
    };
  }
  if (clean === '/l/benchmarks') {
    const hdr = bundle.viewHeaders.modes.benchmarks;
    return {
      title: `${hdr.breadcrumb} & Pilot Validation | ${bundle.organization.brandName}`,
      description: hdr.summary,
      canonicalPath: '/l/benchmarks',
      breadcrumbName: hdr.breadcrumb,
    };
  }
  if (clean === '/l/lead-studio') {
    const hdr = bundle.viewHeaders.modes['lead-studio'];
    return {
      title: `${hdr.breadcrumb} | ${bundle.organization.brandName}`,
      description: hdr.summary,
      canonicalPath: '/l/lead-studio',
      breadcrumbName: hdr.breadcrumb,
    };
  }
  if (clean === '/sitemap') {
    return {
      title: bundle.sitemapPage.seoTitle,
      description: bundle.sitemapPage.seoDescription,
      canonicalPath: '/sitemap',
      breadcrumbName: bundle.nav.sitemap,
    };
  }
  if (clean.startsWith('/legal/')) {
    const slug = clean.replace('/legal/', '');
    if (VALID_LEGAL_SLUGS.has(slug)) {
      const legalDoc = bundle.legal[slug as LegalDocSlug];
      return {
        title: `${legalDoc.title} | ${bundle.organization.brandName}`,
        description: legalDoc.summary,
        canonicalPath: `/legal/${slug}`,
        breadcrumbName: legalDoc.title,
        isLegal: true,
      };
    }
  }

  if (!VALID_LANDING_ROUTES.has(clean)) {
    return {
      title: bundle.notFoundPage.seoTitle,
      description: bundle.notFoundPage.seoDescription,
      canonicalPath: clean,
      breadcrumbName: '404',
      isNotFound: true,
    };
  }

  return {
    title: bundle.seo.metaTitle,
    description: bundle.seo.metaDescription,
    canonicalPath: clean,
    breadcrumbName: bundle.organization.brandName,
  };
}

function isAllowedOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'lxv.app' ||
      host === 'www.lxv.app' ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host.endsWith('.run.app')
    );
  } catch {
    return false;
  }
}

@Injectable({
  providedIn: 'root',
})
export class SeoMetaService {
  private readonly titleSvc = inject(Title);
  private readonly metaSvc = inject(Meta);
  private readonly doc = inject(DOCUMENT);
  private readonly req = inject(REQUEST, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly localeStore = inject(LocaleStore);

  readonly activeRoutePath = signal<string>('/');

  constructor() {
    if (this.router) {
      this.activeRoutePath.set(this.normalizeUrlPath(this.router.url));
      this.router.events
        .pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((evt) => {
          this.activeRoutePath.set(this.normalizeUrlPath(evt.urlAfterRedirects || evt.url));
          this.syncMetadata();
        });
    } else if (this.req) {
      try {
        this.activeRoutePath.set(this.normalizeUrlPath(new URL(this.req.url).pathname));
      } catch {
        this.activeRoutePath.set('/');
      }
    }

    effect(() => {
      this.localeStore.bundle();
      this.syncMetadata();
    });
  }

  updateForPath(path: string): void {
    this.activeRoutePath.set(this.normalizeUrlPath(path));
    this.syncMetadata();
  }

  resolveRouteSeo(path: string): RouteSeoOverride {
    return resolveRouteSeoFromBundle(this.localeStore.bundle(), path);
  }

  resolveOrigin(): string {
    if (this.req) {
      try {
        const u = new URL(this.req.url);
        const candidate = `${u.protocol}//${u.host}`;
        if (isAllowedOrigin(candidate)) {
          return candidate;
        }
      } catch {
        // Fallback below
      }
    }
    const loc = this.doc?.defaultView?.location ?? this.doc?.location;
    if (loc?.origin && loc.origin !== 'null' && isAllowedOrigin(loc.origin)) {
      return loc.origin;
    }
    return 'https://lxv.app';
  }

  syncMetadata(): void {
    const bundle = this.localeStore.bundle();
    const seo = this.resolveRouteSeo(this.activeRoutePath());
    const origin = this.resolveOrigin();
    const activeCode = bundle.locale.code;
    const baseCanonical = `${origin}${seo.canonicalPath}`;
    const canonicalUrl =
      activeCode === 'en' ? baseCanonical : `${baseCanonical}?lang=${activeCode}`;
    const ogImageUrl = `${origin}/src/assets/images/hero_sovereign_architecture_1795349681508.jpg`;

    this.titleSvc.setTitle(seo.title);
    this.metaSvc.updateTag({ name: 'description', content: seo.description });

    if (seo.isNotFound) {
      this.metaSvc.updateTag({ name: 'robots', content: 'noindex, nofollow' });
      this.removeHeadLinks('canonical');
      this.removeHeadLinks('alternate');
      return;
    }

    this.metaSvc.updateTag({
      name: 'robots',
      content: 'index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1',
    });

    // OpenGraph (LinkedIn & Facebook)
    this.metaSvc.updateTag({ property: 'og:type', content: 'website' });
    this.metaSvc.updateTag({ property: 'og:site_name', content: bundle.seo.ogSiteName });
    this.metaSvc.updateTag({ property: 'og:title', content: seo.title });
    this.metaSvc.updateTag({ property: 'og:description', content: seo.description });
    this.metaSvc.updateTag({ property: 'og:url', content: canonicalUrl });
    this.metaSvc.updateTag({ property: 'og:locale', content: bundle.locale.ogLocale });
    this.metaSvc.updateTag({ property: 'og:image', content: ogImageUrl });
    this.metaSvc.updateTag({ property: 'og:image:type', content: 'image/jpeg' });
    this.metaSvc.updateTag({ property: 'og:image:width', content: '1376' });
    this.metaSvc.updateTag({ property: 'og:image:height', content: '768' });
    this.metaSvc.updateTag({ property: 'og:image:alt', content: bundle.seo.imageAlt });

    for (const stale of Array.from(this.doc?.head?.querySelectorAll('meta[property="og:locale:alternate"]') ?? [])) {
      stale.remove();
    }
    for (const altLoc of SUPPORTED_LOCALES) {
      if (altLoc.code !== activeCode) {
        this.metaSvc.addTag({ property: 'og:locale:alternate', content: altLoc.ogLocale }, false);
      }
    }

    // Twitter / X Cards
    this.metaSvc.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaSvc.updateTag({ name: 'twitter:title', content: seo.title });
    this.metaSvc.updateTag({ name: 'twitter:description', content: seo.description });
    this.metaSvc.updateTag({ name: 'twitter:image', content: ogImageUrl });
    this.metaSvc.updateTag({ name: 'twitter:image:alt', content: bundle.seo.imageAlt });

    this.upsertHeadLink('canonical', null, canonicalUrl);
    for (const loc of SUPPORTED_LOCALES) {
      const altUrl = loc.code === 'en' ? baseCanonical : `${baseCanonical}?lang=${loc.code}`;
      this.upsertHeadLink('alternate', loc.hreflang, altUrl);
    }
    this.upsertHeadLink('alternate', 'x-default', baseCanonical);
  }

  private normalizeUrlPath(raw: string): string {
    const clean = raw.split('?')[0]?.split('#')[0]?.replace(/\/+$/, '') || '/';
    return clean || '/';
  }

  private removeHeadLinks(rel: string): void {
    const head = this.doc?.head;
    if (!head) return;
    for (const node of Array.from(head.querySelectorAll(`link[rel="${rel}"]`))) {
      node.remove();
    }
  }

  private upsertHeadLink(rel: string, hreflang: string | null, href: string): void {
    const head = this.doc?.head;
    if (!head || !this.doc?.createElement) return;

    const selector = hreflang
      ? `link[rel="${rel}"][hreflang="${hreflang}"]`
      : `link[rel="${rel}"]:not([hreflang])`;
    let link = head.querySelector(selector) as HTMLLinkElement | null;
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', rel);
      if (hreflang) {
        link.setAttribute('hreflang', hreflang);
      }
      head.appendChild(link);
    }
    link.setAttribute('href', href);
  }
}
