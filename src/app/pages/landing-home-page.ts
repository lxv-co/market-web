import { ChangeDetectionStrategy, Component, computed, effect, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BentoGrid } from '../components/bento-grid';
import { FaqSection } from '../components/faq-section';
import { HeroSection } from '../components/hero-section';
import { LeadCapture } from '../components/lead-capture';
import { TablerIcon } from '../components/tabler-icon';
import { TestimonialSliderSection } from '../components/testimonial-slider';
import { ValuePropositionSection } from '../components/value-proposition';
import { LandingRouteAndStateStore, normalizeLandingPath } from '../core/landing-route-state.store';

type LandingViewMode =
  | 'home'
  | 'architecture'
  | 'benchmarks'
  | 'lead-studio'
  | 'capabilities'
  | 'faq';

interface RouteViewHeader {
  eyebrow: string;
  breadcrumb: string;
  title: string;
  summary: string;
  pillars: string[];
}

const VIEW_HEADER_MAP: Record<Exclude<LandingViewMode, 'home'>, RouteViewHeader> = {
  architecture: {
    eyebrow: 'Deployment Architectures & Corridor Typology',
    breadcrumb: 'Deployments',
    title: 'Modular & Commercial Clean-Infrastructure Topologies',
    summary:
      'Explore how closed-loop subsurface heat recovery, Canadian-hosted AI compute, and thermally integrated mineral extraction co-locate on pre-disturbed Alberta industrial corridors.',
    pillars: [
      'Modular Single-Pad Sovereign Nodes',
      'Commercial Multi-Well Mineral Hubs',
      'Sealed Closed-Loop Power Generation',
    ],
  },
  benchmarks: {
    eyebrow: 'Governance, Regulatory Alignment & Validation Gates',
    breadcrumb: 'Governance',
    title: 'Phased Engineering Verification & Canadian Compliance Posture',
    summary:
      'Every project milestone advances through explicit regulatory, watershed, and 180-day cold-climate pilot verification gates prior to broader lease expansion.',
    pillars: [
      'AER & Provincial Watershed Alignment',
      'Canadian Data Residency Architecture',
      '180-Day Cold-Climate Validation Gate',
    ],
  },
  'lead-studio': {
    eyebrow: 'Confidential Executive Briefings & NDA Data Room',
    breadcrumb: 'Briefings',
    title: 'Direct Principal Diligence Across Four Commercial Tracks',
    summary:
      'Route your mandate to our Calgary leadership team for capital participation, sovereign compute capacity, critical-mineral offtake, or municipal site partnerships.',
    pillars: [
      'Mutual NDA Technical Data Room',
      'Calgary Executive Team Response (< 1 Business Day)',
      'PIPEDA / PIPA & CASL Compliant Intake',
    ],
  },
  capabilities: {
    eyebrow: 'Architecture Capabilities',
    breadcrumb: 'Capabilities',
    title: 'Four Commercial Tracks',
    summary:
      'Clean baseload power, sovereign AI compute, critical-mineral co-location, and municipal site renewal — each on a shared thermal loop with mutual NDA protection.',
    pillars: [
      'Clean Baseload Power & Infrastructure Capital',
      'Sovereign AI Compute & Data Residency',
      'Critical Minerals & Thermal Co-Location',
      'Municipal, Landowner & Regulatory Partnerships',
    ],
  },
  faq: {
    eyebrow: 'Frequently Asked Questions',
    breadcrumb: 'FAQ',
    title: 'Diligence & Briefing Questions',
    summary:
      'Common questions about pilot timelines, thermal integration, NDA terms, and how to route a briefing to our Calgary leadership team.',
    pillars: [],
  },
};

const VIEW_ROUTE_MAP: Record<LandingViewMode, string> = {
  home: '/',
  architecture: '/l/architecture',
  benchmarks: '/l/benchmarks',
  'lead-studio': '/l/lead-studio',
  capabilities: '/capabilities',
  faq: '/faq',
};

