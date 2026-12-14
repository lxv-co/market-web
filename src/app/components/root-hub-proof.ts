import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LeadBotService } from '../core/lead-bot.service';
import {
  NDA_VERIFICATION_DOSSIERS,
  PUBLIC_RECORD_INDICTMENTS,
  ROOT_SPEC_ANCHORS,
} from '../core/portal-pillars.data';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-root-hub-proof',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, TablerIcon],
  template: `
    <!-- 1. 5-Anchor Clickable Spec Ledger (10-second Pillar Routing) -->
    <section
      id="capabilities"
      aria-labelledby="spec-ledger-heading"
      class="py-16 px-6 relative border-t border-white/5"
    >
      <div class="max-w-7xl mx-auto space-y-8">
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div class="max-w-2xl space-y-2">
            <p class="text-xs font-medium text-[#3EB991]">5-Anchor Technical Index</p>
            <h2
              id="spec-ledger-heading"
              class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
            >
              Pick the mess you want off your ledger
            </h2>
            <p class="text-sm sm:text-base text-[#8C94A8] font-light leading-relaxed">
              Every line below routes to one dedicated proof page—real numbers, zero fake star ratings, and one direct off-ramp.
            </p>
          </div>
          <a
            routerLink="/pricing"
            class="text-xs font-medium text-[#20B2AA] hover:text-[#3EB991] hover:underline inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Open Interactive Seat-Tax Estimator</span>
            <app-tabler-icon name="calculator" [size]="15" />
          </a>
        </div>

        <div class="roman-glass rounded-xl divide-y divide-white/10">
          @for (anchor of specAnchors; track anchor.id) {
            <a
              [routerLink]="anchor.route"
              class="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-center hover:bg-white/[0.03] transition-colors group"
            >
              <div class="lg:col-span-4 space-y-1">
                <div class="text-xs text-[#8C94A8]">{{ anchor.audienceTag }}</div>
                <h3 class="font-heading text-lg font-semibold text-[#F5FFFA] group-hover:text-[#3EB991] transition-colors">
                  {{ anchor.pillarTitle }}
                </h3>
              </div>
              <div class="lg:col-span-2 font-mono text-xs text-[#3EB991] tabular-nums">
                {{ anchor.headlineMetric }}
              </div>
              <div class="lg:col-span-4 text-xs sm:text-sm text-[#CFD2DC] font-light leading-relaxed">
                {{ anchor.summary }}
              </div>
              <div class="lg:col-span-2 flex items-center lg:justify-end gap-1.5 text-xs font-medium text-[#20B2AA] group-hover:text-[#3EB991] whitespace-nowrap">
                <span>{{ anchor.ctaLabel }}</span>
                <app-tabler-icon name="arrow-up-right" [size]="15" />
              </div>
            </a>
          }
        </div>
      </div>
    </section>

    <!-- 2. 2026 Public-Record Indictment Grid (Verifiable Absurdism) -->
    <section
      id="indictment"
      aria-labelledby="indictment-heading"
      class="py-20 px-6 relative border-t border-white/5"
    >
      <div class="max-w-7xl mx-auto space-y-10">
        <div class="max-w-2xl space-y-3">
          <p class="text-xs font-medium text-[#dfb7ff]">Public-Record Arithmetic · Zero Spin</p>
          <h2
            id="indictment-heading"
            class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
          >
            Six documented 2026 realities that speak for themselves
          </h2>
          <p class="text-sm sm:text-base text-[#8C94A8] font-light leading-relaxed">
            Nobody needed to exaggerate these numbers. Placing current market billing tables beside Canadian hardware and power math makes the joke land on its own.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (item of indictments; track item.id) {
            <article class="roman-glass roman-glass-hover rounded-xl p-6 flex flex-col justify-between gap-5">
              <div class="space-y-3">
                <div class="text-xs font-mono text-[#20B2AA]">{{ item.domain }}</div>
                <p class="text-sm text-[#F5FFFA] font-normal leading-relaxed">
                  {{ item.statusQuoFact }}
                </p>
                <p class="text-xs text-[#8C94A8]">
                  Source: {{ item.sourceRef }}
                </p>
              </div>

              <div class="pt-4 border-t border-white/10 space-y-3">
                <p class="text-xs text-[#3EB991] leading-relaxed">
                  {{ item.lxvCountermeasure }}
                </p>
                <a
                  [routerLink]="item.targetRoute"
                  class="text-xs font-medium text-[#CFD2DC] hover:text-[#3EB991] inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <span>Verify the math on {{ item.targetRoute }}</span>
                  <app-tabler-icon name="arrow-right" [size]="14" />
                </a>
              </div>
            </article>
          }
        </div>
      </div>
    </section>

    <!-- 3. Stamped NDA Verification Dossiers (Zero Fake Reviews) -->
    <section
      id="proof"
      aria-labelledby="nda-dossiers-heading"
      class="py-20 px-6 relative border-t border-white/5"
    >
      <div class="max-w-7xl mx-auto space-y-10">
        <div class="max-w-2xl space-y-3">
          <p class="text-xs font-medium text-[#3EB991]">Honest Verification Dossiers</p>
          <h2
            id="nda-dossiers-heading"
            class="font-heading text-3xl sm:text-4xl font-bold text-[#F5FFFA] tracking-tight"
          >
            Zero smiling headshots. Inspectable evidence—or signed NDA proof.
          </h2>
          <p class="text-sm sm:text-base text-[#8C94A8] font-light leading-relaxed">
            Every artifact we cannot publish cleanly on the open web without compromising client security stays stamped Mutual NDA—and we tell you plainly what is inside each binder.
          </p>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          @for (card of ndaDossiers; track card.id) {
            <article class="roman-glass rounded-xl p-6 sm:p-7 flex flex-col justify-between gap-6">
              <div class="space-y-4">
                <div class="text-xs font-mono text-[#dfb7ff]">
                  {{ card.classification }}
                </div>
                <h3 class="font-heading text-lg font-semibold text-[#F5FFFA] leading-snug">
                  {{ card.title }}
                </h3>
                <p class="text-xs sm:text-sm text-[#CFD2DC] font-light leading-relaxed">
                  {{ card.whyRestricted }}
                </p>

                <ul class="divide-y divide-white/10 border-y border-white/10 text-xs text-[#8C94A8]">
                  @for (artifact of card.includedArtifacts; track artifact) {
                    <li class="py-2.5 flex items-start gap-2">
                      <app-tabler-icon name="shield-lock" [size]="14" iconClass="text-[#3EB991] mt-0.5 shrink-0" />
                      <span>{{ artifact }}</span>
                    </li>
                  }
                </ul>
              </div>

              <div class="flex items-center justify-between gap-3 pt-1">
                <span class="text-xs text-[#8C94A8]">{{ card.scope }}</span>
                <button
                  type="button"
                  (click)="requestDossier(card.title, card.targetTrackIndex)"
                  class="text-xs font-medium text-[#3EB991] hover:underline inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
                >
                  <span>Request Under NDA</span>
                  <app-tabler-icon name="arrow-right" [size]="14" />
                </button>
              </div>
            </article>
          }
        </div>
      </div>
    </section>
  `,
})
export class RootHubProof {
  private readonly leadBot = inject(LeadBotService);
  private readonly doc = inject(DOCUMENT);

  readonly specAnchors = ROOT_SPEC_ANCHORS;
  readonly indictments = PUBLIC_RECORD_INDICTMENTS;
  readonly ndaDossiers = NDA_VERIFICATION_DOSSIERS;

  requestDossier(dossierTitle: string, trackIndex: number): void {
    void trackIndex;
    this.leadBot.selectTrack(`NDA Verification Dossier: ${dossierTitle}`);
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
