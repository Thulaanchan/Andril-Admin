import {
  DestroyRef,
  computed,
  Injectable,
  InjectionToken,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { SessionBoundary } from '../../state/session/session-boundary';
import { isModuleScope, ModuleScope } from '../../models/module-scope/module-scope';
import {
  ReviewView,
  minimizeReview,
} from '../../../shared/components/review-presentation/review-view';
// No endpoint, DTO or permission is inferred from a screen. Future adapters require verified contracts.
export interface AdminReviewRequest {
  readonly screen: string;
  readonly resourceId?: string;
  /** Explicit scope is supported only by the verified AD14 case-detail contract. */
  readonly moduleScope?: ModuleScope;
}
export interface AdminReviewRequirement {
  readonly permission: string;
  readonly module?: ModuleScope;
}
export interface AdminReviewProvider {
  readonly available: boolean;
  load(request: AdminReviewRequest): Promise<ReviewView>;
}
class UnavailableAdminReviewProvider implements AdminReviewProvider {
  readonly available = false;
  async load(): Promise<ReviewView> {
    return { status: 'unavailable' };
  }
}
export const ADMIN_REVIEW_PROVIDER = new InjectionToken<AdminReviewProvider>(
  'Admin review provider',
  { providedIn: 'root', factory: () => new UnavailableAdminReviewProvider() },
);
export const ADMIN_REVIEW_REQUIREMENTS = new InjectionToken<
  Readonly<Record<string, AdminReviewRequirement>>
>('Verified Admin review requirements', { providedIn: 'root', factory: () => Object.freeze({}) });
export const ADMIN_REVIEW_MINIMIZER = new InjectionToken<typeof minimizeReview>(
  'Admin review response minimizer',
  { providedIn: 'root', factory: () => minimizeReview },
);
@Injectable()
export class AdminReviewBoundary {
  private readonly minimize = inject(ADMIN_REVIEW_MINIMIZER);
  private readonly session = inject(SessionBoundary);
  private readonly provider = inject(ADMIN_REVIEW_PROVIDER);
  private readonly requirements = inject(ADMIN_REVIEW_REQUIREMENTS);
  private readonly unavailable: ReviewView = Object.freeze({ status: 'unavailable' });
  private readonly current = signal({ owner: this.session.state(), view: this.unavailable });
  readonly state = computed(() => {
    const { owner, view } = this.current();
    return owner === this.session.state() ? view : this.unavailable;
  });
  private generation = 0;
  constructor() {
    effect(() => {
      const next = this.session.state();
      untracked(() => {
        if (this.current().owner !== next) this.clear();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
    });
  }
  clear(): void {
    this.generation++;
    this.publish(this.unavailable);
  }
  private publish(view: ReviewView): void {
    this.current.set({ owner: this.session.state(), view });
  }
  async load(request: AdminReviewRequest): Promise<void> {
    const epoch = ++this.generation,
      session = this.session.state(),
      requirement = this.requirements[request.screen];
    const scope =
      request.screen === 'AD14'
        ? (request.moduleScope ?? requirement?.module)
        : requirement?.module;
    const invalidScopeOverride =
      request.moduleScope !== undefined &&
      (request.screen !== 'AD14' || !isModuleScope(request.moduleScope));
    const allowed = () =>
      !!requirement &&
      !invalidScopeOverride &&
      this.session.hasSession() &&
      this.session.allows(requirement.permission, scope);
    if (!allowed()) {
      this.publish(Object.freeze({ status: 'denied' }));
      return;
    }
    if (!this.provider.available) {
      this.publish(this.unavailable);
      return;
    }
    this.publish(Object.freeze({ status: 'loading' }));
    try {
      const view = await this.provider.load({ ...request });
      if (epoch !== this.generation) return;
      if (this.session.state() !== session || !allowed()) {
        this.clear();
        return;
      }
      if (
        view.status === 'ready' &&
        (view.data?.screen !== request.screen ||
          (request.resourceId && view.data?.resourceId !== request.resourceId))
      ) {
        this.publish(Object.freeze({ status: 'not-found' }));
        return;
      }
      // A global registration view is never authority to load module data or evidence.
      this.publish(this.minimize(view, scope ? [scope] : []));
    } catch {
      if (epoch !== this.generation) return;
      if (this.session.state() !== session || !allowed()) this.clear();
      else this.publish(Object.freeze({ status: 'error' }));
    }
  }
}
