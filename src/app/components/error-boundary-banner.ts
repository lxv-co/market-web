import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ErrorBoundaryService } from '../core/error-boundary.service';
import { TablerIcon } from './tabler-icon';

@Component({
  selector: 'app-error-boundary-banner',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [TablerIcon],
  template: `
    @if (errorBoundary.isOffline()) {
      <div
        role="status"
        aria-live="polite"
        class="bg-[#1a1b20] border-b border-amber-400/30 px-6 py-2 text-xs text-amber-200 flex items-center justify-center gap-2"
      >
        <app-tabler-icon name="wifi-off" [size]="15" iconClass="text-amber-300" />
        <span>Offline mode active. Cached routes and local localization remain available.</span>
      </div>
    }

    @if (errorBoundary.capturedError(); as errMsg) {
      <div
        role="alert"
        class="bg-[#93000a]/30 border-b border-[#ffb4ab]/40 px-6 py-3 text-xs text-[#ffdad6] flex items-center justify-between gap-4 max-w-7xl mx-auto"
      >
        <div class="flex items-center gap-2.5 min-w-0">
          <app-tabler-icon name="alert-triangle" [size]="16" iconClass="text-[#ffb4ab] shrink-0" />
          <span class="truncate">{{ errMsg }}</span>
        </div>
        <button
          type="button"
          (click)="errorBoundary.dismissError()"
          class="px-2.5 py-1 rounded border border-[#ffb4ab]/40 hover:bg-white/10 text-[#ffdad6] transition-colors shrink-0 cursor-pointer"
        >
          Dismiss
        </button>
      </div>
    }
  `,
})
export class ErrorBoundaryBanner {
  readonly errorBoundary = inject(ErrorBoundaryService);
}