@Component({
  selector: 'app-landing-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterLink,
    TablerIcon,
    HeroSection,
    ValuePropositionSection,
    BentoGrid,
    TestimonialSliderSection,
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
                Overview
              </a>
              <span aria-hidden="true">/</span>
              <span class="text-[#F5FFFA]">{{ hdr.breadcrumb }}</span>
            </nav>

            <a
              routerLink="/"
              class="text-xs font-medium text-[#20B2AA] hover:text-[#3EB991] inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Return to Full Executive Overview</span>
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
            @if (hdr.summary) {
              <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed max-w-[70ch]">
                {{ hdr.summary }}
              </p>
            }
            @if (hdr.pillars.length) {
              <div class="pt-3 border-t border-white/10 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8C94A8]">
                @for (pillar of hdr.pillars; track pillar; let last = $last) {
                  <span class="text-[#E3E2E7]">{{ pillar }}</span>
                  @if (!last) {
                    <span aria-hidden="true" class="text-[#3EB991]">·</span>
                  }
                }
              </div>
            }
          </div>
        </div>
      </section>
    }

    @switch (viewMode()) {
      @case ('home') {
        <!-- Visual-first home: hero + bento + lead capture, minimal text -->
        <app-hero-section />

        @defer (hydrate on viewport) {
          <app-bento-grid />
        } @placeholder {
          <section class="py-20 px-6 min-h-[420px]" aria-hidden="true"></section>
        }

        @defer (hydrate on viewport) {
          <app-lead-capture />
        } @placeholder {
          <section class="py-20 px-6 min-h-[540px]" aria-hidden="true"></section>
        }
      }

      @case ('capabilities') {
        <app-hero-section />

        @defer (hydrate on viewport) {
          <app-value-proposition />
        } @placeholder {
          <section class="py-20 px-6 min-h-[560px]" aria-hidden="true"></section>
        }

        @defer (hydrate on viewport) {
          <app-lead-capture />
        } @placeholder {
          <section class="py-20 px-6 min-h-[540px]" aria-hidden="true"></section>
        }
      }

      @case ('faq') {
        <app-hero-section />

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

      @case ('architecture') {
        <app-hero-section />

        @defer (hydrate on viewport) {
          <app-bento-grid />
        } @placeholder {
          <section class="py-20 px-6 min-h-[420px]" aria-hidden="true"></section>
        }

        @defer (hydrate on viewport) {
          <app-value-proposition />
        } @placeholder {
          <section class="py-20 px-6 min-h-[560px]" aria-hidden="true"></section>
        }

        @defer (hydrate on viewport) {
          <app-lead-capture />
        } @placeholder {
          <section class="py-20 px-6 min-h-[540px]" aria-hidden="true"></section>
        }
      }

      @case ('benchmarks') {
        <app-hero-section />

        @defer (hydrate on viewport) {
          <app-testimonial-slider />
        } @placeholder {
          <section class="py-20 px-6 min-h-[380px]" aria-hidden="true"></section>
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

      @case ('lead-studio') {
        <app-hero-section />

        @defer (hydrate on viewport) {
          <app-lead-capture />
        } @placeholder {
          <section class="py-20 px-6 min-h-[540px]" aria-hidden="true"></section>
        }

        @defer (hydrate on viewport) {
          <app-testimonial-slider />
        } @placeholder {
          <section class="py-20 px-6 min-h-[380px]" aria-hidden="true"></section>
        }
      }
    }
  `,
})
export class LandingHomePage {
  private readonly routeStore = inject(LandingRouteAndStateStore);
  readonly slug = input<string>();

  readonly viewMode = computed<LandingViewMode>(() => {
    const s = this.slug();
    return (s && VIEW_ROUTE_MAP[s as LandingViewMode] ? s : 'home') as LandingViewMode;
  });

  readonly activeHeader = computed<RouteViewHeader | null>(() => {
    const mode = this.viewMode();
    return mode === 'home' ? null : VIEW_HEADER_MAP[mode];
  });

  constructor() {
    effect(() => {
      const mode = this.viewMode();
      this.routeStore.currentPath.set(normalizeLandingPath(VIEW_ROUTE_MAP[mode]));
    });
  }
}
