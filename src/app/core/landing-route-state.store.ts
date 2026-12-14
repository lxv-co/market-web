import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  computed,
  inject,
  Injectable,
  linkedSignal,
  PendingTasks,
  REQUEST,
  signal,
} from '@angular/core';
import { Router } from '@angular/router';

import {
  decodePartialResumeBinary,
  type LandingRoutePath,
  normalizeLandingPath,
  type PartialResumeFrame,
} from './partial-resume.protocol';

export {
  decodePartialResumeBinary,
  type LandingRoutePath,
  normalizeLandingPath,
  type PartialResumeFrame,
};

export type BillingCycle = 'monthly' | 'annual';
export type DeploymentTier = 'starter' | 'pro' | 'scale';

export interface RouteSeoMeta {
  path: LandingRoutePath;
  title: string;
  description: string;
  sectionAnchor: string | null;
}

const ROUTE_META_MAP: Record<LandingRoutePath, RouteSeoMeta> = {
  '/': {
    path: '/',
    title: 'LXV Inc. (Λ Ξ V) | Defense · Energy · Compute',
    description:
      'LXV Inc. (Λ Ξ V | Defense | Energy | Compute) is an Alberta-based deep-technology, critical minerals, and autonomous infrastructure enterprise operating under the corporate mark Λ Ξ V.',
    sectionAnchor: null,
  },
  '/l/architecture': {
    path: '/l/architecture',
    title: 'Deployment Models | LXV Inc. (Λ Ξ V)',
    description:
      'Explore modular Canadian bare-metal compute nodes and behind-the-meter infrastructure hubs engineered by LXV Inc. under the corporate mark Λ Ξ V.',
    sectionAnchor: 'features',
  },
  '/l/benchmarks': {
    path: '/l/benchmarks',
    title: 'Governance & Pilot Validation | LXV Inc. (Λ Ξ V)',
    description:
      'Phased 180-day multi-site pilot validation, Alberta regulatory alignment, and mutual-NDA technical diligence by LXV Inc.',
    sectionAnchor: 'proof',
  },
  '/l/lead-studio': {
    path: '/l/lead-studio',
    title: 'Executive Briefing & NDA Data Room | LXV Inc. (Λ Ξ V)',
    description:
      'Request an executive deep-technology infrastructure briefing with LXV Inc. (Λ Ξ V | Defense | Energy | Compute).',
    sectionAnchor: 'agent-studio',
  },
};

@Injectable({
  providedIn: 'root',
})
export class LandingRouteAndStateStore {
  private readonly doc = inject(DOCUMENT);
  private readonly req = inject(REQUEST, { optional: true });
  private readonly router = inject(Router, { optional: true });
  private readonly pendingTasks = inject(PendingTasks);

  readonly resumedFrame = signal<PartialResumeFrame | null>(this.readPartialResumeFrame());
  readonly currentPath = signal<LandingRoutePath>(this.resolveInitialPath());
  readonly billingCycle = signal<BillingCycle>('annual');
  readonly selectedTier = linkedSignal<BillingCycle, DeploymentTier>({
    source: this.billingCycle,
    computation: (_cycle, prev) => prev?.value ?? 'pro',
  });

  readonly activeDiscountPct = computed(
    () => this.resumedFrame()?.discountPct ?? (this.billingCycle() === 'annual' ? 20 : 0),
  );
  readonly activeMeta = computed(() => ROUTE_META_MAP[this.currentPath()]);
  readonly hydrationReady = signal(false);

  constructor() {
    afterNextRender({
      write: () => {
        this.hydrationReady.set(true);
      },
      read: () => {
        const win = this.doc.defaultView;
        win?.addEventListener(
          'popstate',
          () => {
            this.currentPath.set(normalizeLandingPath(this.doc.location?.pathname ?? '/'));
          },
          { passive: true },
        );
      },
    });
  }

  navigate(path: LandingRoutePath, event?: Event): void {
    event?.preventDefault();
    const normalized = normalizeLandingPath(path);
    this.currentPath.set(normalized);

    if (this.router) {
      void this.router.navigate([normalized]);
      return;
    }

    const win = this.doc.defaultView;
    if (win) {
      win.history.pushState(null, '', normalized);
    }

    const anchor = ROUTE_META_MAP[normalized].sectionAnchor;
    if (anchor) {
      const target = this.doc.getElementById(anchor);
      target?.scrollIntoView({ behavior: 'smooth' });
    } else if (win) {
      win.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  async runTrackedAsync<T>(task: () => Promise<T>): Promise<T> {
    let result!: T;
    await this.pendingTasks.run(async () => {
      result = await task();
    });
    return result;
  }

  private readPartialResumeFrame(): PartialResumeFrame | null {
    try {
      const stateEl = this.doc.getElementById?.('ng-state');
      const rawText = stateEl?.textContent;
      if (!rawText) return null;
      const parsed = JSON.parse(rawText) as {
        edge?: { partialResumeBin?: string };
        partialResumeBin?: string;
      };
      const bin = parsed.edge?.partialResumeBin ?? parsed.partialResumeBin;
      if (!bin) return null;
      return decodePartialResumeBinary(bin);
    } catch {
      return null;
    }
  }

  private resolveInitialPath(): LandingRoutePath {
    const resumed = this.resumedFrame();
    if (resumed) {
      return resumed.routePath;
    }
    if (this.req) {
      try {
        return normalizeLandingPath(new URL(this.req.url).pathname);
      } catch {
        return '/';
      }
    }
    return normalizeLandingPath(this.doc.location?.pathname ?? '/');
  }
}
