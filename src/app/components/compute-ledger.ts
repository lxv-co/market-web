import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeadBotService } from '../core/lead-bot.service';
import {
  COMPUTE_EGRESS_SCENARIOS,
  PRIVACY_EXPOSURE_CHECKLIST,
} from '../core/portal-pillars.data';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-compute-ledger',
  changeDetectionStrategy: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <div class="space-y-16">
      <!-- 80% CLOUD Act Illusion + Outbound Egress Ledger -->
      <section aria-labelledby="egress-heading" class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-5 roman-glass rounded-xl p-6 sm:p-8 space-y-5">
          <div class="text-xs font-mono text-[#3EB991]">The Residency Illusion · 80% Exposure</div>
          <h2 id="egress-heading" class="font-heading text-2xl font-bold text-[#F5FFFA] tracking-tight">
            Why "Canada-Central" on a U.S. bill still isn’t Canadian custody
          </h2>
          <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
            Big Tech calls it multi-region cloud elasticity. A shop foreman calls it wondering why our bid sheets sit reachable under an American subpoena. Roughly 80% of domestic enterprise workloads run under U.S.-parented hyperscalers subject to 18 U.S.C. § 2713 regardless of postal code.
          </p>
          <p class="text-sm text-[#F5FFFA] font-medium leading-relaxed pt-2 border-t border-white/10">
            Your keys, your building, Canadian law. No foreign subpoenas slipping under the door.
          </p>
        </div>

        <div class="lg:col-span-7 roman-glass-elevated rounded-xl p-6 sm:p-8 space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
            <div class="space-y-1">
              <div class="text-xs font-mono text-[#20B2AA]">Public-Record Outbound Egress Ledger</div>
              <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
                What carrying your own files out costs ($0.09/GB)
              </h3>
            </div>

            <div class="flex items-center gap-1 p-1 rounded-lg bg-[#0D0E12] border border-white/10" role="group" aria-label="Monthly outbound data volume">
              @for (item of scenarios; track item.tbPerMonth) {
                <button
                  type="button"
                  (click)="selectedTb.set(item.tbPerMonth)"
                  class="px-3 py-1.5 rounded text-xs font-mono transition-colors whitespace-nowrap cursor-pointer tabular-nums"
                  [class.bg-[#3EB991]]="selectedTb() === item.tbPerMonth"
                  [class.text-[#0D0E12]]="selectedTb() === item.tbPerMonth"
                  [class.font-semibold]="selectedTb() === item.tbPerMonth"
                  [class.text-[#CFD2DC]]="selectedTb() !== item.tbPerMonth"
                >
                  {{ item.tbPerMonth }} TB/mo
                </button>
              }
            </div>
          </div>

          @if (activeScenario(); as sc) {
            <dl class="divide-y divide-white/10 border-y border-white/10 text-sm">
              <div class="py-3.5 flex items-center justify-between gap-4">
                <dt class="text-[#8C94A8]">Hyperscaler Outbound Egress ($0.09/GB Tariff)</dt>
                <dd class="font-mono font-semibold text-[#F5FFFA] tabular-nums">
                  \${{ sc.hyperscalerMonthlyUsd.toLocaleString('en-US') }} USD / mo
                </dd>
              </div>
              <div class="py-3.5 flex items-center justify-between gap-4">
                <dt class="text-[#8C94A8]">Annual Hyperscaler Exit Penalty</dt>
                <dd class="font-mono font-semibold text-[#CFD2DC] tabular-nums">
                  \${{ sc.hyperscalerAnnualUsd.toLocaleString('en-US') }} USD / yr
                </dd>
              </div>
              <div class="py-3.5 flex items-center justify-between gap-4">
                <dt class="text-[#F5FFFA] font-medium">LXV Bare-Metal Canadian Network Egress</dt>
                <dd class="font-heading text-xl font-bold text-[#3EB991] tabular-nums">
                  \$0 CAD / TB
                </dd>
              </div>
            </dl>

            <p class="text-xs text-[#8C94A8]">
              {{ sc.annualSavingsLabel }} — paying $90 a terabyte to carry your own drawings out of a vendor’s building is a remarkably creative business model, mostly for the vendor.
            </p>
          }

          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              (click)="requestAllocation()"
              class="min-h-10 px-5 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Request Bare-Metal Allocation</span>
              <app-tabler-icon name="arrow-right" [size]="15" />
            </button>
            <a
              routerLink="/platform"
              class="min-h-10 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F5FFFA] hover:border-[#20B2AA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Test the $0/Seat OS First</span>
              <app-tabler-icon name="terminal-2" [size]="14" />
            </a>
          </div>
        </div>
      </section>

      <!-- Canadian Privacy Exposure Checklist (Zero-Joke Legal Clarity) -->
      <section aria-labelledby="privacy-checklist-heading" class="space-y-6">
        <div class="max-w-2xl space-y-2">
          <p class="text-xs font-medium text-[#20B2AA]">Zero-Joke Regulatory Matrix</p>
          <h2 id="privacy-checklist-heading" class="font-heading text-2xl sm:text-3xl font-bold text-[#F5FFFA]">
            Canadian Privacy & Critical Infrastructure Checklist
          </h2>
        </div>

        <div class="roman-glass rounded-xl overflow-hidden">
          <div class="divide-y divide-white/10">
            @for (row of checklist; track row.statute) {
              <div class="p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
                <div class="lg:col-span-3 space-y-1">
                  <div class="font-heading text-base font-semibold text-[#F5FFFA]">
                    {{ row.statute }}
                  </div>
                  <div class="text-xs text-[#8C94A8]">{{ row.jurisdiction }}</div>
                </div>
                <div class="lg:col-span-5 space-y-1">
                  <div class="text-[11px] font-mono uppercase tracking-wider text-[#8C94A8]">
                    Hyperscaler Exposure
                  </div>
                  <p class="text-xs sm:text-sm text-[#CFD2DC] font-light leading-relaxed">
                    {{ row.usCloudExposure }}
                  </p>
                </div>
                <div class="lg:col-span-4 space-y-1">
                  <div class="text-[11px] font-mono uppercase tracking-wider text-[#3EB991]">
                    LXV Canadian Custody
                  </div>
                  <p class="text-xs sm:text-sm text-[#F5FFFA] font-light leading-relaxed">
                    {{ row.lxvPosture }}
                  </p>
                </div>
              </div>
            }
          </div>
        </div>
      </section>
    </div>
  `,
})
export class ComputeLedger {
  private readonly leadBot = inject(LeadBotService);
  readonly scenarios = COMPUTE_EGRESS_SCENARIOS;
  readonly checklist = PRIVACY_EXPOSURE_CHECKLIST;
  readonly selectedTb = signal<10 | 50 | 100>(50);

  readonly activeScenario = computed(
    () => this.scenarios.find((s) => s.tbPerMonth === this.selectedTb()) ?? this.scenarios[1],
  );

  requestAllocation(): void {
    this.leadBot.selectTrack(
      `Canadian Bare-Metal Custody (${this.selectedTb()} TB/mo · Zero Egress Tolls)`,
    );
    document.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
