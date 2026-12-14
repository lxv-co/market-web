import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { LocaleStore } from './locale.store';
import { resolveRouteSeoFromBundle } from './seo-meta.service';

@Injectable({
  providedIn: 'root',
})
export class AppTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly localeStore = inject(LocaleStore);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const customTitle = this.buildTitle(snapshot);
    if (customTitle) {
      this.title.setTitle(customTitle);
      return;
    }
    const resolved = resolveRouteSeoFromBundle(this.localeStore.bundle(), snapshot.url || '/');
    this.title.setTitle(resolved.title);
  }
}
