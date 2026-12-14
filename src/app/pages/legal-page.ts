import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TablerIcon } from '../components/tabler-icon';
import { ConsentService } from '../core/consent.service';
import type { LegalDocSlug } from '../core/enterprise-i18n.model';
import { LocaleStore } from '../core/locale.store';

const VALID_SLUGS: LegalDocSlug[] = ['privacy', 'terms', 'cookies', 'dpa', 'accessibility'];

@Component({
  selector: 'app-legal-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <article class="py-16 px-6 max-w-4xl mx-auto space-y-10 relative z-10">
      <!-- Breadcrumb Navigation -->
      <nav aria-label="Breadcrumb" class="flex items-center gap-2 text-xs text-[#8C94A8]">
        <a routerLink="/" class="hover:text-[#3EB991] transition-colors">
          {{ localeStore.bundle().organization.brandName }}
        </a>
        <span aria-hidden="true">/</span>
        <span class="text-[#F5FFFA]">{{ docCopy().title }}</span>
      </nav>

      <!-- Document Header -->
      <header class="roman-glass rounded-xl p-8 space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-3 text-xs text-[#3EB991]">
          <span>{{ docCopy().subtitle }}</span>
          <span class="font-mono text-[#8C94A8] tabular-nums">{{ docCopy().effectiveDate }}</span>
        </div>
        <h1 class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight">
          {{ docCopy().title }}
        </h1>
        <p class="text-base text-[#CFD2DC] font-light leading-relaxed max-w-[65ch]">
          {{ docCopy().summary }}
        </p>

        @if (resolvedSlug() === 'cookies') {
          <div class="pt-2">
            <button
              type="button"
              (click)="consent.openPreferences()"
              class="px-4 py-2 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <app-tabler-icon name="shield-lock" [size]="16" />
              <span>{{ localeStore.bundle().cookieConsent.managePreferences }}</span>
            </button>
          </div>
        }
      </header>

      <!-- Sections -->
      <div class="space-y-6">
        @for (section of docCopy().sections; track section.heading) {
          <section class="roman-glass rounded-xl p-6 sm:p-8 space-y-3">
            <h2 class="font-heading text-xl font-semibold text-[#F5FFFA]">
              {{ section.heading }}
            </h2>
            <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed">
              {{ section.body }}
            </p>
          </section>
        }
      </div>

      <!-- Governance Officer & Diligence Contact -->
      <section class="roman-glass rounded-xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div class="space-y-1.5">
          <div class="text-xs font-medium text-[#20B2AA]">
            {{ localeStore.bundle().legalPage.governanceLabel }}
          </div>
          <div class="font-heading text-base font-semibold text-[#F5FFFA]">
            {{ localeStore.bundle().organization.legalName }}
          </div>
          <p class="text-xs text-[#8C94A8]">
            {{ localeStore.bundle().organization.streetAddress }}, {{ localeStore.bundle().organization.city }}
            · {{ localeStore.bundle().organization.email }}
          </p>
        </div>

        <a
          routerLink="/l/lead-studio"
          class="px-4 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
        >
          <span>{{ localeStore.bundle().nav.primaryCta }}</span>
          <app-tabler-icon name="arrow-right" [size]="14" />
        </a>
      </section>

      <!-- Legal Framework Cross-Navigation -->
      <nav aria-label="Legal documents" class="roman-glass rounded-xl p-6 space-y-3">
        <h2 class="font-heading text-sm font-semibold text-[#F5FFFA]">
          {{ localeStore.bundle().legalPage.frameworkHeading }}
        </h2>
        <div class="flex flex-wrap gap-3 text-xs">
          @for (item of allLegalDocs(); track item.slug) {
            <a
              [routerLink]="'/legal/' + item.slug"
              class="px-3 py-2 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3EB991]"
              [class.border-[#3EB991]]="resolvedSlug() === item.slug"
              [class.text-[#3EB991]]="resolvedSlug() === item.slug"
              [class.border-white/10]="resolvedSlug() !== item.slug"
              [class.text-[#CFD2DC]]="resolvedSlug() !== item.slug"
            >
              {{ item.title }}
            </a>
          }
        </div>
      </nav>
    </article>
  `,
})
export class LegalPage {
  readonly localeStore = inject(LocaleStore);
  readonly consent = inject(ConsentService);
  readonly slug = input<string>('privacy');

  readonly resolvedSlug = computed<LegalDocSlug>(() => {
    const candidate = this.slug() as LegalDocSlug;
    return VALID_SLUGS.includes(candidate) ? candidate : 'privacy';
  });

  readonly docCopy = computed(() => this.localeStore.bundle().legal[this.resolvedSlug()]);
  readonly allLegalDocs = computed(() => VALID_SLUGS.map((s) => this.localeStore.bundle().legal[s]));
}
