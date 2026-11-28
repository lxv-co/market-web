import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { ErrorHandler, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class ErrorBoundaryService implements ErrorHandler {
  private readonly doc = inject(DOCUMENT);
  private readonly platformId = inject(PLATFORM_ID);

  readonly capturedError = signal<string | null>(null);
  readonly isOffline = signal<boolean>(false);
  readonly swRegistered = signal<boolean>(false);

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const win = this.doc.defaultView;
      if (win?.navigator) {
        this.isOffline.set(!win.navigator.onLine);
      }
      win?.addEventListener('online', () => this.isOffline.set(false), { passive: true });
      win?.addEventListener('offline', () => this.isOffline.set(true), { passive: true });
      this.registerServiceWorker();
    }
  }

  handleError(error: unknown): void {
    const message =
      error instanceof Error
        ? error.message
        : 'An unexpected runtime condition occurred. Try refreshing the current view.';
    this.capturedError.set(message);
    console.error('[ErrorBoundary]', error);
  }

  dismissError(): void {
    this.capturedError.set(null);
  }

  private registerServiceWorker(): void {
    try {
      const win = this.doc.defaultView;
      const nav = win?.navigator;
      const host = win?.location?.hostname ?? '';
      // Avoid registering service worker inside Vitest / jsdom harnesses
      if (!nav || !('serviceWorker' in nav) || !host) return;
      void nav.serviceWorker
        .register('/sw.js', { scope: '/' })
        .then(() => {
          this.swRegistered.set(true);
        })
        .catch(() => {
          this.swRegistered.set(false);
        });
    } catch {
      // Service worker registration skipped cleanly
    }
  }
}
