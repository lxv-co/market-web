import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LeadBotService } from '../core/lead-bot.service';
import { PRICING_PROFILE_BILLS } from '../core/portal-pillars.data';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-pricing-estimator',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, RouterLink, TablerIcon],
  template: `
    <div class="space-y-16">
      <!-- Volume 0/10 One-Sentence Billing Unit & Hard Cap Mechanics -->
      <section aria-labelledby="billing-unit-heading" class="roman-glass-elevated rounded-xl p-6 sm:p-8 space-y-4">
        <div class="text-xs font-mono text-[#3EB991]">
          Zero-Joke Billing Specification
        </div>
        <h2
          id="billing-unit-heading"
          class="font-heading text-2xl sm:text-3xl font-bold text-[#F5FFFA] tracking-tight"
        >
          One-sentence billing unit: wholesale tokens consumed, stopped at your hard cap.
        </h2>
        <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed max-w-[75ch]">
          You pay $0 per user seat and $0 per installed tool. Only automated inference and cloud storage above the free floor meter at wholesale cost—and every account enforces a hard monthly dollar ceiling that stops non-essential automation cold before a runaway job can ever touch your truck payment.
        </p>
      </section>

      <!-- Interactive Seat-Tax vs. Metered-Usage Estimator -->
      <section aria-labelledby="estimator-heading" class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <form
          [formGroup]="estimatorForm"
          class="lg:col-span-6 roman-glass rounded-xl p-6 sm:p-8 space-y-6"
          aria-label="Seat-tax vs metered usage estimator"
        >
          <div class="space-y-1">
            <div class="text-xs font-mono text-[#20B2AA]">Interactive Self-Diagnosis</div>
            <h3 id="estimator-heading" class="font-heading text-xl font-semibold text-[#F5FFFA]">
              Audit your current SaaS headcount rent
            </h3>
          </div>

          <div class="space-y-5">
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <label for="staffCount" class="text-[#CFD2DC] font-medium">Staff & seasonal accounts</label>
                <span class="font-mono text-[#3EB991] tabular-nums">{{ staffCountVal() }} seats</span>
              </div>
              <input
                id="staffCount"
                type="range"
                min="1"
                max="150"
                formControlName="staffCount"
                class="w-full accent-[#3EB991] cursor-pointer"
              />
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <label for="seatRent" class="text-[#CFD2DC] font-medium">Combined per-user SaaS cost / mo</label>
                <span class="font-mono text-[#3EB991] tabular-nums">\${{ seatRentVal() }} / seat / mo</span>
              </div>
              <input
                id="seatRent"
                type="range"
                min="25"
                max="280"
                step="5"
                formControlName="seatRent"
                class="w-full accent-[#3EB991] cursor-pointer"
              />
            </div>

            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs">
                <label for="hardCap" class="text-[#CFD2DC] font-medium">Your LXV Hard Monthly Spending Cap</label>
                <span class="font-mono text-[#20B2AA] tabular-nums">\${{ hardCapVal() }} CAD / mo ceiling</span>
              </div>
              <input
                id="hardCap"
                type="range"
                min="0"
                max="1500"
                step="25"
                formControlName="hardCap"
                class="w-full accent-[#20B2AA] cursor-pointer"
              />
            </div>
          </div>
        </form>

        <!-- Computed Results Panel -->
        <div class="lg:col-span-6 roman-glass-elevated rounded-xl p-6 sm:p-8 space-y-6">
          <div class="text-xs font-mono text-[#3EB991]">Public-Record Comparison Output</div>

          <dl class="divide-y divide-white/10 border-y border-white/10 text-sm">
            <div class="py-4 flex items-center justify-between gap-4">
              <dt class="text-[#8C94A8]">Annual Per-Seat Landlord Rent</dt>
              <dd class="font-heading text-lg font-bold text-[#F5FFFA] tabular-nums">
                \${{ legacyAnnualFormatted() }} / yr
              </dd>
            </div>
            <div class="py-4 flex items-center justify-between gap-4">
              <dt class="text-[#8C94A8]">LXV Base Seat License (All {{ staffCountVal() }} Staff)</dt>
              <dd class="font-mono text-sm font-semibold text-[#3EB991] tabular-nums">
                \$0 / yr
              </dd>
            </div>
            <div class="py-4 flex items-center justify-between gap-4">
              <dt class="text-[#8C94A8]">Maximum Possible Metered Exposure (Hard Cap)</dt>
              <dd class="font-mono text-sm font-semibold text-[#20B2AA] tabular-nums">
                \${{ lxvMaxAnnualFormatted() }} / yr
              </dd>
            </div>
            <div class="py-4 flex items-center justify-between gap-4">
              <dt class="text-[#F5FFFA] font-medium">Minimum Capital Retained Under Cap</dt>
              <dd class="font-heading text-2xl font-bold text-[#3EB991] tabular-nums">
                \${{ annualSavingsFormatted() }} / yr
              </dd>
            </div>
          </dl>

          <div class="flex flex-wrap items-center gap-3">
            <button
              type="button"
              (click)="startWithCap()"
              class="min-h-10 px-5 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Start Free — Set Your Hard Cap</span>
              <app-tabler-icon name="arrow-right" [size]="15" />
            </button>
            <a
              routerLink="/compute"
              class="min-h-10 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F5FFFA] hover:border-[#20B2AA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Need Dedicated Bare-Metal?</span>
              <app-tabler-icon name="server" [size]="14" />
            </a>
          </div>
        </div>
      </section>

      <!-- 3 Concrete Real-World Profile Bills -->
      <section aria-labelledby="profile-bills-heading" class="space-y-6">
        <div class="space-y-2 max-w-2xl">
          <p class="text-xs font-medium text-[#20B2AA]">Concrete Profile Bills</p>
          <h2 id="profile-bills-heading" class="font-heading text-2xl font-bold text-[#F5FFFA]">
            What actual monthly invoices look like
          </h2>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          @for (bill of profileBills; track bill.id) {
            <article class="roman-glass rounded-xl p-6 flex flex-col justify-between gap-5">
              <div class="space-y-3">
                <div class="text-xs font-mono text-[#3EB991]">{{ bill.teamSize }}</div>
                <h3 class="font-heading text-lg font-semibold text-[#F5FFFA]">
                  {{ bill.profileName }}
                </h3>
                <dl class="divide-y divide-white/10 border-y border-white/10 text-xs">
                  <div class="py-2.5 space-y-0.5">
                    <dt class="text-[#8C94A8]">Legacy Multi-App Rent</dt>
                    <dd class="text-[#CFD2DC] tabular-nums">{{ bill.legacySaaSAnnual }}</dd>
                  </div>
                  <div class="py-2.5 space-y-0.5">
                    <dt class="text-[#8C94A8]">Typical LXV Metered Bill</dt>
                    <dd class="text-[#3EB991] font-semibold tabular-nums">{{ bill.lxvMeteredMonthly }}</dd>
                  </div>
                  <div class="py-2.5 space-y-0.5">
                    <dt class="text-[#8C94A8]">Owner Hard Cap Lock</dt>
                    <dd class="text-[#F5FFFA] font-mono tabular-nums">{{ bill.hardCapCeiling }}</dd>
                  </div>
                </dl>
              </div>
              <p class="text-xs text-[#8C94A8] leading-relaxed">{{ bill.notes }}</p>
            </article>
          }
        </div>
      </section>
    </div>
  `,
})
export class PricingEstimator {
  private readonly leadBot = inject(LeadBotService);
  readonly profileBills = PRICING_PROFILE_BILLS;

