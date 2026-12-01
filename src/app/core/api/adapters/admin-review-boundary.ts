import {
  DestroyRef,
  Injectable,
  InjectionToken,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { SessionBoundary } from '../../state/session/session-boundary';
import { ModuleScope } from '../../models/module-scope/module-scope';
import {
  ReviewView,
  minimizeReview,
} from '../../../shared/components/review-presentation/review-view';
// No endpoint, DTO or permission is inferred from a screen. Future adapters require verified contracts.
export interface AdminReviewRequest {
  readonly screen: string;
  readonly resourceId?: string;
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
@Injectable()
export class AdminReviewBoundary {
  private readonly session = inject(SessionBoundary);
  private readonly provider = inject(ADMIN_REVIEW_PROVIDER);
  private readonly requirements = inject(ADMIN_REVIEW_REQUIREMENTS);
  private readonly current = signal<ReviewView>(Object.freeze({ status: 'unavailable' }));
  readonly state = this.current.asReadonly();
  private generation = 0;
  constructor() {
    effect(() => {
      this.session.state();
      untracked(() => this.clear());
    });
    inject(DestroyRef).onDestroy(() => {
      this.generation++;
    });
  }
  clear(): void {
    this.generation++;
    this.current.set(Object.freeze({ status: 'unavailable' }));
  }
  async load(request: AdminReviewRequest): Promise<void> {
    const epoch = ++this.generation,
      session = this.session.state(),
      requirement = this.requirements[request.screen];
    const allowed = () =>
      !!requirement &&
      this.session.hasSession() &&
      this.session.allows(requirement.permission, requirement.module);
    if (!allowed()) {
      this.current.set(Object.freeze({ status: 'denied' }));
      return;
    }
    if (!this.provider.available) {
      this.current.set(Object.freeze({ status: 'unavailable' }));
      return;
    }
    this.current.set(Object.freeze({ status: 'loading' }));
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
        this.current.set(Object.freeze({ status: 'not-found' }));
        return;
      }
      // A global registration view is never authority to load module data or evidence.
      this.current.set(minimizeReview(view, requirement.module ? [requirement.module] : []));
    } catch {
      if (epoch === this.generation) this.current.set(Object.freeze({ status: 'error' }));
    }
  }
}
