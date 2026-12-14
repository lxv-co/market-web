import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeadBotService } from '../core/lead-bot.service';
import { MATERIALS_BRINE_LEDGER } from '../core/portal-pillars.data';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-materials-dossier',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <div class="space-y-16">
      <!-- Footprint & Cycle-Time Spec Ledger -->
      <section aria-labelledby="brine-ledger-heading" class="space-y-6">
        <div class="max-w-2xl space-y-2">
          <p class="text-xs font-medium text-[#3EB991]">Process & Land-Use Comparison</p>
          <h2 id="brine-ledger-heading" class="font-heading text-2xl sm:text-3xl font-bold text-[#F5FFFA]">
            Footprint & cycle-time ledger—with candid brine-chemistry caveats
          </h2>
          <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
            Surface solar ponds lock capital into two years of arid evaporation. Closed-loop Alberta extraction runs inside enclosed heated sheds, pairs directly with pad exhaust heat, and returns depleted brine back into deep formations.
          </p>
        </div>

        <div class="roman-glass rounded-xl divide-y divide-white/10">
          @for (row of brineLedger; track row.metric) {
            <div class="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
              <div class="lg:col-span-3 font-heading text-base font-semibold text-[#F5FFFA]">
                {{ row.metric }}
              </div>
              <div class="lg:col-span-4 space-y-1">
                <div class="text-[11px] font-mono uppercase tracking-wider text-[#8C94A8]">
                  Legacy Evaporation Ponds
                </div>
                <p class="text-xs sm:text-sm text-[#8C94A8] leading-relaxed">
                  {{ row.evaporationPonds }}
                </p>
              </div>
              <div class="lg:col-span-5 space-y-1">
                <div class="text-[11px] font-mono uppercase tracking-wider text-[#3EB991]">
                  LXV Closed-Loop Process
                </div>
                <p class="text-xs sm:text-sm text-[#F5FFFA] leading-relaxed">
                  {{ row.lxvBrineLoop }}
                </p>
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Third-Party Lab Assay Protocol (Restricted Under Mutual NDA) -->
      <section aria-labelledby="assay-protocol-heading" class="roman-glass-elevated rounded-xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div class="lg:col-span-7 space-y-4">
          <div class="text-xs font-mono text-[#dfb7ff]">
            Restricted Under Mutual NDA · Zero Public Wellsite Leaks
          </div>
          <h2 id="assay-protocol-heading" class="font-heading text-2xl font-bold text-[#F5FFFA]">
            Third-party laboratory assay & off-take verification
          </h2>
          <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
            Publishing lease coordinates, reagent stoichiometry, or sorbent cycle kinetics on a public brochure destroys intellectual property before scale-up. Qualified battery and defence off-takers receive sealed third-party ICP-MS splits directly under mutual NDA.
          </p>
        </div>

        <div class="lg:col-span-5 space-y-4">
          <ul class="divide-y divide-white/10 border-y border-white/10 text-xs text-[#CFD2DC]">
            <li class="py-3 flex items-center justify-between gap-3">
              <span>Independent ICP-MS Impurity Splits</span>
              <span class="font-mono text-[#3EB991]">Under NDA</span>
            </li>
            <li class="py-3 flex items-center justify-between gap-3">
              <span>Brine Formation Mass Balance</span>
              <span class="font-mono text-[#3EB991]">Under NDA</span>
            </li>
            <li class="py-3 flex items-center justify-between gap-3">
              <span>Thermal Pad Co-Location Sizing</span>
              <span class="font-mono text-[#20B2AA]">Site Specific</span>
            </li>
          </ul>

          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              (click)="requestAssay()"
              class="min-h-10 px-5 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Request Assay & Off-Take Briefing</span>
              <app-tabler-icon name="arrow-right" [size]="15" />
            </button>
            <a
              routerLink="/power"
              class="min-h-10 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F5FFFA] hover:border-[#20B2AA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Explore Power-Paired Pads</span>
              <app-tabler-icon name="bolt" [size]="14" />
            </a>
          </div>
        </div>
      </section>
    </div>
  `,
})
export class MaterialsDossier {
  private readonly leadBot = inject(LeadBotService);
  readonly brineLedger = MATERIALS_BRINE_LEDGER;

  requestAssay(): void {
    this.leadBot.selectTrack('Closed-Loop Brine Assay & Off-Take Protocol (Under NDA)');
    document.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
