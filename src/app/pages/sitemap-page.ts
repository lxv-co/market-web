import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { TablerIcon } from '../components/tabler-icon';
import { LocaleStore } from '../core/locale.store';
import { PILLAR_METADATA, type CommercialPillarSlug } from '../core/portal-pillars.data';

interface SitemapEntry {
  route?: string;
  href?: string;
  label: string;
  description?: string;
}

@Component({
  selector: 'app-sitemap-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon, ReactiveFormsModule],
  template: `
    <section aria-labelledby="sitemap-heading" class="py-16 px-6 max-w-5xl mx-auto space-y-10 relative z-10">
      <nav aria-label="Breadcrumb" class="flex items-center gap-2 text-xs text-[#8C94A8]">
        <a routerLink="/" class="hover:text-[#3EB991] transition-colors">
          {{ localeStore.bundle().organization.brandName }}
        </a>
        <span aria-hidden="true">/</span>
        <span class="text-[#F5FFFA]">{{ localeStore.bundle().sitemapPage.title }}</span>
      </nav>

      <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div class="space-y-3">
          <p class="text-xs font-medium tracking-wider text-[#20B2AA]">
            {{ localeStore.bundle().sitemapPage.eyebrow }}
          </p>
          <h1 id="sitemap-heading" class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA]">
            {{ localeStore.bundle().sitemapPage.title }}
          </h1>
          <p class="text-sm sm:text-base text-[#8C94A8] max-w-[65ch] font-light leading-relaxed">
            {{ localeStore.bundle().sitemapPage.subtitle }}
          </p>
        </div>

        <a
          routerLink="/l/lead-studio"
          class="px-4 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>{{ localeStore.bundle().nav.primaryCta }}</span>
          <app-tabler-icon name="arrow-right" [size]="14" />
        </a>
      </header>

      <!-- Directory Search Bar (backs WebSite SearchAction /sitemap?q=...) -->
      <form (submit)="applySearch($event)" class="roman-glass rounded-xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <label for="sitemapSearch" class="sr-only">{{ localeStore.bundle().sitemapPage.searchLabel }}</label>
        <input
          id="sitemapSearch"
          type="search"
          [formControl]="searchControl"
          [placeholder]="localeStore.bundle().sitemapPage.searchPlaceholder"
          class="flex-1 bg-[#0D0E12]/85 border border-[#8C94A8]/30 rounded-lg px-3.5 py-2 text-sm text-[#F5FFFA] placeholder:text-[#8C94A8]/55 focus:outline-none focus:border-[#3EB991]"
        />
        @if (activeQuery()) {
          <button
            type="button"
            (click)="clearSearch()"
            class="px-3.5 py-2 rounded-lg border border-white/15 text-xs text-[#CFD2DC] hover:text-[#F5FFFA] transition-colors cursor-pointer shrink-0"
          >
            {{ localeStore.bundle().sitemapPage.clearSearchLabel }}
          </button>
        }
      </form>

      @if (totalMatched() === 0) {
        <div class="roman-glass rounded-xl p-8 text-center text-sm text-[#8C94A8]">
          {{ localeStore.bundle().sitemapPage.noResultsLabel }}
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="roman-glass rounded-xl p-6 space-y-4">
            <h2 class="flex items-center gap-2 text-sm font-semibold text-[#F5FFFA] font-heading">
              <app-tabler-icon name="sitemap" [size]="18" iconClass="text-[#3EB991]" />
              <span>{{ localeStore.bundle().sitemapPage.executiveViewsTitle }}</span>
            </h2>
            <ul class="space-y-3 text-sm text-[#CFD2DC]">
              @for (item of filteredExecutiveViews(); track item.route) {
                <li>
                  <a [routerLink]="item.route" class="hover:text-[#3EB991] block font-medium">{{ item.label }}</a>
                  @if (item.description) {
                    <span class="text-xs text-[#8C94A8]">{{ item.description }}</span>
                  }
                </li>
              }
            </ul>
          </div>

          <div class="roman-glass rounded-xl p-6 space-y-4">
            <h2 class="flex items-center gap-2 text-sm font-semibold text-[#F5FFFA] font-heading">
              <app-tabler-icon name="scale" [size]="18" iconClass="text-[#20B2AA]" />
              <span>{{ localeStore.bundle().sitemapPage.legalTitle }}</span>
            </h2>
            <ul class="space-y-2.5 text-sm text-[#CFD2DC]">
              @for (item of filteredLegalViews(); track item.route) {
                <li>
                  <a [routerLink]="item.route" class="hover:text-[#3EB991]">{{ item.label }}</a>
                </li>
              }
            </ul>
          </div>

          <div class="roman-glass rounded-xl p-6 space-y-4">
            <h2 class="flex items-center gap-2 text-sm font-semibold text-[#F5FFFA] font-heading">
              <app-tabler-icon name="file-text" [size]="18" iconClass="text-[#dfb7ff]" />
              <span>{{ localeStore.bundle().sitemapPage.machineEndpointsTitle }}</span>
            </h2>
            <ul class="space-y-2.5 text-sm text-[#CFD2DC] font-mono">
              @for (item of filteredEndpoints(); track item.href) {
                <li>
                  <a [href]="item.href" target="_blank" rel="noopener" class="hover:text-[#20B2AA]">{{ item.label }}</a>
                </li>
              }
            </ul>
          </div>
        </div>
      }
    </section>
  `,
})
export class SitemapPage {
  readonly localeStore = inject(LocaleStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly searchControl = new FormControl('', { nonNullable: true });

  private readonly routeQuery = toSignal(
    this.route.queryParamMap.pipe(map((params) => (params.get('q') ?? '').trim())),
    { initialValue: '' },
  );

  private readonly typedQuery = toSignal(this.searchControl.valueChanges, { initialValue: '' });

  readonly activeQuery = computed(() => (this.typedQuery() || this.routeQuery()).trim().toLowerCase());

  constructor() {
    const initialQ = this.route.snapshot.queryParamMap.get('q');
    if (initialQ) {
      this.searchControl.setValue(initialQ);
    }
  }

  readonly executiveViews = computed<SitemapEntry[]>(() => {
    const b = this.localeStore.bundle();
    const pillarOrder: CommercialPillarSlug[] = [
      'platform',
      'pricing',
      'compute',
      'power',
      'defense',
      'materials',
    ];
    return [
      { route: '/', label: b.sitemapPage.overviewTitle, description: b.sitemapPage.overviewDesc },
      ...pillarOrder.map((slug) => ({
        route: PILLAR_METADATA[slug].route,
        label: PILLAR_METADATA[slug].breadcrumb,
        description: PILLAR_METADATA[slug].seoDescription,
      })),
      { route: '/l/architecture', label: b.nav.architecture, description: b.sitemapPage.architectureDesc },
      { route: '/l/benchmarks', label: b.nav.clients, description: b.sitemapPage.benchmarksDesc },
      { route: '/l/lead-studio', label: b.nav.contact, description: b.sitemapPage.leadStudioDesc },
    ];
  });

  readonly legalViews = computed<SitemapEntry[]>(() => {
    const b = this.localeStore.bundle();
    return [
      { route: '/legal/privacy', label: b.legal.privacy.title, description: b.legal.privacy.summary },
      { route: '/legal/terms', label: b.legal.terms.title, description: b.legal.terms.summary },
      { route: '/legal/dpa', label: b.legal.dpa.title, description: b.legal.dpa.summary },
      { route: '/legal/cookies', label: b.legal.cookies.title, description: b.legal.cookies.summary },
      { route: '/legal/accessibility', label: b.legal.accessibility.title, description: b.legal.accessibility.summary },
    ];
  });

  readonly endpoints: SitemapEntry[] = [
    { href: '/sitemap.xml', label: '/sitemap.xml' },
    { href: '/sitemap.txt', label: '/sitemap.txt' },
    { href: '/robots.txt', label: '/robots.txt' },
    { href: '/manifest.webmanifest', label: '/manifest.webmanifest' },
  ];

  readonly filteredExecutiveViews = computed(() => this.filterEntries(this.executiveViews()));
  readonly filteredLegalViews = computed(() => this.filterEntries(this.legalViews()));
  readonly filteredEndpoints = computed(() => this.filterEntries(this.endpoints));

  readonly totalMatched = computed(
    () =>
      this.filteredExecutiveViews().length +
      this.filteredLegalViews().length +
      this.filteredEndpoints().length,
  );

  applySearch(event: Event): void {
    event.preventDefault();
    const q = this.searchControl.getRawValue().trim();
    void this.router.navigate(['/sitemap'], {
      queryParams: q ? { q } : {},
      replaceUrl: true,
    });
  }

  clearSearch(): void {
    this.searchControl.setValue('');
    void this.router.navigate(['/sitemap'], { replaceUrl: true });
  }

  private filterEntries(items: SitemapEntry[]): SitemapEntry[] {
    const q = this.activeQuery();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.description?.toLowerCase().includes(q) ?? false) ||
        (item.route?.toLowerCase().includes(q) ?? false) ||
        (item.href?.toLowerCase().includes(q) ?? false),
    );
  }
}
