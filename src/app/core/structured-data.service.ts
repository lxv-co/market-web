import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject, Injectable, REQUEST, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';
import { LocaleStore } from './locale.store';
import { SeoMetaService } from './seo-meta.service';

@Injectable({
  providedIn: 'root',
})
export class StructuredDataService {
  private readonly doc = inject(DOCUMENT);
  private readonly req = inject(REQUEST, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly localeStore = inject(LocaleStore);
  private readonly seoMeta = inject(SeoMetaService);

  readonly lastSerializedGraph = signal<string>('');

  constructor() {
    if (this.router) {
      this.router.events
        .pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe(() => {
          this.renderJsonLdGraph();
        });
    }

    effect(() => {
      this.localeStore.bundle();
      this.seoMeta.activeRoutePath();
      this.renderJsonLdGraph();
    });
  }

  buildGraphPayload(overridePath?: string): Record<string, unknown> {
    const pathToUse = this.normalizePath(overridePath ?? this.seoMeta.activeRoutePath());
    const bundle = this.localeStore.bundle();
    const org = bundle.organization;
    const origin = this.seoMeta.resolveOrigin();
    const routeSeo = this.seoMeta.resolveRouteSeo(pathToUse);
    const pageUrl = `${origin}${routeSeo.canonicalPath}`;
    const isLandingRoute =
      routeSeo.canonicalPath === '/' || routeSeo.canonicalPath.startsWith('/l/');
    const isSitemapRoute = routeSeo.canonicalPath === '/sitemap';

    const breadcrumbs: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: org.brandName,
        item: `${origin}/`,
      },
    ];
    if (routeSeo.canonicalPath !== '/' && !routeSeo.isNotFound) {
      breadcrumbs.push({
        '@type': 'ListItem',
        position: 2,
        name: routeSeo.breadcrumbName,
        item: pageUrl,
      });
    }

    const contactPoint: Record<string, unknown> = {
      '@type': 'ContactPoint',
      contactType: 'enterprise sales',
      email: org.email,
      availableLanguage: ['English', 'German', 'Spanish', 'French'],
    };
    if (org.phone) {
      contactPoint['telephone'] = org.phone;
    }

    const orgEntity: Record<string, unknown> = {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: org.legalName,
      alternateName: org.brandMark,
      description: org.tagline,
      url: origin,
      logo: `${origin}/icon.svg`,
      email: org.email,
      knowsAbout: [
        'Deep Technology',
        'Critical Minerals',
        'Autonomous Infrastructure',
        'Defense Infrastructure',
        'Closed-Loop Geothermal Power',
        'Canadian Bare-Metal Compute Custody',
        'Closed-Loop Brine Extraction',
        'Cold-Weather Hybrid Cargo Airframes',
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: org.streetAddress,
        addressLocality: org.city,
        postalCode: org.postalCode,
        addressCountry: org.country,
      },
      contactPoint: [contactPoint],
    };
    if (org.phone) {
      orgEntity['telephone'] = org.phone;
    }

    const localBusinessEntity: Record<string, unknown> = {
      '@type': 'LocalBusiness',
      '@id': `${origin}/#localbusiness`,
      name: org.brandName,
      image: `${origin}/src/assets/images/enterprise_vault_studio_1795357996046.jpg`,
      url: origin,
      email: org.email,
      priceRange: '$$$',
      openingHours: org.openingHours,
      address: {
        '@type': 'PostalAddress',
        streetAddress: org.streetAddress,
        addressLocality: org.city,
        postalCode: org.postalCode,
        addressCountry: org.country,
      },
    };
    if (org.phone) {
      localBusinessEntity['telephone'] = org.phone;
    }

