import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  computed,
  effect,
  inject,
  Injectable,
  makeStateKey,
  PLATFORM_ID,
  REQUEST,
  signal,
  TransferState,
} from '@angular/core';
import {
  DEFAULT_LOCALE_BUNDLES,
  normalizeLocale,
  SUPPORTED_LOCALES,
} from './default-i18n.data';
import type {
  EnterpriseLocaleBundle,
  LocaleDescriptor,
  SupportedLocale,
} from './enterprise-i18n.model';

const BUNDLE_STATE_KEY = makeStateKey<EnterpriseLocaleBundle>('sovereign.localeBundle');
const LOCALE_STORAGE_KEY = 'sovereign.preferredLocale';

@Injectable({
  providedIn: 'root',
})
export class LocaleStore {
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly req = inject(REQUEST, { optional: true });
  private readonly transferState = inject(TransferState);

  readonly availableLocales = signal<LocaleDescriptor[]>(SUPPORTED_LOCALES);
  readonly activeLocale = signal<SupportedLocale>(this.resolveInitialLocale());
  readonly bundle = signal<EnterpriseLocaleBundle>(this.resolveInitialBundle());
  readonly loadingLocale = signal<SupportedLocale | null>(null);
  readonly syncError = signal<string | null>(null);

  readonly activeDescriptor = computed(
    () =>
      this.availableLocales().find((l) => l.code === this.activeLocale()) ??
      SUPPORTED_LOCALES[0],
  );

  constructor() {
    effect(() => {
      const bcp47 = this.bundle().locale.bcp47;
      if (this.doc?.documentElement) {
        this.doc.documentElement.lang = bcp47;
      }
    });

    if (isPlatformBrowser(this.platformId)) {
      const saved = this.readSavedLocale();
      if (saved && saved !== this.activeLocale()) {
        void this.setLocale(saved);
      }
    }
  }

  async setLocale(rawLocale: SupportedLocale): Promise<void> {
    const target = normalizeLocale(rawLocale);
    if (target === this.activeLocale() && this.bundle().locale.code === target) {
      return;
    }

    this.activeLocale.set(target);
    this.syncError.set(null);

    if (!isPlatformBrowser(this.platformId)) {
      this.bundle.set(DEFAULT_LOCALE_BUNDLES[target]);
      return;
    }

    this.savePreferredLocale(target);
    this.loadingLocale.set(target);

    try {
      const res = await fetch(`/api/i18n/${target}`, {
        method: 'GET',
        signal: AbortSignal.timeout(4000),
      });
      if (!res.ok) {
        throw new Error(`Localization request failed (${res.status})`);
      }
      const data = (await res.json()) as { bundle?: EnterpriseLocaleBundle };
      if (data.bundle) {
        this.bundle.set(data.bundle);
        return;
      }
      this.bundle.set(DEFAULT_LOCALE_BUNDLES[target]);
    } catch {
      this.bundle.set(DEFAULT_LOCALE_BUNDLES[target]);
      this.syncError.set('Using bundled fallback localization while offline.');
    } finally {
      this.loadingLocale.set(null);
    }
  }

  private resolveInitialLocale(): SupportedLocale {
    if (this.transferState.hasKey(BUNDLE_STATE_KEY)) {
      const hydrated = this.transferState.get(BUNDLE_STATE_KEY, DEFAULT_LOCALE_BUNDLES.en);
      return hydrated.locale.code;
    }
    if (this.req) {
      try {
        const url = new URL(this.req.url);
        const queryLang = url.searchParams.get('lang');
        if (queryLang) return normalizeLocale(queryLang);
        const acceptLang = this.req.headers.get('accept-language');
        if (acceptLang) {
          return normalizeLocale(acceptLang.split(',')[0]);
        }
      } catch {
        return 'en';
      }
    }
    if (typeof this.doc?.location?.search === 'string' && this.doc.location.search) {
      const params = new URLSearchParams(this.doc.location.search);
      const queryLang = params.get('lang');
      if (queryLang) return normalizeLocale(queryLang);
    }
    return 'en';
  }

  private resolveInitialBundle(): EnterpriseLocaleBundle {
    if (this.transferState.hasKey(BUNDLE_STATE_KEY)) {
      return this.transferState.get(BUNDLE_STATE_KEY, DEFAULT_LOCALE_BUNDLES.en);
    }
    const initial = DEFAULT_LOCALE_BUNDLES[this.resolveInitialLocale()];
    if (!isPlatformBrowser(this.platformId)) {
      this.transferState.set(BUNDLE_STATE_KEY, initial);
    }
    return initial;
  }

  private readSavedLocale(): SupportedLocale | null {
    try {
      const val = this.doc.defaultView?.localStorage?.getItem(LOCALE_STORAGE_KEY);
      return val ? normalizeLocale(val) : null;
    } catch {
      return null;
    }
  }

  private savePreferredLocale(locale: SupportedLocale): void {
    try {
      this.doc.defaultView?.localStorage?.setItem(LOCALE_STORAGE_KEY, locale);
    } catch {
      // Storage restricted
    }
  }
}
