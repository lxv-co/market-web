import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LeadBotService } from '../core/lead-bot.service';
import {
  DEFENSE_COMPLIANCE_MATRIX,
  MISSION_BOUNDARY_TABLE,
} from '../core/portal-pillars.data';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-defense-dossier',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon],
  template: `
    <div class="space-y-16">
      <!-- 8-for-1 Fleet-Math & Flight-Hour Comparison Bar -->
      <section aria-labelledby="fleet-math-heading" class="roman-glass-elevated rounded-xl p-6 sm:p-8 space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div class="space-y-1">
            <div class="text-xs font-mono text-[#3EB991]">Public-Record Fleet Arithmetic · Zero Tacticool Fluff</div>
            <h2 id="fleet-math-heading" class="font-heading text-2xl font-bold text-[#F5FFFA]">
              Eight -40°C hybrid cargo airframes for one helicopter line item
            </h2>
          </div>

          <div class="flex items-center gap-1 p-1 rounded-lg bg-[#0D0E12] border border-white/10" role="group" aria-label="Rotorcraft budget benchmark multiple">
            @for (hulls of [1, 2, 4]; track hulls) {
              <button
                type="button"
                (click)="rotorcraftHulls.set(hulls)"
                class="px-3 py-1.5 rounded text-xs font-mono transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                [class.bg-[#3EB991]]="rotorcraftHulls() === hulls"
                [class.text-[#0D0E12]]="rotorcraftHulls() === hulls"
                [class.font-semibold]="rotorcraftHulls() === hulls"
                [class.text-[#CFD2DC]]="rotorcraftHulls() !== hulls"
              >
                {{ hulls }}× Heli Budget
              </button>
            }
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div class="space-y-4">
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="text-[#8C94A8]">Legacy Utility Helicopter Benchmark (\${{ budgetMillions() }}M CAD)</span>
                <span class="font-mono text-[#F5FFFA] tabular-nums">{{ rotorcraftHulls() }} airframe(s)</span>
              </div>
              <div class="h-3 rounded bg-[#0D0E12] border border-white/10 overflow-hidden">
                <div class="bg-[#8C94A8]/60 h-full" style="width: 12.5%"></div>
              </div>
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <span class="text-[#3EB991] font-medium">LXV -40°C Hybrid Cargo Fleet ($1.8M / unit)</span>
                <span class="font-mono text-[#3EB991] font-semibold tabular-nums">{{ hybridUnits() }} airframes</span>
              </div>
              <div class="h-3 rounded bg-[#0D0E12] border border-white/10 overflow-hidden">
                <div class="bg-[#3EB991] h-full" style="width: 100%"></div>
              </div>
            </div>
          </div>

          <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
            Built for -40°C northern cargo resupply, CGP and CPCSC ready, and priced at $1.8M CAD so routine northern resupply doesn’t ground a wing over one depot overhaul invoice.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3 pt-2 border-t border-white/10">
          <button
            type="button"
            (click)="reserveSlot()"
            class="min-h-10 px-5 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <span>Reserve Slot & Request NDA Spec</span>
            <app-tabler-icon name="arrow-right" [size]="15" />
          </button>
          <button
            type="button"
            (click)="downloadSummary()"
            class="min-h-10 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F5FFFA] hover:border-[#20B2AA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <app-tabler-icon name="download" [size]="15" />
            <span>{{ downloaded() ? 'Summary Downloaded (.txt)' : 'Download Clean 1-Page Command Summary' }}</span>
          </button>
        </div>
      </section>

      <!-- Honest Mission Boundary Table (Hybrid vs Helicopter) -->
      <section aria-labelledby="mission-boundary-heading" class="space-y-5">
        <div class="max-w-2xl space-y-2">
          <p class="text-xs font-medium text-[#20B2AA]">Zero-Cringe Engineering Candor</p>
          <h2 id="mission-boundary-heading" class="font-heading text-2xl font-bold text-[#F5FFFA]">
            Honest Mission Boundary Table (Hybrid vs. Helicopter)
          </h2>
          <p class="text-sm text-[#CFD2DC] font-light">
            We state where helicopters win outright so logistics officers never discover limits during an arctic whiteout.
          </p>
        </div>

        <div class="roman-glass rounded-xl overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="border-b border-white/10 text-[#8C94A8]">
                <th scope="col" class="py-4 px-5 font-medium">Mission Parameter</th>
                <th scope="col" class="py-4 px-5 font-medium text-[#3EB991]">LXV $1.8M Hybrid</th>
                <th scope="col" class="py-4 px-5 font-medium">Legacy Utility Helicopter</th>
                <th scope="col" class="py-4 px-5 font-medium">Right Tool</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-white/10">
              @for (row of boundaries; track row.missionParameter) {
                <tr>
                  <th scope="row" class="py-4 px-5 font-medium text-[#F5FFFA]">
                    {{ row.missionParameter }}
                  </th>
                  <td class="py-4 px-5 text-[#CFD2DC] tabular-nums">{{ row.lxvHybridAirframe }}</td>
                  <td class="py-4 px-5 text-[#8C94A8] tabular-nums">{{ row.legacyUtilityRotorcraft }}</td>
                  <td class="py-4 px-5 font-mono text-xs text-[#20B2AA]">{{ row.candidWinner }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      <!-- CGP / CPCSC / Buy Canadian Compliance Matrix (Volume 0/10) -->
      <section aria-labelledby="cgp-heading" class="space-y-5">
        <h2 id="cgp-heading" class="font-heading text-2xl font-bold text-[#F5FFFA]">
          CGP · CPCSC · Buy Canadian Readiness Matrix
        </h2>

        <div class="roman-glass rounded-xl divide-y divide-white/10">
          @for (item of complianceRows; track item.framework) {
            <div class="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-12 gap-3 items-center text-xs sm:text-sm">
              <div class="md:col-span-4 font-heading font-semibold text-[#F5FFFA]">{{ item.framework }}</div>
              <div class="md:col-span-3 text-[#8C94A8]">{{ item.authority }}</div>
              <div class="md:col-span-3 text-[#CFD2DC]">{{ item.verificationArtifact }}</div>
              <div class="md:col-span-2 font-mono text-xs text-[#3EB991] md:text-right">{{ item.readinessState }}</div>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class DefenseDossier {
  private readonly leadBot = inject(LeadBotService);
  private readonly doc = inject(DOCUMENT);

  readonly boundaries = MISSION_BOUNDARY_TABLE;
  readonly complianceRows = DEFENSE_COMPLIANCE_MATRIX;
  readonly rotorcraftHulls = signal<number>(1);
  readonly downloaded = signal(false);

  readonly hybridUnits = computed(() => this.rotorcraftHulls() * 8);
  readonly budgetMillions = computed(() => (this.rotorcraftHulls() * 14.4).toFixed(1));

  reserveSlot(): void {
    this.leadBot.selectTrack(
      `Northern Defense -40°C Hybrid Airframe Slot (${this.hybridUnits()} Unit Fleet Allocation)`,
    );
    document.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  downloadSummary(): void {
    const summaryText = [
      'LXV INC. (Λ Ξ V) — NORTHERN DEFENSE COMMAND SUMMARY (PUBLIC SPEC / NON-CGP)',
      '========================================================================',
      'Unit Target Cost:        $1.8M CAD (-40C Cold-Soak Rated Hybrid Cargo Airframe)',
      'Procurement Multiple:    8-for-1 against ~$14.4M Utility Helicopter Lifecycle Benchmark',
      'Environmental Rating:    -40C Arctic Cold-Soak Start & Unprepared Ice/Gravel Strip Ops',
      'Honest Boundary Limit:   Does NOT replace vertical external sling hover missions',
      'Compliance Alignment:    CGP Registration Ready · CPCSC Level 2 Enclave · Buy Canadian BOM',
      'Cold-Chamber Schedule:   Shop & cold-chamber slots follow real calendar capacity',
      '',
      'Request full payload/range curve & independent cold-chamber logs under Mutual NDA:',
      'https://lxv.app/defense  |  briefings@lxv.app  |  Calgary, Alberta (Canada)',
    ].join('\n');

    try {
      const blob = new Blob([summaryText], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = this.doc.createElement('a');
      a.href = url;
      a.download = 'lxv-northern-hybrid-airframe-command-summary.txt';
      a.style.display = 'none';
      this.doc.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      this.downloaded.set(true);
    } catch {
      this.downloaded.set(true);
    }
  }
}
