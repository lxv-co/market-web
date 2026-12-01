import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LeadBotService } from '../core/lead-bot.service';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-bento-grid',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon],
  template: `
    <section id="features" class="py-20 px-6 relative">
      <div class="max-w-7xl mx-auto space-y-12">
        <!-- Section Header -->
        <div class="max-w-2xl space-y-3">
          <p class="text-xs font-medium tracking-wider text-[#20B2AA]">
            Deployment Architectures
          </p>
          <h2 class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight text-balance">
            Solving Three Bottlenecks With One Integrated Footprint
          </h2>
          <p class="text-[#8C94A8] text-base font-light leading-relaxed">
            By pairing clean subsurface heat recovery with complementary industrial loads, our scalable site models address grid bottlenecks, fossil process-heating emissions, and legacy infrastructure renewal.
          </p>
        </div>

        <!-- Asymmetric Bento Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Marquee Card (2 columns) -->
          <article class="lg:col-span-2 roman-glass roman-glass-hover rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12">
            <div class="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div class="space-y-4">
                <div class="text-xs text-[#3EB991] font-medium">
                  01. Repurposed Alberta Corridors
                </div>
                <h3 class="font-heading text-2xl font-semibold text-[#F5FFFA]">
                  Cascaded Economics Without Greenfield Delay
                </h3>
                <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                  Conventional data centers and mineral plants vent or combust heat in isolation. Our co-located facility model pairs pre-screened industrial sites near existing grid and fiber corridors so compatible thermal stages support one another.
                </p>
              </div>
              <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-[#8C94A8]">
                <span>Pre-screened Alberta corridors · Mutual NDA technical room</span>
                <button
                  type="button"
                  (click)="routeToBriefing('Clean Baseload Power & Infrastructure Capital')"
                  class="text-[#3EB991] hover:underline inline-flex items-center gap-1 font-medium whitespace-nowrap cursor-pointer"
                >
                  <span>Request brief</span>
                  <app-tabler-icon name="arrow-up-right" [size]="15" />
                </button>
              </div>
            </div>

            <div class="md:col-span-5 relative min-h-[220px] bg-[#121317] flex items-center justify-center overflow-hidden group">
              <div class="absolute inset-0 bg-gradient-to-tr from-[#6A0DAD]/15 via-[#20B2AA]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
              @if (!bentoImageFailed()) {
                <img
                  src="/src/assets/images/bento_local_inference_1795349680667.jpg"
                  alt="Precision direct liquid cooling heat-exchange assembly"
                  width="960"
                  height="540"
                  loading="lazy"
                  referrerpolicy="no-referrer"
                  (error)="bentoImageFailed.set(true)"
                  class="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
              } @else {
                <div class="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-center bg-gradient-to-br from-[#121317] via-[#1a1b20] to-[#0d0e12] border border-white/10">
                  <app-tabler-icon name="cpu" [size]="32" iconClass="text-[#3EB991]" />
                  <span class="text-xs text-[#8C94A8]">Thermal Integration Architecture</span>
                </div>
              }
            </div>
          </article>

          <!-- Card 2 (1 column): Modular Sovereign Nodes -->
          <article class="roman-glass roman-glass-hover rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div class="text-xs text-[#20B2AA] font-medium">
                02. Modular Edge &amp; Sovereign Nodes
              </div>
              <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
                Compact Canadian Compute &amp; Specialty Manufacturing
              </h3>
              <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                Single-pad modular installations designed for low-latency regional AI inference, strict Canadian data residency, and specialized cold-climate hardware production under mutual NDA and applicable clearances.
              </p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-[#8C94A8]">
              <span>Canadian data residency track</span>
              <button
                type="button"
                (click)="routeToBriefing('Sovereign AI Compute & Data Residency')"
                class="text-[#20B2AA] hover:underline font-medium whitespace-nowrap cursor-pointer"
              >
                Explore track
              </button>
            </div>
          </article>

          <!-- Card 3 (1 column): Commercial Mineral & Compute Hubs -->
          <article class="roman-glass roman-glass-hover rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div class="space-y-4">
              <div class="text-xs text-[#dfb7ff] font-medium">
                03. Commercial Industrial &amp; Mineral Hubs
              </div>
              <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
                Multi-Site Compute, Lithium &amp; Botanical Co-Location
              </h3>
              <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                Multi-well regional complexes combining high-density AI training capacity, thermally integrated direct lithium extraction, and controlled-environment agriculture on a shared thermal loop.
              </p>
            </div>
            <div class="pt-4 border-t border-white/10 flex items-center justify-between gap-3 text-xs text-[#8C94A8]">
              <span>Separate commercial offtake agreements</span>
              <button
                type="button"
                (click)="routeToBriefing('Critical Minerals & Thermal Co-Location')"
                class="text-[#dfb7ff] hover:underline font-medium whitespace-nowrap cursor-pointer"
              >
                Explore offtake
              </button>
            </div>
          </article>

          <!-- Proof / Validation Discipline Card (2 columns) -->
          <article
            id="proof"
            class="lg:col-span-2 roman-glass rounded-xl p-6 sm:p-8 flex flex-col justify-between gap-6"
          >
            <div class="space-y-3">
              <div class="text-xs text-[#3EB991] font-medium">
                04. Phased Diligence &amp; IP Protection
              </div>
              <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
                Disciplined Engineering Validation Before Expansion
              </h3>
              <p class="text-sm text-[#CFD2DC] font-light leading-relaxed max-w-[65ch]">
                Provincial context is grounded in published Alberta Energy Regulator (AER), Orphan Well Association (OWA), and Alberta Geological Survey (AGS) reports. Site-level identifiers, thermal parameters, and control logic remain protected behind mutual NDA.
              </p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-4 border-t border-white/10">
              <div>
                <div class="font-heading text-xl font-bold text-[#F5FFFA] tabular-nums">180 Days</div>
                <div class="text-xs text-[#8C94A8] mt-1">
                  Planned multi-site cold-climate pilot validation gate
                </div>
              </div>
              <div>
                <div class="font-heading text-xl font-bold text-[#3EB991] tabular-nums">Closed-Loop</div>
                <div class="text-xs text-[#8C94A8] mt-1">
                  Zero brine withdrawal for primary power generation
                </div>
              </div>
              <div>
                <div class="font-heading text-xl font-bold text-[#20B2AA] tabular-nums">Mutual NDA</div>
                <div class="text-xs text-[#8C94A8] mt-1">
                  Technical data room gated for qualified counterparties
                </div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  `,
})
export class BentoGrid {
  private readonly leadBot = inject(LeadBotService);
  private readonly doc = inject(DOCUMENT);
  readonly bentoImageFailed = signal(false);

  routeToBriefing(scope: string): void {
    this.leadBot.selectTrack(scope);
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth' });
  }
}
