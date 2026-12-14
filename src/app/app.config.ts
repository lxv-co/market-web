import { IMAGE_LOADER, type ImageLoaderConfig } from '@angular/common';
import {
  ApplicationConfig,
  ErrorHandler,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideClientHydration,
  withEventReplay,
  withIncrementalHydration,
} from '@angular/platform-browser';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
  withViewTransitions,
} from '@angular/router';
import { routes } from './app.routes';
import { AppTitleStrategy } from './core/app-title.strategy';
import { ErrorBoundaryService } from './core/error-boundary.service';

const SUPPORTED_WIDTHS = new Set([480, 768, 1024, 1376]);

export function responsiveImageLoader(config: ImageLoaderConfig): string {
  const src = config.src;
  if (!src.startsWith('/src/assets/images/') || !src.endsWith('.jpg')) {
    return src;
  }
  const base = src.slice(0, -4);
  if (config.width && SUPPORTED_WIDTHS.has(config.width)) {
    return `${base}-${config.width}w.webp`;
  }
  return `${base}.webp`;
}

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withViewTransitions(),
      withInMemoryScrolling({
        anchorScrolling: 'enabled',
        scrollPositionRestoration: 'enabled',
      }),
    ),
    provideClientHydration(withIncrementalHydration(), withEventReplay()),
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    { provide: IMAGE_LOADER, useValue: responsiveImageLoader },
    { provide: ErrorHandler, useExisting: ErrorBoundaryService },
  ],
};
