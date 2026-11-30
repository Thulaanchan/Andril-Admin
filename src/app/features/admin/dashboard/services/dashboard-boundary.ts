import {
  InjectionToken,
  Injectable,
  DestroyRef,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { ModuleScope, isModuleScope } from '../../../../core/models/module-scope/module-scope';
import { DashboardView } from '../models/dashboard-view';
export interface DashboardProvider {
  readonly available: boolean;
  load(): Promise<DashboardView>;
}
class UnavailableDashboardProvider implements DashboardProvider {
  readonly available = false;
  async load(): Promise<DashboardView> {
    return { status: 'unavailable' };
  }
}
export const DASHBOARD_PROVIDER = new InjectionToken<DashboardProvider>('Dashboard data provider', {
  providedIn: 'root',
  factory: () => new UnavailableDashboardProvider(),
});
export const DASHBOARD_REQUIREMENT = new InjectionToken<{
  readonly permission: string;
  readonly module?: ModuleScope;
} | null>('Verified dashboard permission requirement', { providedIn: 'root', factory: () => null });
function immutable<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(immutable);
    Object.freeze(value);
  }
  return value;
}
@Injectable({ providedIn: 'root' })
export class DashboardBoundary {
  private readonly session = inject(SessionBoundary);
  private readonly provider = inject(DASHBOARD_PROVIDER);
  private readonly requirement = inject(DASHBOARD_REQUIREMENT);
  private readonly current = signal<DashboardView>(Object.freeze({ status: 'unavailable' }));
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
  private allowed(): boolean {
    return (
      !!this.requirement &&
      (this.requirement.module === undefined || isModuleScope(this.requirement.module)) &&
      this.session.hasSession() &&
      this.session.allows(this.requirement.permission, this.requirement.module)
    );
  }
  clear(): void {
    this.generation++;
    this.current.set(Object.freeze({ status: 'unavailable' }));
  }
  async load(): Promise<void> {
    const epoch = ++this.generation;
    const session = this.session.state();
    if (!this.allowed()) {
      this.current.set(Object.freeze({ status: 'denied' }));
      return;
    }
    if (!this.provider.available) {
      this.current.set(Object.freeze({ status: 'unavailable' }));
      return;
    }
    this.current.set(Object.freeze({ status: 'loading' }));
    try {
      const view = await this.provider.load();
      if (epoch !== this.generation) return;
      if (this.session.state() !== session || !this.allowed()) {
        this.clear();
        return;
      }
      const copy = structuredClone(view);
      const scope = this.requirement?.module;
      if (scope && copy.data) {
        this.current.set(
          immutable({
            ...copy,
            data: {
              ...copy.data,
              stats: [],
              audit: [],
              modules: copy.data.modules.filter((item) => item.module === scope),
              series: copy.data.series.filter((item) => item.module === scope),
              reviews: copy.data.reviews.filter((item) => item.module === scope),
            },
          }),
        );
      } else this.current.set(immutable(copy));
    } catch {
      if (epoch === this.generation) this.current.set(Object.freeze({ status: 'unavailable' }));
    }
  }
}
