import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ConsentService } from '../core/consent.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

type InfoDialog = 'cors' | 'privacy' | null;

@Component({
  selector: 'app-footer-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon, RouterLink],
  template: `
    <footer id="protocols" class="border-t border-white/10 py-14 px-6 roman-glass relative z-10">
      <div class="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10">
        <div class="space-y-4 md:col-span-5">
          <div class="space-y-1">
            <div class="font-heading text-xl font-bold text-[#F5FFFA] flex items-center gap-2.5">
              <span class="tracking-widest text-[#3EB991] font-bold">Λ Ξ V</span>
              <span class="text-sm font-normal text-[#CFD2DC] border-l border-white/10 pl-2.5">{{ localeStore.bundle().organization.legalName }}</span>
            </div>
            <div class="text-xs text-[#20B2AA] font-mono tracking-widest uppercase">
              {{ localeStore.bundle().organization.brandPillars }}
            </div>
          </div>
          <p class="text-sm text-[#8C94A8] max-w-sm font-light leading-relaxed">
            {{ localeStore.bundle().organization.tagline }}
          </p>
          <address class="not-italic text-xs text-[#8C94A8] space-y-1 leading-relaxed">
            <div class="text-[#CFD2DC] font-medium">{{ localeStore.bundle().organization.legalName }}</div>
            <div>
              {{ localeStore.bundle().organization.streetAddress }},
              {{ localeStore.bundle().organization.city }}
              {{ localeStore.bundle().organization.postalCode }}
            </div>
            <div>
              {{ localeStore.bundle().organization.email }} · {{ localeStore.bundle().organization.phone }}
            </div>
          </address>
        </div>

        <div class="space-y-3 md:col-span-2">
          <h4 class="font-heading text-sm font-semibold text-[#F5FFFA]">
            {{ localeStore.bundle().nav.architecture }}
          </h4>
          <ul class="space-y-2 text-sm text-[#8C94A8]">
            <li>
              <a routerLink="/l/architecture" class="hover:text-[#3EB991] transition-colors">
                {{ localeStore.bundle().nav.architecture }}
              </a>
            </li>
            <li>
              <a routerLink="/l/benchmarks" class="hover:text-[#3EB991] transition-colors">
                {{ localeStore.bundle().nav.capabilities }}
              </a>
            </li>
            <li>
              <a routerLink="/l/lead-studio" class="hover:text-[#3EB991] transition-colors">
                {{ localeStore.bundle().nav.contact }}
              </a>
            </li>
            <li>
              <a routerLink="/sitemap" class="hover:text-[#3EB991] transition-colors">
                HTML Sitemap
              </a>
            </li>
          </ul>
        </div>

        <div class="space-y-3 md:col-span-3">
          <h4 class="font-heading text-sm font-semibold text-[#F5FFFA]">Legal &amp; Compliance</h4>
          <ul class="space-y-2 text-sm text-[#8C94A8]">
            <li>
              <a routerLink="/legal/privacy" class="hover:text-[#3EB991] transition-colors">
                {{ localeStore.bundle().legal.privacy.title }}
              </a>
            </li>
            <li>
              <a routerLink="/legal/terms" class="hover:text-[#3EB991] transition-colors">
                {{ localeStore.bundle().legal.terms.title }}
              </a>
            </li>
            <li>
              <a routerLink="/legal/dpa" class="hover:text-[#3EB991] transition-colors">
                GDPR DPA (Art. 28)
              </a>
            </li>
            <li>
              <a routerLink="/legal/cookies" class="hover:text-[#3EB991] transition-colors">
                {{ localeStore.bundle().legal.cookies.title }}
              </a>
            </li>
            <li>
              <a routerLink="/legal/accessibility" class="hover:text-[#3EB991] transition-colors">
                WCAG 2.2 AA Statement
              </a>
            </li>
          </ul>
        </div>

        <div class="space-y-3 md:col-span-2">
          <h4 class="font-heading text-sm font-semibold text-[#F5FFFA]">Crawler Index</h4>
          <ul class="space-y-2 text-sm text-[#8C94A8]">
            <li>
              <a href="/sitemap.xml" target="_blank" rel="noopener" class="hover:text-[#20B2AA] transition-colors">
                sitemap.xml
              </a>
            </li>
            <li>
              <a href="/sitemap.txt" target="_blank" rel="noopener" class="hover:text-[#20B2AA] transition-colors">
                sitemap.txt
              </a>
            </li>
            <li>
              <a href="/robots.txt" target="_blank" rel="noopener" class="hover:text-[#20B2AA] transition-colors">
                robots.txt
              </a>
            </li>
            <li>
              <button
                type="button"
                (click)="consent.openPreferences()"
                class="hover:text-[#3EB991] transition-colors cursor-pointer text-left"
              >
                {{ localeStore.bundle().cookieConsent.managePreferences }}
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div class="max-w-7xl mx-auto mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8C94A8]">
        <div>{{ localeStore.bundle().organization.copyrightNotice }}</div>
        <div class="flex items-center gap-6">
          <button
            type="button"
            (click)="activeDialog.set('cors')"
            class="hover:text-[#F5FFFA] transition-colors cursor-pointer"
          >
            Forward-Looking Notice
          </button>
          <button
            type="button"
            (click)="activeDialog.set('privacy')"
            class="hover:text-[#F5FFFA] transition-colors cursor-pointer"
          >
            Canadian Privacy &amp; CASL
          </button>
        </div>
      </div>

      @if (activeDialog() !== null) {
        <div
          class="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          [attr.aria-label]="activeDialog() === 'cors' ? 'Forward-Looking Notice' : 'Canadian Privacy and CASL Compliance'"
          (keydown.escape)="activeDialog.set(null)"
        >
          <div class="roman-glass-elevated rounded-xl max-w-lg w-full p-6 space-y-4">
            <div class="flex items-center justify-between gap-4">
              <h3 class="font-heading text-lg font-semibold text-[#F5FFFA]">
                @if (activeDialog() === 'cors') {
                  Informational &amp; Forward-Looking Notice
                } @else {
                  Canadian Privacy &amp; CASL Notice
                }
              </h3>
              <button
                type="button"
                (click)="activeDialog.set(null)"
                aria-label="Close dialog"
                class="p-1.5 rounded-lg text-[#8C94A8] hover:text-[#F5FFFA] hover:bg-white/5 transition-colors cursor-pointer"
              >
                <app-tabler-icon name="x" [size]="18" />
              </button>
            </div>

            @if (activeDialog() === 'cors') {
              <div class="space-y-3 text-sm text-[#CFD2DC] font-light leading-relaxed">
                <p>
                  Content on this website is provided for general partner information only and does not constitute an offer to sell or solicit any securities.
                </p>
                <p class="text-xs text-[#8C94A8]">
                  Pilot timelines, thermal integration models, and deployment pathways remain subject to field verification, regulatory approvals, and formal agreements under mutual NDA.
                </p>
              </div>
            } @else {
              <div class="space-y-3 text-sm text-[#CFD2DC] font-light leading-relaxed">
                <p>
                  Briefing inquiries are handled in alignment with PIPEDA, Alberta PIPA, and Canada’s Anti-Spam Legislation (CASL). Only essential business contact fields are collected to respond to your request.
                </p>
                <p class="text-xs text-[#8C94A8]">
                  Optional updates require separate explicit consent and may be withdrawn at any time. See our full Privacy Policy and Cookie Disclosure for details.
                </p>
              </div>
            }

            <div class="flex justify-end pt-2">
              <button
                type="button"
                (click)="activeDialog.set(null)"
                class="px-4 py-2 rounded-lg bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] text-xs font-semibold transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      }
    </footer>
  `,
})
export class FooterBar {
  readonly localeStore = inject(LocaleStore);
  readonly consent = inject(ConsentService);
  readonly activeDialog = signal<InfoDialog>(null);
}
