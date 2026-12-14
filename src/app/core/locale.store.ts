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
const LOCALE_COOKIE_NAME = 'lxv_lang';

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
      const queryLang = this.readQueryLang();
      if (queryLang) {
        this.savePreferredLocale(queryLang);
      } else {
        const saved = this.readSavedLocale();
        if (saved && saved !== this.activeLocale()) {
          void this.setLocale(saved);
        }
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

        const cookieHeader = this.req.headers.get('cookie');
        const cookieLang = this.extractCookieValue(cookieHeader, LOCALE_COOKIE_NAME);
        if (cookieLang) return normalizeLocale(cookieLang);

        const acceptLang = this.req.headers.get('accept-language');
        if (acceptLang) {
          return normalizeLocale(acceptLang.split(',')[0]);
        }
      } catch {
        return 'en';
      }
    }
    const queryLang = this.readQueryLang();
    if (queryLang) return queryLang;
    return 'en';
  }

  private readQueryLang(): SupportedLocale | null {
    if (typeof this.doc?.location?.search === 'string' && this.doc.location.search) {
      const params = new URLSearchParams(this.doc.location.search);
      const queryLang = params.get('lang');
      if (queryLang) return normalizeLocale(queryLang);
    }
    return null;
  }

  private extractCookieValue(cookieHeader: string | null, name: string): string | null {
    if (!cookieHeader) return null;
    for (const part of cookieHeader.split(';')) {
      const [rawKey, ...rest] = part.trim().split('=');
      if (rawKey === name) {
        return rest.join('=').trim() || null;
      }
    }
    return null;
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
      if (this.doc) {
        const secure = this.doc.location?.protocol === 'https:' ? '; Secure' : '';
        this.doc.cookie = `${LOCALE_COOKIE_NAME}=${locale}; Path=/; Max-Age=31536000; SameSite=Lax${secure}`;
      }
    } catch {
      // Storage restricted
    }
  }
}
