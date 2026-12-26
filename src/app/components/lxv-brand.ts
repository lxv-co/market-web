import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { LocaleStore } from '../core/locale.store';

@Component({
  selector: 'app-lxv-brand',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
<div class="inline-flex items-center gap-2.5 group cursor-pointer select-none">
  <span class="font-heading tracking-[0.25em] text-[#3EB991] font-bold text-xl group-hover:text-[#59dad1] transition-colors">
    Λ Ξ V
  </span>
  @if (showDetails()) {
    <span class="hidden sm:inline-flex items-center gap-1.5 border-l border-white/15 pl-2.5 text-xs font-body font-semibold tracking-wider text-[#CFD2DC]">
      <span class="font-heading font-bold text-[#F5FFFA]">LXV Inc.</span>
      @if (showPillars()) {
        <span class="text-[#8C94A8] font-normal text-[11px]">| {{ localeStore.bundle().organization.brandPillars }}</span>
      }
    </span>
  }
</div>
  `,
})
export class LxvBrand {
  readonly localeStore = inject(LocaleStore);
  readonly showDetails = input<boolean>(true);
  readonly showPillars = input<boolean>(true);
}