  readonly estimatorForm = new FormGroup({
    staffCount: new FormControl(15, { nonNullable: true, validators: [Validators.min(1), Validators.max(500)] }),
    seatRent: new FormControl(135, { nonNullable: true, validators: [Validators.min(10), Validators.max(500)] }),
    hardCap: new FormControl(300, { nonNullable: true, validators: [Validators.min(0), Validators.max(5000)] }),
  });

  private readonly formValues = toSignal(this.estimatorForm.valueChanges, {
    initialValue: this.estimatorForm.getRawValue(),
  });

  readonly staffCountVal = computed(() => Number(this.formValues().staffCount ?? 15));
  readonly seatRentVal = computed(() => Number(this.formValues().seatRent ?? 135));
  readonly hardCapVal = computed(() => Number(this.formValues().hardCap ?? 300));

  readonly legacyAnnual = computed(() => this.staffCountVal() * this.seatRentVal() * 12);
  readonly lxvMaxAnnual = computed(() => this.hardCapVal() * 12);
  readonly annualSavings = computed(() => Math.max(0, this.legacyAnnual() - this.lxvMaxAnnual()));

  readonly legacyAnnualFormatted = computed(() => this.legacyAnnual().toLocaleString('en-CA'));
  readonly lxvMaxAnnualFormatted = computed(() => this.lxvMaxAnnual().toLocaleString('en-CA'));
  readonly annualSavingsFormatted = computed(() => this.annualSavings().toLocaleString('en-CA'));

  startWithCap(): void {
    this.leadBot.selectTrack(
      `Company OS ($0/Seat · $${this.hardCapVal()}/mo Hard Cap for ${this.staffCountVal()} Staff)`,
    );
    document.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
