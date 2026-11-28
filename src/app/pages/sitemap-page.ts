import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablerIcon } from '../components/tabler-icon';
import { LocaleStore } from '../core/locale.store';

@Component({
  selector: 'app-sitemap-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <section aria-labelledby="sitemap-heading" class="py-16 px-6 max-w-5xl mx-auto space-y-10 relative z-10">
      <nav aria-label="Breadcrumb" class="flex items-center gap-2 text-xs text-[#8C94A8]">
        <a routerLink="/" class="hover:text-[#3EB991] transition-colors">
          {{ localeStore.bundle().organization.brandName }}
        </a>
        <span aria-hidden="true">/</span>
        <span class="text-[#F5FFFA]">Corporate Site Directory</span>
      </nav>

      <header class="flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div class="space-y-3">
          <p class="text-xs font-medium tracking-wider text-[#20B2AA]">
            Site Directory &amp; Public Governance Index
          </p>
          <h1 id="sitemap-heading" class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA]">
            Corporate Site Directory
          </h1>
          <p class="text-sm sm:text-base text-[#8C94A8] max-w-[65ch] font-light leading-relaxed">
            Public index of infrastructure partnership tracks, governance validation gates, Canadian privacy and CASL disclosures, and crawler sitemaps.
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

      <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div class="roman-glass rounded-xl p-6 space-y-4">
          <div class="flex items-center gap-2 text-sm font-semibold text-[#F5FFFA] font-heading">
            <app-tabler-icon name="sitemap" [size]="18" iconClass="text-[#3EB991]" />
            <span>Executive Views</span>
          </div>
          <ul class="space-y-3 text-sm text-[#CFD2DC]">
            <li>
              <a routerLink="/" class="hover:text-[#3EB991] block font-medium">Overview Home</a>
              <span class="text-xs text-[#8C94A8]">Integrated baseload power, sovereign compute, and mineral co-location</span>
            </li>
            <li>
              <a routerLink="/l/architecture" class="hover:text-[#3EB991] block font-medium">{{ localeStore.bundle().nav.architecture }}</a>
              <span class="text-xs text-[#8C94A8]">Modular single-pad nodes and commercial regional complexes</span>
            </li>
            <li>
              <a routerLink="/l/benchmarks" class="hover:text-[#3EB991] block font-medium">{{ localeStore.bundle().nav.clients }} &amp; Pilot Roadmap</a>
              <span class="text-xs text-[#8C94A8]">AER alignment, residency posture, and 180-day verification gates</span>
            </li>
            <li>
              <a routerLink="/l/lead-studio" class="hover:text-[#3EB991] block font-medium">{{ localeStore.bundle().nav.contact }} &amp; NDA Data Room</a>
              <span class="text-xs text-[#8C94A8]">Track-routed consultation intake and consultation status lookup</span>
            </li>
          </ul>
        </div>

        <div class="roman-glass rounded-xl p-6 space-y-4">
          <div class="flex items-center gap-2 text-sm font-semibold text-[#F5FFFA] font-heading">
            <app-tabler-icon name="scale" [size]="18" iconClass="text-[#20B2AA]" />
            <span>Legal &amp; Canadian Compliance</span>
          </div>
          <ul class="space-y-2.5 text-sm text-[#CFD2DC]">
            <li><a routerLink="/legal/privacy" class="hover:text-[#3EB991]">{{ localeStore.bundle().legal.privacy.title }}</a></li>
            <li><a routerLink="/legal/terms" class="hover:text-[#3EB991]">{{ localeStore.bundle().legal.terms.title }}</a></li>
            <li><a routerLink="/legal/dpa" class="hover:text-[#3EB991]">{{ localeStore.bundle().legal.dpa.title }}</a></li>
            <li><a routerLink="/legal/cookies" class="hover:text-[#3EB991]">{{ localeStore.bundle().legal.cookies.title }}</a></li>
            <li><a routerLink="/legal/accessibility" class="hover:text-[#3EB991]">{{ localeStore.bundle().legal.accessibility.title }}</a></li>
          </ul>
        </div>

        <div class="roman-glass rounded-xl p-6 space-y-4">
          <div class="flex items-center gap-2 text-sm font-semibold text-[#F5FFFA] font-heading">
            <app-tabler-icon name="file-text" [size]="18" iconClass="text-[#dfb7ff]" />
            <span>Machine-Readable Endpoints</span>
          </div>
          <ul class="space-y-2.5 text-sm text-[#CFD2DC] font-mono">
            <li><a href="/sitemap.xml" target="_blank" rel="noopener" class="hover:text-[#20B2AA]">/sitemap.xml</a></li>
            <li><a href="/sitemap.txt" target="_blank" rel="noopener" class="hover:text-[#20B2AA]">/sitemap.txt</a></li>
            <li><a href="/robots.txt" target="_blank" rel="noopener" class="hover:text-[#20B2AA]">/robots.txt</a></li>
            <li><a href="/manifest.webmanifest" target="_blank" rel="noopener" class="hover:text-[#20B2AA]">/manifest.webmanifest</a></li>
          </ul>
        </div>
      </div>
    </section>
  `,
})
export class SitemapPage {
  readonly localeStore = inject(LocaleStore);
}
