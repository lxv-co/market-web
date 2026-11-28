import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { CookieConsentBar } from './components/cookie-consent-bar';
import { ErrorBoundaryBanner } from './components/error-boundary-banner';
import { FooterBar } from './components/footer-bar';
import { TopNav } from './components/top-nav';
import { LandingRouteAndStateStore } from './core/landing-route-state.store';
import { LocaleStore } from './core/locale.store';
import { SeoMetaService } from './core/seo-meta.service';
import { StructuredDataService } from './core/structured-data.service';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-root',
  imports: [RouterOutlet, TopNav, FooterBar, CookieConsentBar, ErrorBoundaryBanner],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  readonly routeStore = inject(LandingRouteAndStateStore);
  readonly localeStore = inject(LocaleStore);
  readonly seoMeta = inject(SeoMetaService);
  readonly structuredData = inject(StructuredDataService);
}
