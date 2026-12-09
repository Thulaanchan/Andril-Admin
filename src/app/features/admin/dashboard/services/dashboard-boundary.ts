import {
  InjectionToken,
  Injectable,
  DestroyRef,
  computed,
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
  private readonly unavailable: DashboardView = Object.freeze({ status: 'unavailable' });
  private readonly expired: DashboardView = Object.freeze({ status: 'expired' });
  private readonly current = signal<{
    owner: ReturnType<SessionBoundary['state']>;
    view: DashboardView;
  }>({
    owner: this.session.state(),
    view: Object.freeze({ status: 'initial' }),
  });
  readonly state = computed(() => {
    const session = this.session.state();
    if (session.status === 'expired') return this.expired;
    const { owner, view } = this.current();
    return owner === session ? view : this.unavailable;
  });
  readonly canRefresh = computed(() => {
    const session = this.session.state();
    return (
      session.status === 'authenticated' &&
      (!session.session || session.session.expiresAt > Date.now()) &&
      this.state().status !== 'loading' &&
      this.allowed()
    );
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
    this.publish(this.unavailable);
  }
  private publish(view: DashboardView): void {
    this.current.set({ owner: this.session.state(), view });
  }
  async refresh(): Promise<void> {
    if (this.canRefresh()) await this.load();
  }
  async load(): Promise<void> {
    const epoch = ++this.generation;
    const session = this.session.state();
    if (!this.allowed()) {
      this.publish(Object.freeze({ status: 'denied' }));
      return;
    }
    if (!this.provider.available) {
      this.publish(Object.freeze({ status: 'unavailable' }));
      return;
    }
    this.publish(Object.freeze({ status: 'loading' }));
    try {
      const view = await this.provider.load();
      if (epoch !== this.generation) return;
      if (this.session.state() !== session || !this.allowed()) {
        this.clear();
        return;
      }
      const copy = structuredClone(view);
      const scope = this.requirement?.module;
      if (scope && copy.readiness) {
        this.publish(this.unavailable);
      } else if (scope && copy.data) {
        this.publish(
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
      } else this.publish(immutable(copy));
    } catch {
      if (epoch !== this.generation) return;
      if (this.session.state() !== session || !this.allowed()) this.clear();
      else this.publish(this.unavailable);
    }
  }
}
