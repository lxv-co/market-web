import { DOCUMENT } from '@angular/common';
import { DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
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
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly localeStore = inject(LocaleStore);
  private readonly seoMeta = inject(SeoMetaService);

  private currentPath = '/';
  readonly lastSerializedGraph = signal<string>('');

  constructor() {
    if (this.router) {
      this.currentPath = this.router.url.split('?')[0]?.split('#')[0] || '/';
      this.router.events
        .pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((evt) => {
          this.currentPath = (evt.urlAfterRedirects || evt.url).split('?')[0]?.split('#')[0] || '/';
          this.renderJsonLdGraph();
        });
    }

    effect(() => {
      this.localeStore.bundle();
      this.renderJsonLdGraph();
    });
  }

  buildGraphPayload(): Record<string, unknown> {
    const bundle = this.localeStore.bundle();
    const org = bundle.organization;
    const origin = this.seoMeta.resolveOrigin();
    const routeSeo = this.seoMeta.resolveRouteSeo(this.currentPath);
    const pageUrl = `${origin}${routeSeo.canonicalPath}`;

    const breadcrumbs: Record<string, unknown>[] = [
      {
        '@type': 'ListItem',
        position: 1,
        name: org.brandName,
        item: `${origin}/`,
      },
    ];
    if (routeSeo.canonicalPath !== '/') {
      breadcrumbs.push({
        '@type': 'ListItem',
        position: 2,
        name: routeSeo.breadcrumbName,
        item: pageUrl,
      });
    }

    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'Organization',
          '@id': `${origin}/#organization`,
          name: org.legalName,
          alternateName: 'Λ Ξ V',
          description: org.tagline,
          url: origin,
          logo: `${origin}/icon.svg`,
          email: org.email,
          telephone: org.phone,
          knowsAbout: [
            'Deep Technology',
            'Critical Minerals',
            'Autonomous Infrastructure',
            'Defense Infrastructure',
            'Closed-Loop Geothermal Power',
            'Sovereign AI Compute Infrastructure',
            'Direct Lithium Extraction Co-Location',
            'Alberta Industrial Site Renewal',
          ],
          sameAs: [origin],
          address: {
            '@type': 'PostalAddress',
            streetAddress: org.streetAddress,
            addressLocality: org.city,
            postalCode: org.postalCode,
            addressCountry: org.country,
          },
          contactPoint: [
            {
              '@type': 'ContactPoint',
              contactType: 'enterprise sales',
              email: org.email,
              telephone: org.phone,
              availableLanguage: ['English', 'German', 'Spanish', 'French'],
            },
          ],
        },
        {
          '@type': 'LocalBusiness',
          '@id': `${origin}/#localbusiness`,
          name: org.brandName,
          image: `${origin}/src/assets/images/enterprise_vault_studio_1795357996046.jpg`,
          url: origin,
          telephone: org.phone,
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
        },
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
        {
          '@type': 'WebPage',
          '@id': `${pageUrl}#webpage`,
          url: pageUrl,
          name: routeSeo.title,
          description: routeSeo.description,
          inLanguage: bundle.locale.bcp47,
          isPartOf: { '@id': `${origin}/#website` },
          speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['h1', 'h2', '#faq dl'],
          },
        },
        {
          '@type': 'BreadcrumbList',
          '@id': `${pageUrl}#breadcrumbs`,
          itemListElement: breadcrumbs,
        },
        {
          '@type': 'FAQPage',
          '@id': `${origin}/#faq`,
          mainEntity: bundle.faq.items.map((item) => ({
            '@type': 'Question',
            name: item.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: item.answer,
            },
          })),
        },
        ...(routeSeo.canonicalPath === '/l/architecture'
          ? [
              {
                '@type': 'TechArticle',
                '@id': `${pageUrl}#techarticle`,
                headline: routeSeo.title,
                description: routeSeo.description,
                author: { '@id': `${origin}/#organization` },
                publisher: { '@id': `${origin}/#organization` },
                about: ['Closed-Loop Geothermal', 'Sovereign AI Compute', 'Thermal Co-Location'],
              },
            ]
          : []),
      ],
    };
  }

  renderJsonLdGraph(): void {
    const head = this.doc?.head;
    if (!head || !this.doc?.createElement) return;

    const payload = this.buildGraphPayload();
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
}