    if (routeSeo.isNotFound) {
      return {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': `${origin}/404#webpage`,
            url: pageUrl,
            name: routeSeo.title,
            description: routeSeo.description,
            inLanguage: bundle.locale.bcp47,
          },
        ],
      };
    }

    const webPageEntity: Record<string, unknown> = {
      '@type': isSitemapRoute ? 'CollectionPage' : 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: routeSeo.title,
      description: routeSeo.description,
      inLanguage: bundle.locale.bcp47,
      isPartOf: { '@id': `${origin}/#website` },
      speakable: {
        '@type': 'SpeakableSpecification',
        cssSelector: isLandingRoute ? ['h1', 'h2', '#faq dl'] : ['h1', 'h2'],
      },
    };

    const graphNodes: Record<string, unknown>[] = [
      orgEntity,
      localBusinessEntity,
      {
        '@type': 'ProfessionalService',
        '@id': `${origin}/#service`,
        name: `${org.brandName} — ${bundle.seo.professionalServiceType}`,
        serviceType: bundle.seo.professionalServiceType,
        provider: { '@id': `${origin}/#organization` },
        areaServed: bundle.seo.areaServed,
        description: bundle.seo.metaDescription,
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: bundle.valueProps.heading,
          itemListElement: bundle.contact.serviceScopes.map((scope, idx) => ({
            '@type': 'Offer',
            position: idx + 1,
            itemOffered: {
              '@type': 'Service',
              name: scope,
            },
          })),
        },
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: origin,
        name: bundle.seo.ogSiteName,
        inLanguage: bundle.locale.bcp47,
        publisher: { '@id': `${origin}/#organization` },
        potentialAction: {
          '@type': 'SearchAction',
          target: {
            '@type': 'EntryPoint',
            urlTemplate: `${origin}/sitemap?q={search_term_string}`,
          },
          'query-input': 'required name=search_term_string',
        },
      },
      webPageEntity,
      {
        '@type': 'BreadcrumbList',
        '@id': `${pageUrl}#breadcrumbs`,
        itemListElement: breadcrumbs,
      },
    ];

    if (isLandingRoute) {
      graphNodes.push({
        '@type': 'FAQPage',
        '@id': `${pageUrl}#faq`,
        mainEntity: bundle.faq.items.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.answer,
          },
        })),
      });
    }

    if (
      routeSeo.canonicalPath === '/l/architecture' ||
      routeSeo.canonicalPath === '/compute' ||
      routeSeo.canonicalPath === '/power' ||
      routeSeo.canonicalPath === '/defense' ||
      routeSeo.canonicalPath === '/materials'
    ) {
      graphNodes.push({
        '@type': 'TechArticle',
        '@id': `${pageUrl}#techarticle`,
        headline: routeSeo.title,
        description: routeSeo.description,
        datePublished: '2026-11-27',
        dateModified: '2026-12-13',
        image: `${origin}/src/assets/images/bento_local_inference_1795349680667.jpg`,
        mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
        author: { '@id': `${origin}/#organization` },
        publisher: { '@id': `${origin}/#organization` },
        about: [
          'Canadian Bare-Metal Custody',
          'Closed-Loop Geothermal Baseload',
          'Cold-Weather Hybrid Airframe',
          'Closed-Loop Brine Extraction',
        ],
      });
    }

    return {
      '@context': 'https://schema.org',
      '@graph': graphNodes,
    };
  }

  renderJsonLdGraph(overridePath?: string): void {
    const head = this.doc?.head;
    if (!head || !this.doc?.createElement) return;

    const targetPath = this.normalizePath(overridePath ?? this.seoMeta.activeRoutePath());
    const payload = this.buildGraphPayload(targetPath);
    // Safe JSON serialization preventing inline script-tag termination sequences
    const safeJson = JSON.stringify(payload)
      .replace(/</g, '\\u003c')
      .replace(/>/g, '\\u003e')
      .replace(/&/g, '\\u0026');

    let script = head.querySelector('#schema-org-graph') as HTMLScriptElement | null;
    if (!script) {
      script = this.doc.createElement('script');
      script.id = 'schema-org-graph';
      script.type = 'application/ld+json';
      head.appendChild(script);
    }
    script.textContent = safeJson;
    this.lastSerializedGraph.set(safeJson);
  }

  private normalizePath(raw: string): string {
    const clean = raw.split('?')[0]?.split('#')[0]?.replace(/\/+$/, '') || '/';
    return clean || '/';
  }
}
