import { DOCUMENT, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { LeadBotService } from '../core/lead-bot.service';
import { LocaleStore } from '../core/locale.store';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-hero-section',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon, NgOptimizedImage],
  template: `
    <section aria-labelledby="hero-heading" class="relative pt-14 pb-20 px-6 overflow-hidden">
      <div class="max-w-7xl mx-auto space-y-10 relative z-10">
        <!-- Hero Toolbar: Locale Switcher -->
        <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
          <p class="text-xs font-medium tracking-wider text-[#3EB991]">
            {{ localeStore.bundle().hero.eyebrow }}
          </p>

          <div class="flex items-center gap-2" role="group" [attr.aria-label]="localeStore.bundle().hero.languageLabel">
            <app-tabler-icon name="globe" [size]="15" iconClass="text-[#8C94A8]" />
            <span class="text-xs text-[#8C94A8] hidden sm:inline">
              {{ localeStore.bundle().hero.languageLabel }}:
            </span>
            <div class="flex items-center gap-1 p-1 rounded-lg bg-[#12141A] border border-white/10">
              @for (loc of localeStore.availableLocales(); track loc.code) {
                <button
                  type="button"
                  (click)="localeStore.setLocale(loc.code)"
                  [attr.aria-pressed]="localeStore.activeLocale() === loc.code"
                  [attr.aria-label]="loc.nativeName"
                  class="px-2.5 py-1 rounded text-xs font-mono uppercase transition-colors cursor-pointer whitespace-nowrap"
                  [class.bg-[#3EB991]]="localeStore.activeLocale() === loc.code"
                  [class.text-[#0D0E12]]="localeStore.activeLocale() === loc.code"
                  [class.font-semibold]="localeStore.activeLocale() === loc.code"
                  [class.text-[#CFD2DC]]="localeStore.activeLocale() !== loc.code"
                  [class.hover:text-[#F5FFFA]]="localeStore.activeLocale() !== loc.code"
                >
                  {{ loc.code }}
                </button>
              }
            </div>
          </div>
        </div>

        <!-- Main 12-Column Split -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:items-stretch">
          <!-- Left Copy Column -->
          <div class="lg:col-span-7 flex flex-col justify-center space-y-6">
            <h1
              id="hero-heading"
              class="font-heading text-[clamp(2.25rem,4vw,3.75rem)] font-bold tracking-tight text-[#F5FFFA] leading-[1.12] text-balance"
            >
              {{ localeStore.bundle().hero.headlineLead }}
              <span class="text-transparent bg-clip-text bg-gradient-to-r from-[#dfb7ff] via-[#3EB991] to-[#20B2AA]">
                {{ localeStore.bundle().hero.headlineAccent }}
              </span>
            </h1>

            <p class="text-base sm:text-lg text-[#CFD2DC] max-w-[65ch] font-light leading-relaxed">
              {{ localeStore.bundle().hero.subheadline }}
            </p>

            <div class="flex flex-wrap items-center gap-4 pt-2">
              <a
                href="#agent-studio"
                (click)="scrollToSection('agent-studio', $event)"
                class="bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] font-semibold px-6 py-3 rounded-lg transition-colors glow-patina inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5FFFA]"
              >
                <app-tabler-icon name="send" [size]="18" />
                <span>{{ localeStore.bundle().hero.primaryCta }}</span>
              </a>
              <a
                href="#capabilities"
                (click)="scrollToSection('capabilities', $event)"
                class="roman-glass hover:bg-[#1f1f24] text-[#F5FFFA] font-medium px-6 py-3 rounded-lg transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#20B2AA]"
              >
                <app-tabler-icon name="arrow-right" [size]="18" iconClass="text-[#20B2AA]" />
                <span>{{ localeStore.bundle().hero.secondaryCta }}</span>
              </a>
            </div>
          </div>

          <!-- Right Visual Focal Asset (LCP Priority) -->
          <div class="lg:col-span-5 flex">
            <figure class="roman-glass rounded-xl overflow-hidden w-full flex flex-col justify-between group">
              <div class="relative w-full h-64 sm:h-72 lg:h-full min-h-[280px] bg-[#121317] flex items-center justify-center overflow-hidden group-hover:scale-[1.02] transition-transform duration-500">
                <div class="absolute inset-0 bg-gradient-to-tr from-[#6A0DAD]/20 via-[#20B2AA]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"></div>
                @if (!heroImageFailed()) {
                  <img
                    ngSrc="/src/assets/images/hero_sovereign_architecture_1795349681508.jpg"
                    [alt]="localeStore.bundle().seo.imageAlt"
                    width="1376"
                    height="768"
                    sizes="(max-width: 1024px) 100vw, 42vw"
                    priority
                    decoding="sync"
                    referrerpolicy="no-referrer"
                    (error)="heroImageFailed.set(true)"
                    class="w-full h-full object-cover"
                  />
                } @else {
                  <div class="w-full h-full flex flex-col items-center justify-center gap-3 p-8 text-center bg-gradient-to-br from-[#121317] via-[#1a1b20] to-[#0d0e12] border border-white/10">
                    <app-tabler-icon name="server" [size]="40" iconClass="text-[#3EB991]" />
                    <span class="font-heading text-base font-semibold text-[#F5FFFA]">
                      {{ localeStore.bundle().hero.assetCaptionTitle }}
                    </span>
                  </div>
                }
                <figcaption class="absolute inset-0 bg-gradient-to-t from-[#0D0E12]/90 via-[#0D0E12]/25 to-transparent flex items-end p-6">
                  <div class="space-y-1">
                    <div class="text-xs text-[#3EB991] font-medium">
                      {{ localeStore.bundle().hero.assetCaptionTitle }}
                    </div>
                    <div class="text-sm text-[#F5FFFA] font-medium">
                      {{ localeStore.bundle().hero.assetCaptionSubtitle }}
                    </div>
                  </div>
                </figcaption>
              </div>
            </figure>
          </div>
        </div>

        <!-- Full-Width Buyer-Track Routing Strip -->
        <div
          class="roman-glass rounded-xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-4"
          role="region"
          aria-label="Partnership tracks"
        >
          @for (metric of localeStore.bundle().hero.metrics; track metric.value; let first = $first) {
            <button
              type="button"
              (click)="selectBuyerTrack(metric.targetScope)"
              [class]="first ? 'text-left p-3 rounded-lg hover:bg-white/5 transition-colors space-y-1.5 cursor-pointer group' : 'text-left p-3 rounded-lg hover:bg-white/5 transition-colors space-y-1.5 sm:border-l sm:border-white/10 sm:pl-6 cursor-pointer group'"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="font-heading text-lg font-bold text-[#F5FFFA] group-hover:text-[#3EB991] transition-colors">
                  {{ metric.value }}
                </span>
                <app-tabler-icon
                  name="arrow-up-right"
                  [size]="16"
                  iconClass="text-[#8C94A8] group-hover:text-[#3EB991] transition-colors shrink-0"
                />
              </div>
              <p class="text-xs text-[#8C94A8] leading-relaxed">{{ metric.label }}</p>
            </button>
          }
        </div>
      </div>
    </section>
  `,
})
export class HeroSection {
  readonly localeStore = inject(LocaleStore);
  private readonly leadBot = inject(LeadBotService);
  private readonly doc = inject(DOCUMENT);
  readonly heroImageFailed = signal(false);

  scrollToSection(sectionId: string, event: Event): void {
    event.preventDefault();
    this.doc.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  }

  selectBuyerTrack(targetScope?: string): void {
    if (targetScope) {
      this.leadBot.selectTrack(targetScope);
    }
    this.doc.getElementById('agent-studio')?.scrollIntoView({ behavior: 'smooth' });
  }
}
