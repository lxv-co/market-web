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

        <!-- Zone 2: Primary navigation — all route-based views -->
        <nav
          aria-label="Primary navigation"
          class="hidden md:flex items-center gap-7 text-sm font-medium text-[#CFD2DC]"
        >
          <a
            routerLink="/l/architecture"
            (click)="clearFragment()"
            [attr.aria-current]="isPathActive('/l/architecture') ? 'page' : null"
            class="relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] hover:text-[#F5FFFA] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3EB991] after:origin-left after:transition-transform after:duration-200"
            [class.text-[#F5FFFA]]="isPathActive('/l/architecture')"
            [class.after:scale-x-100]="isPathActive('/l/architecture')"
            [class.after:scale-x-0]="!isPathActive('/l/architecture')"
          >
            {{ localeStore.bundle().nav.architecture }}
          </a>
          <a
            routerLink="/capabilities"
            (click)="clearFragment()"
            [attr.aria-current]="isPathActive('/capabilities') ? 'page' : null"
            class="relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] hover:text-[#F5FFFA] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3EB991] after:origin-left after:transition-transform after:duration-200"
            [class.text-[#F5FFFA]]="isPathActive('/capabilities')"
            [class.after:scale-x-100]="isPathActive('/capabilities')"
            [class.after:scale-x-0]="!isPathActive('/capabilities')"
          >
            {{ localeStore.bundle().nav.capabilities }}
          </a>
          <a
            routerLink="/blog"
            (click)="clearFragment()"
            [attr.aria-current]="isPathActive('/blog') ? 'page' : null"
            class="relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] hover:text-[#F5FFFA] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3EB991] after:origin-left after:transition-transform after:duration-200"
            [class.text-[#F5FFFA]]="isPathActive('/blog')"
            [class.after:scale-x-100]="isPathActive('/blog')"
            [class.after:scale-x-0]="!isPathActive('/blog')"
          >
            Editorial Record
          </a>
          <a
            routerLink="/l/benchmarks"
            (click)="clearFragment()"
            [attr.aria-current]="isPathActive('/l/benchmarks') ? 'page' : null"
            class="relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] hover:text-[#F5FFFA] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3EB991] after:origin-left after:transition-transform after:duration-200"
            [class.text-[#F5FFFA]]="isPathActive('/l/benchmarks')"
            [class.after:scale-x-100]="isPathActive('/l/benchmarks')"
            [class.after:scale-x-0]="!isPathActive('/l/benchmarks')"
          >
            {{ localeStore.bundle().nav.clients }}
          </a>
          <a
            routerLink="/faq"
            (click)="clearFragment()"
            [attr.aria-current]="isPathActive('/faq') ? 'page' : null"
            class="relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] hover:text-[#F5FFFA] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3EB991] after:origin-left after:transition-transform after:duration-200"
            [class.text-[#F5FFFA]]="isPathActive('/faq')"
            [class.after:scale-x-100]="isPathActive('/faq')"
            [class.after:scale-x-0]="!isPathActive('/faq')"
          >
            {{ localeStore.bundle().nav.faq }}
          </a>
          <a
            routerLink="/l/lead-studio"
            (click)="clearFragment()"
            [attr.aria-current]="isPathActive('/l/lead-studio') ? 'page' : null"
            class="relative py-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#3EB991] hover:text-[#F5FFFA] after:content-[''] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-[#3EB991] after:origin-left after:transition-transform after:duration-200"
            [class.text-[#F5FFFA]]="isPathActive('/l/lead-studio')"
            [class.after:scale-x-100]="isPathActive('/l/lead-studio')"
            [class.after:scale-x-0]="!isPathActive('/l/lead-studio')"
          >
            {{ localeStore.bundle().nav.contact }}
          </a>
        </nav>

        <!-- Zone 3: Single primary action + mobile drawer toggle -->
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

          <button
            type="button"
            (click)="goToBriefings($event)"
            class="bg-[#3EB991] hover:bg-[#34a37f] text-[#0D0E12] font-semibold px-4 py-2 rounded-lg text-sm transition-colors glow-patina inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5FFFA]"
          >
            <app-tabler-icon name="bolt" [size]="16" />
            <span>{{ localeStore.bundle().nav.primaryCta }}</span>
          </button>
        </div>
      </div>

      @if (mobileOpen()) {
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          class="md:hidden mt-3 pt-3 border-t border-white/10 flex flex-col gap-1.5 text-sm text-[#CFD2DC]"
        >
          <div class="px-2 py-1.5 flex items-center justify-between text-xs border-b border-white/5 mb-1 font-mono">
            <span class="text-[#3EB991] font-bold tracking-widest text-base font-heading">Λ Ξ V</span>
            <span class="text-[11px] uppercase tracking-wider text-[#CFD2DC]">{{ localeStore.bundle().organization.brandPillars }}</span>
          </div>
          <a
            routerLink="/l/architecture"
            (click)="mobileOpen.set(false); clearFragment()"
            class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
            [class.text-[#3EB991]]="isPathActive('/l/architecture')"
          >
            {{ localeStore.bundle().nav.architecture }}
          </a>
          <a
            routerLink="/capabilities"
            (click)="mobileOpen.set(false); clearFragment()"
            class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
            [class.text-[#3EB991]]="isPathActive('/capabilities')"
          >
            {{ localeStore.bundle().nav.capabilities }}
          </a>
          <a
            routerLink="/blog"
            (click)="mobileOpen.set(false); clearFragment()"
            class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
            [class.text-[#3EB991]]="isPathActive('/blog')"
          >
            Editorial Record
          </a>
          <a
            routerLink="/l/benchmarks"
            (click)="mobileOpen.set(false); clearFragment()"
            class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
            [class.text-[#3EB991]]="isPathActive('/l/benchmarks')"
          >
            {{ localeStore.bundle().nav.clients }}
          </a>
          <a
            routerLink="/faq"
            (click)="mobileOpen.set(false); clearFragment()"
            class="py-2 px-2 rounded-lg hover:bg-white/5 hover:text-[#3EB991] transition-colors"
            [class.text-[#3EB991]]="isPathActive('/faq')"
          >
            {{ localeStore.bundle().nav.faq }}
          </a>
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

  goToBriefings(event: Event): void {
    event.preventDefault();
    this.mobileOpen.set(false);
    if (this.router) {
      void this.router.navigate(['/l/lead-studio']);
    }
  }
}
