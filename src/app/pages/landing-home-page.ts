import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BentoGrid } from '../components/bento-grid';
import { FaqSection } from '../components/faq-section';
import { HeroSection } from '../components/hero-section';
import { LeadCapture } from '../components/lead-capture';
import { RootHubProof } from '../components/root-hub-proof';
import { TablerIcon } from '../components/tabler-icon';
import { ValuePropositionSection } from '../components/value-proposition';
import type { ViewHeaderModeCopy } from '../core/enterprise-i18n.model';
import { LandingRouteAndStateStore, normalizeLandingPath } from '../core/landing-route-state.store';
import { LocaleStore } from '../core/locale.store';

type LandingViewMode = 'home' | 'architecture' | 'benchmarks' | 'lead-studio';

@Component({
  selector: 'app-landing-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    TablerIcon,
    HeroSection,
    RootHubProof,
    ValuePropositionSection,
    BentoGrid,
    FaqSection,
    LeadCapture,
  ],
  template: `
    @if (activeHeader(); as hdr) {
      <section class="pt-12 pb-6 px-6 border-b border-white/10 relative z-10">
        <div class="max-w-7xl mx-auto space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <nav aria-label="Breadcrumb" class="flex items-center gap-2 text-xs text-[#8C94A8]">
              <a routerLink="/" class="hover:text-[#3EB991] transition-colors">
                {{ localeStore.bundle().nav.overview }}
              </a>
              <span aria-hidden="true">/</span>
              <span class="text-[#F5FFFA]">{{ hdr.breadcrumb }}</span>
            </nav>

            <a
              routerLink="/"
              class="text-xs font-medium text-[#20B2AA] hover:text-[#3EB991] inline-flex items-center gap-1.5 transition-colors"
            >
              <span>{{ localeStore.bundle().viewHeaders.returnToOverview }}</span>
              <app-tabler-icon name="arrow-right" [size]="14" />
            </a>
          </div>

          <div class="roman-glass-elevated rounded-2xl p-6 sm:p-8 space-y-4">
            <p class="text-xs font-medium tracking-wider text-[#3EB991]">
              {{ hdr.eyebrow }}
            </p>
            <h1 class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight max-w-4xl">
              {{ hdr.title }}
            </h1>
            <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed max-w-[70ch]">
              {{ hdr.summary }}
            </p>
            <div class="pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8C94A8]">
              @for (pillar of hdr.pillars; track pillar; let last = $last) {
                <span class="text-[#E3E2E7]">{{ pillar }}</span>
                @if (!last) {
                  <span aria-hidden="true" class="text-[#3EB991]">·</span>
                }
              }
            </div>
          </div>
        </div>
      </section>
    }

    @switch (viewMode()) {
      @case ('architecture') {
        <app-bento-grid />
        @defer (hydrate on viewport) {
          <app-value-proposition />
        } @placeholder {
          <section class="py-20 px-6 min-h-[480px]" aria-hidden="true"></section>
        }
        @defer (hydrate on viewport) {
          <app-lead-capture />
        } @placeholder {
          <section class="py-20 px-6 min-h-[540px]" aria-hidden="true"></section>
        }
        @defer (hydrate on viewport) {
          <app-faq-section />
        } @placeholder {
          <section class="py-20 px-6 min-h-[420px]" aria-hidden="true"></section>
        }
      }

      @case ('benchmarks') {
        <app-root-hub-proof />
        @defer (hydrate on viewport) {
          <app-faq-section />
        } @placeholder {
          <section class="py-20 px-6 min-h-[420px]" aria-hidden="true"></section>
        }
        @defer (hydrate on viewport) {
          <app-lead-capture />
        } @placeholder {
          <section class="py-20 px-6 min-h-[540px]" aria-hidden="true"></section>
        }
      }

      @case ('lead-studio') {
        <app-lead-capture />
        @defer (hydrate on viewport) {
          <app-faq-section />
        } @placeholder {
          <section class="py-20 px-6 min-h-[420px]" aria-hidden="true"></section>
        }
        @defer (hydrate on viewport) {
          <app-root-hub-proof />
        } @placeholder {
          <section class="py-20 px-6 min-h-[380px]" aria-hidden="true"></section>
        }
      }

      @default {
        <app-hero-section />

        @defer (hydrate on viewport) {
          <app-root-hub-proof />
        } @placeholder {
          <section class="py-20 px-6 min-h-[520px]" aria-hidden="true"></section>
        }

        @defer (hydrate on viewport) {
          <app-faq-section />
        } @placeholder {
          <section class="py-20 px-6 min-h-[420px]" aria-hidden="true"></section>
        }

        @defer (hydrate on viewport) {
          <app-lead-capture />
        } @placeholder {
          <section class="py-20 px-6 min-h-[540px]" aria-hidden="true"></section>
        }
      }
    }
  `,
})
export class LandingHomePage {
  private readonly routeStore = inject(LandingRouteAndStateStore);
  readonly localeStore = inject(LocaleStore);
  readonly slug = input<string>();

  readonly viewMode = computed<LandingViewMode>(() => {
    const s = this.slug();
    if (s === 'architecture' || s === 'benchmarks' || s === 'lead-studio') {
      return s;
    }
    return 'home';
  });

  readonly activeHeader = computed<ViewHeaderModeCopy | null>(() => {
    const mode = this.viewMode();
    return mode === 'home' ? null : this.localeStore.bundle().viewHeaders.modes[mode];
  });

  constructor() {
    effect(() => {
      const mode = this.viewMode();
      const targetPath = mode === 'home' ? '/' : `/l/${mode}`;
      this.routeStore.currentPath.set(normalizeLandingPath(targetPath));
    });
  }
}
