import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject, Injectable, REQUEST } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Meta, Title } from '@angular/platform-browser';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { SUPPORTED_LOCALES } from './default-i18n.data';
import type { LegalDocSlug } from './enterprise-i18n.model';
import { LocaleStore } from './locale.store';

export interface RouteSeoOverride {
  title: string;
  description: string;
  canonicalPath: string;
  breadcrumbName: string;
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

  private currentRoutePath = '/';

  constructor() {
    if (this.router) {
      this.currentRoutePath = this.normalizeUrlPath(this.router.url);
      this.router.events
        .pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((evt) => {
          this.currentRoutePath = this.normalizeUrlPath(evt.urlAfterRedirects || evt.url);
          this.syncMetadata();
        });
    } else if (this.req) {
      try {
        this.currentRoutePath = this.normalizeUrlPath(new URL(this.req.url).pathname);
      } catch {
        this.currentRoutePath = '/';
      }
    }

    effect(() => {
      this.localeStore.bundle();
      this.syncMetadata();
    });
  }

  updateForPath(path: string): void {
    this.currentRoutePath = this.normalizeUrlPath(path);
    this.syncMetadata();
  }

  resolveRouteSeo(path: string): RouteSeoOverride {
    const bundle = this.localeStore.bundle();
    const clean = this.normalizeUrlPath(path);

    if (clean === '/l/architecture') {
      return {
        title: `${bundle.nav.architecture} | ${bundle.organization.brandName}`,
        description: bundle.valueProps.subheading,
        canonicalPath: '/l/architecture',
        breadcrumbName: bundle.nav.architecture,
      };
    }
    if (clean === '/l/benchmarks') {
      return {
        title: `${bundle.nav.clients} & Pilot Validation | ${bundle.organization.brandName}`,
        description: bundle.testimonials.subheading,
        canonicalPath: '/l/benchmarks',
        breadcrumbName: bundle.nav.clients,
      };
    }
    if (clean === '/l/lead-studio') {
      return {
        title: `${bundle.nav.contact} | ${bundle.organization.brandName}`,
        description: bundle.contact.subheading,
        canonicalPath: '/l/lead-studio',
        breadcrumbName: bundle.nav.contact,
      };
    }
    if (clean === '/sitemap') {
      return {
        title: `HTML Sitemap | ${bundle.organization.brandName}`,
        description:
          'Complete directory of LXV Inc. (Λ Ξ V | Defense | Energy | Compute) sections, Canadian legal & privacy notices, and machine-readable sitemaps.',
        canonicalPath: '/sitemap',
        breadcrumbName: 'Sitemap',
      };
    }
    if (clean.startsWith('/legal/')) {
      const slug = clean.replace('/legal/', '') as LegalDocSlug;
      const legalDoc = bundle.legal[slug];
      if (legalDoc) {
        return {
          title: `${legalDoc.title} | ${bundle.organization.brandName}`,
          description: legalDoc.summary,
          canonicalPath: `/legal/${slug}`,
          breadcrumbName: legalDoc.title,
        };
      }
    }

    return {
      title: bundle.seo.metaTitle,
      description: bundle.seo.metaDescription,
      canonicalPath: clean === '/' ? '/' : clean,
      breadcrumbName: bundle.organization.brandName,
    };
  }

  resolveOrigin(): string {
    if (this.req) {
      try {
        const u = new URL(this.req.url);
        return `${u.protocol}//${u.host}`;
      } catch {
        // Fallback below
      }
    }
    const loc = this.doc?.defaultView?.location ?? this.doc?.location;
    if (loc?.origin && loc.origin !== 'null') {
      return loc.origin;
    }
    return 'https://lxv.app';
  }

  syncMetadata(): void {
    const bundle = this.localeStore.bundle();
    const seo = this.resolveRouteSeo(this.currentRoutePath);
    const origin = this.resolveOrigin();
    const canonicalUrl = `${origin}${seo.canonicalPath}`;
    const ogImageUrl = `${origin}/src/assets/images/hero_sovereign_architecture_1795349681508.jpg`;

    this.titleSvc.setTitle(seo.title);
    this.metaSvc.updateTag({ name: 'description', content: seo.description });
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
    this.metaSvc.updateTag({ property: 'og:image:width', content: '1376' });
    this.metaSvc.updateTag({ property: 'og:image:height', content: '768' });
    this.metaSvc.updateTag({ property: 'og:image:alt', content: bundle.seo.imageAlt });

    // Twitter / X Cards
    this.metaSvc.updateTag({ name: 'twitter:card', content: 'summary_large_image' });
    this.metaSvc.updateTag({ name: 'twitter:title', content: seo.title });
    this.metaSvc.updateTag({ name: 'twitter:description', content: seo.description });
    this.metaSvc.updateTag({ name: 'twitter:image', content: ogImageUrl });
    this.metaSvc.updateTag({ name: 'twitter:image:alt', content: bundle.seo.imageAlt });

    this.upsertHeadLink('canonical', null, canonicalUrl);
    for (const loc of SUPPORTED_LOCALES) {
      const altUrl = `${canonicalUrl}${canonicalUrl.includes('?') ? '&' : '?'}lang=${loc.code}`;
      this.upsertHeadLink('alternate', loc.hreflang, altUrl);
    }
    this.upsertHeadLink('alternate', 'x-default', canonicalUrl);
  }

  private normalizeUrlPath(raw: string): string {
    const clean = raw.split('?')[0]?.split('#')[0]?.replace(/\/+$/, '') || '/';
    return clean || '/';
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
