import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeadBotService } from '../core/lead-bot.service';
import { PLATFORM_CONTAINMENT_STEPS } from '../core/portal-pillars.data';
import { TablerIcon } from './tabler-icon';

type QuarantineState = 'alert' | 'locked';

@Component({
  selector: 'app-platform-pillar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <div class="space-y-16">
      <!-- 3-Step Containment Walkthrough -->
      <section aria-labelledby="containment-heading" class="space-y-6">
        <div class="max-w-2xl space-y-2">
          <p class="text-xs font-medium text-[#3EB991]">Shop-Floor Containment Architecture</p>
          <h2
            id="containment-heading"
            class="font-heading text-2xl sm:text-3xl font-bold text-[#F5FFFA] tracking-tight"
          >
            Three deadbolts before automation gets near the register
          </h2>
          <p class="text-sm sm:text-base text-[#CFD2DC] font-light leading-relaxed">
            Big Tech wraps shared memory leaks in glossy workflow diagrams. We put physical locks
            between tools and ask a person before money or client files leave the pad.
          </p>
        </div>

        <div class="roman-glass rounded-xl divide-y divide-white/10">
          @for (step of steps; track step.stepNumber) {
            <div class="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start">
              <div class="lg:col-span-4 space-y-1">
                <div class="font-mono text-xs text-[#20B2AA] tabular-nums">
                  {{ step.stepNumber }}.
                </div>
                <h3 class="font-heading text-lg font-semibold text-[#F5FFFA]">
                  {{ step.title }}
                </h3>
              </div>
              <div class="lg:col-span-5">
                <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
                  {{ step.shopFloorExplanation }}
                </p>
              </div>
              <div class="lg:col-span-3 text-xs font-mono text-[#8C94A8] lg:text-right">
                {{ step.enforcementRule }}
              </div>
            </div>
          }
        </div>
      </section>

      <!-- Interactive [ Lock & Fix ] Plain-English Sandbox + Open-Source Inspection -->
      <section aria-labelledby="lock-fix-heading" class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div class="lg:col-span-7 roman-glass-elevated rounded-xl p-6 sm:p-8 space-y-6">
          <div class="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-white/10">
            <div class="space-y-1">
              <div class="text-xs font-mono text-[#20B2AA]">
                Interactive Containment Preview · Zero-Joke Mechanics
              </div>
              <h2 id="lock-fix-heading" class="font-heading text-xl sm:text-2xl font-bold text-[#F5FFFA]">
                One plain-English [ Lock & Fix ] button
              </h2>
            </div>

            <button
              type="button"
              (click)="toggleQuarantine()"
              class="min-h-10 px-4 py-2 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              [class.bg-[#3EB991]]="state() === 'alert'"
              [class.hover:bg-[#34a37f]]="state() === 'alert'"
              [class.text-[#0D0E12]]="state() === 'alert'"
              [class.border]="state() === 'locked'"
              [class.border-white/20]="state() === 'locked'"
              [class.text-[#F5FFFA]]="state() === 'locked'"
            >
              <app-tabler-icon [name]="state() === 'alert' ? 'lock' : 'refresh'" [size]="15" />
              <span>{{ state() === 'alert' ? '[ Lock & Fix ]' : 'Reset Demo Event' }}</span>
            </button>
          </div>

          <div class="space-y-4">
            <div class="divide-y divide-white/10 border-y border-white/10 text-sm">
              <div class="py-3.5 flex items-center justify-between gap-4">
                <span class="text-[#8C94A8]">Flagged Room</span>
                <span class="font-medium text-[#F5FFFA] text-right">
                  Vendor CSV Importer (Room 04)
                </span>
              </div>
              <div class="py-3.5 flex items-center justify-between gap-4">
                <span class="text-[#8C94A8]">Attempted Cross-Boundary Action</span>
                <span class="font-mono text-xs text-[#CFD2DC] text-right">
                  {{
                    state() === 'alert'
                      ? 'Held at boundary: read attempt toward Payroll Ledger'
                      : 'Room 04 frozen · capability token revoked'
                  }}
                </span>
              </div>
              <div class="py-3.5 flex items-center justify-between gap-4">
                <span class="text-[#8C94A8]">Payroll, Dispatch & Shop POS</span>
                <span
                  class="font-medium text-right"
                  [class.text-[#3EB991]]="true"
                >
                  {{
                    state() === 'alert'
                      ? 'Unaffected · isolated behind boundary lock'
                      : 'Running normally · zero downtime'
                  }}
                </span>
              </div>
              <div class="py-3.5 flex items-center justify-between gap-4">
                <span class="text-[#8C94A8]">Plain-English Outcome</span>
                <span class="text-xs text-[#CFD2DC] text-right max-w-sm">
                  {{
                    state() === 'alert'
                      ? 'Click [ Lock & Fix ] to freeze Room 04, roll back its last staging file, and keep the shop running.'
                      : 'Room 04 locked, last bad batch quarantined to audit log, and shop continuity uninterrupted.'
                  }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Inspectable Open-Source & Architecture Dossier -->
        <aside class="lg:col-span-5 roman-glass rounded-xl p-6 sm:p-8 space-y-5">
          <div class="space-y-1.5">
            <div class="text-xs font-mono text-[#3EB991]">Direct Software Inspection</div>
            <h3 class="font-heading text-xl font-semibold text-[#F5FFFA]">
              Inspect the rules before you trust them
            </h3>
            <p class="text-sm text-[#CFD2DC] font-light leading-relaxed">
              Do not take a sales slide on faith. Every validation boundary, rate limiter, and storage ledger runs deterministically without opaque SaaS telemetry.
            </p>
          </div>

          <ul class="divide-y divide-white/10 border-y border-white/10 text-xs">
            <li class="py-3 flex items-center justify-between gap-3">
              <span class="font-mono text-[#F5FFFA]">eu-jurisdiction.ts</span>
              <span class="text-[#8C94A8]">No foreign cookies outside EU</span>
            </li>
            <li class="py-3 flex items-center justify-between gap-3">
              <span class="font-mono text-[#F5FFFA]">lead-service.ts</span>
              <span class="text-[#8C94A8]">HMAC webhook & SSRF guard</span>
            </li>
            <li class="py-3 flex items-center justify-between gap-3">
              <span class="font-mono text-[#F5FFFA]">libsql-i18n.ts</span>
              <span class="text-[#8C94A8]">Local-first parameterized SQLite</span>
            </li>
          </ul>

          <div class="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              (click)="deployOs()"
              class="min-h-10 px-4 py-2.5 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <span>Deploy $0/Seat Company OS</span>
              <app-tabler-icon name="arrow-right" [size]="14" />
            </button>
            <a
              routerLink="/pricing"
              class="min-h-10 px-4 py-2.5 rounded-lg border border-white/15 text-xs font-medium text-[#F5FFFA] hover:border-[#20B2AA] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <span>Check Your Seat-Tax Math</span>
              <app-tabler-icon name="calculator" [size]="14" />
            </a>
          </div>
        </aside>
      </section>
    </div>
  `,
})
export class PlatformPillar {
  private readonly leadBot = inject(LeadBotService);
  readonly steps = PLATFORM_CONTAINMENT_STEPS;
  readonly state = signal<QuarantineState>('alert');

  toggleQuarantine(): void {
    this.state.update((cur) => (cur === 'alert' ? 'locked' : 'alert'));
  }

  deployOs(): void {
    this.leadBot.selectTrack('Company OS ($0/Seat) & Hard Cap Sandbox');
    document.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
