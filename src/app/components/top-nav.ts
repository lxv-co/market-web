import { DOCUMENT } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { LocaleStore } from '../core/locale.store';
import { LxvBrand } from './lxv-brand';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-top-nav',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon, RouterLink, LxvBrand],
  template: `
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:px-4 focus:py-2 focus:rounded-lg focus:bg-[#3EB991] focus:text-[#0D0E12] focus:font-semibold focus:text-xs"
    >
      {{ localeStore.bundle().nav.skipToContent }}
    </a>

    <header class="sticky top-0 z-50 roman-glass border-b border-white/10 px-6 py-3.5">
      <div class="max-w-7xl mx-auto flex items-center justify-between gap-8">
        <!-- Zone 1: LXVBrandComponent -->
        <a
          routerLink="/"
          (click)="clearFragment()"
          class="focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] rounded"
          aria-label="LXV Inc. Home"
        >
          <app-lxv-brand />
        </a>

        <!-- Zone 2: 6 concise single-line crawlable pillar links -->
        <nav
          aria-label="Primary navigation"
          class="hidden md:flex items-center gap-5 lg:gap-7 text-sm font-medium text-[#CFD2DC]"
        >
          @for (item of pillarNavItems; track item.path) {
            <a
              [routerLink]="item.path"
              (click)="clearFragment()"
              [attr.aria-current]="isPathActive(item.path) ? 'page' : null"
              class="relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] hover:text-[#F5FFFA] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3EB991] after:origin-left after:transition-transform after:duration-200"
              [class.text-[#F5FFFA]]="isPathActive(item.path)"
              [class.after:scale-x-100]="isPathActive(item.path)"
              [class.after:scale-x-0]="!isPathActive(item.path)"
            >
              {{ item.label }}
            </a>
          }
        </nav>

        <!-- Zone 3: Single primary action link + mobile drawer toggle -->
        <div class="flex items-center gap-3 shrink-0">
          <button
            type="button"
            (click)="mobileOpen.set(!mobileOpen())"
            [attr.aria-expanded]="mobileOpen()"
            aria-controls="mobile-nav-drawer"
            aria-label="Toggle navigation menu"
            class="md:hidden p-2 rounded-lg border border-white/10 text-[#F5FFFA] hover:border-[#3EB991]/50 transition-colors cursor-pointer"
          >
            <app-tabler-icon [name]="mobileOpen() ? 'x' : 'menu-2'" [size]="18" />
          </button>

          <a
            routerLink="/l/lead-studio"
            (click)="onPrimaryCtaClick($event)"
            class="bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] font-semibold px-4 py-2 rounded-lg text-sm transition-colors glow-patina inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5FFFA]"
          >
            <app-tabler-icon name="bolt" [size]="16" />
            <span>{{ localeStore.bundle().nav.primaryCta }}</span>
          </a>
        </div>
      </div>

      @if (mobileOpen()) {
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          class="md:hidden mt-3 pt-3 border-t border-white/10 flex flex-col gap-1.5 text-sm text-[#CFD2DC]"
        >
          <div class="px-2 py-1.5 flex items-center justify-between text-xs border-b border-white/5 mb-1 font-mono">
            <span class="text-[#3EB991] font-bold tracking-widest text-base font-heading">{{ localeStore.bundle().organization.brandMark }}</span>
            <span class="text-[11px] uppercase tracking-wider text-[#CFD2DC]">{{ localeStore.bundle().organization.brandPillars }}</span>
          </div>
          <a
            routerLink="/"
            (click)="mobileOpen.set(false); clearFragment()"
            class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
            [class.text-[#3EB991]]="isPathActive('/')"
          >
            {{ localeStore.bundle().nav.overview }}
          </a>
          @for (item of pillarNavItems; track item.path) {
            <a
              [routerLink]="item.path"
              (click)="mobileOpen.set(false); clearFragment()"
              class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
              [class.text-[#3EB991]]="isPathActive(item.path)"
            >
              {{ item.label }}
            </a>
          }
          <a
            routerLink="/l/lead-studio"
            (click)="mobileOpen.set(false); clearFragment()"
            class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
            [class.text-[#3EB991]]="isPathActive('/l/lead-studio')"
          >
            {{ localeStore.bundle().nav.contact }}
          </a>
        </nav>
      }
    </header>
  `,
})
export class TopNav {
  readonly localeStore = inject(LocaleStore);
  private readonly router = inject(Router, { optional: true });
  private readonly destroyRef = inject(DestroyRef);
  private readonly doc = inject(DOCUMENT);

  readonly pillarNavItems = [
    { path: '/platform', label: 'Platform' },
    { path: '/pricing', label: 'Pricing' },
    { path: '/compute', label: 'Compute' },
    { path: '/power', label: 'Power' },
    { path: '/defense', label: 'Defense' },
    { path: '/materials', label: 'Materials' },
  ] as const;

  readonly mobileOpen = signal(false);
  readonly currentPath = signal('/');
  readonly activeFragment = signal<string | null>(null);

  constructor() {
    if (this.router) {
      this.syncFromUrl(this.router.url);
      this.router.events
        .pipe(
          filter((e): e is NavigationEnd => e instanceof NavigationEnd),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((evt) => {
          this.syncFromUrl(evt.urlAfterRedirects || evt.url);
        });
    }
  }

  private syncFromUrl(url: string): void {
    const [pathPart, hashPart] = url.split('#');
    const cleanPath = (pathPart.split('?')[0] ?? '/').replace(/\/+$/, '') || '/';
    this.currentPath.set(cleanPath);
    this.activeFragment.set(hashPart || null);
  }

  isPathActive(path: string): boolean {
    return this.currentPath() === path;
  }

  isFragmentActive(fragment: string): boolean {
    return this.currentPath() === '/' && this.activeFragment() === fragment;
  }

  clearFragment(): void {
    this.activeFragment.set(null);
  }

  handleSamePageAnchor(fragment: string): void {
    this.mobileOpen.set(false);
    this.activeFragment.set(fragment);
    if (this.currentPath() === '/') {
      this.doc.getElementById(fragment)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  onPrimaryCtaClick(event: Event): void {
    this.mobileOpen.set(false);
    const target = this.doc.getElementById('agent-studio');
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
}
