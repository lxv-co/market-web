import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeadBotService } from '../core/lead-bot.service';
import { ALBERTA_TAIL_RISK_ROWS } from '../core/portal-pillars.data';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-power-ledger',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <div class="space-y-16">
      <!-- Alberta Tail-Risk Interactive Load Analyzer + Bill 8 / AR 117/2026 BYOG Summary -->
      <section aria-labelledby="tail-risk-heading" class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-7 roman-glass-elevated rounded-xl p-6 sm:p-8 space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div class="space-y-1">
              <div class="text-xs font-mono text-[#3EB991]">Alberta AESO Pool Distribution</div>
              <h2 id="tail-risk-heading" class="font-heading text-xl sm:text-2xl font-bold text-[#F5FFFA]">
                Top 5% of winter hours drive 42% of your spot bill
              </h2>
            </div>

            <div class="flex items-center gap-1 p-1 rounded-lg bg-[#0D0E12] border border-white/10" role="group" aria-label="Target facility load MW">
              @for (mw of loadOptions; track mw) {
                <button
                  type="button"
                  (click)="selectedMw.set(mw)"
                  class="px-3 py-1.5 rounded text-xs font-mono transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                  [class.bg-[#3EB991]]="selectedMw() === mw"
                  [class.text-[#0D0E12]]="selectedMw() === mw"
                  [class.font-semibold]="selectedMw() === mw"
                  [class.text-[#CFD2DC]]="selectedMw() !== mw"
                >
                  {{ mw }} MW
                </button>
              }
            </div>
          </div>

          <!-- Visual Split Bar: 95% Calm Hours vs 5% Winter Spike Cost -->
          <div class="space-y-3">
            <div class="flex items-center justify-between text-xs text-[#CFD2DC]">
              <span>Annual Cost Concentration ({{ selectedMw() }} MW Unhedged Facility)</span>
              <span class="font-mono text-[#3EB991] tabular-nums">
                Est. \${{ peakRiskDollars() }} / yr concentrated in top 438 winter hours
              </span>
            </div>
            <div class="h-4 rounded-lg overflow-hidden bg-[#0D0E12] border border-white/10 flex">
              <div
                class="bg-[#20B2AA]/55 h-full"
                style="width: 58%"
                aria-label="58 percent cost across 95 percent normal hours"
              ></div>
              <div
                class="bg-[#dfb7ff] h-full"
                style="width: 42%"
                aria-label="42 percent cost across top 5 percent winter peak hours"
              ></div>
            </div>
            <div class="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-[#8C94A8]">
              <span>95% Normal Hours · 58% of Annual Cost</span>
              <span class="text-[#dfb7ff]">Top 5% (-40°C Peak Alerts) · 42% of Annual Cost</span>
            </div>
          </div>

          <div class="divide-y divide-white/10 border-y border-white/10">
            @for (row of tailRiskRows; track row.bucket) {
              <div class="py-3.5 grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs">
                <div class="sm:col-span-5 font-medium text-[#F5FFFA]">{{ row.bucket }}</div>
                <div class="sm:col-span-3 font-mono text-[#3EB991] tabular-nums">{{ row.shareOfCost }}</div>
                <div class="sm:col-span-4 text-[#8C94A8]">{{ row.operationalImpact }}</div>
              </div>
            }
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              (click)="requestAssessment()"
              class="min-h-10 px-5 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Request Site & Load Assessment</span>
              <app-tabler-icon name="arrow-right" [size]="15" />
            </button>
            <a
              routerLink="/compute"
              class="min-h-10 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F5FFFA] hover:border-[#20B2AA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Pair With Air-Gapped Compute</span>
              <app-tabler-icon name="server" [size]="14" />
            </a>
          </div>
        </div>

        <!-- Bill 8 / AR 117/2026 BYOG Summary (Zero-Joke Regulatory Spec) -->
        <aside class="lg:col-span-5 roman-glass rounded-xl p-6 sm:p-8 space-y-5">
          <div class="text-xs font-mono text-[#20B2AA]">Zero-Joke Grid Regulation Brief</div>
          <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
            Bill 8 & AR 117/2026 Bring-Your-Own-Generation (BYOG) Alignment
          </h3>
          <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
            Alberta’s 27.6 GW interconnection backlog represents roughly 23× available transmission headroom. Rather than idling on utility queue paperwork, industrial compute pads supply dedicated behind-the-meter generation upfront.
          </p>
          <dl class="divide-y divide-white/10 border-y border-white/10 text-xs">
            <div class="py-3 space-y-1">
              <dt class="font-medium text-[#F5FFFA]">1. Zero Grid Strain Prerequisite</dt>
              <dd class="text-[#8C94A8]">
                On-site closed-loop thermal + private generation prevents load spikes during -40°C EEA Level 2/3 alerts.
              </dd>
            </div>
            <div class="py-3 space-y-1">
              <dt class="font-medium text-[#F5FFFA]">2. Thermal Co-Location Efficiency</dt>
              <dd class="text-[#8C94A8]">
                Liquid-cooled compute exhaust feeds industrial process pre-heating instead of exhausting into cooling towers.
              </dd>
            </div>
            <div class="py-3 space-y-1">
              <dt class="font-medium text-[#F5FFFA]">3. Direct Interconnection Optionality</dt>
              <dd class="text-[#8C94A8]">
                Surplus dispatch capacity stays contractually dispatchable without interrupting bare-metal racks.
              </dd>
            </div>
          </dl>
        </aside>
      </section>
    </div>
  `,
})
export class PowerLedger {
  private readonly leadBot = inject(LeadBotService);
  readonly tailRiskRows = ALBERTA_TAIL_RISK_ROWS;
  readonly loadOptions = [5, 25, 50] as const;
  readonly selectedMw = signal<5 | 25 | 50>(25);

  // Illustrative annual energy pool slice (~$78/MWh annual blended baseline × 8760 hrs × 42% top-5% winter share)
  readonly peakRiskDollars = computed(() => {
    const annualBaseloadSpot = this.selectedMw() * 8760 * 78;
    return Math.round(annualBaseloadSpot * 0.42).toLocaleString('en-CA');
  });

  requestAssessment(): void {
    this.leadBot.selectTrack(
      `Behind-the-Meter Baseload Assessment (${this.selectedMw()} MW · Bill 8 BYOG)`,
    );
    document.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
