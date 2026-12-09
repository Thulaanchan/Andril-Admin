import { Router } from '@angular/router';
import {
  computed,
  Directive,
  effect,
  input,
  signal,
  untracked,
  inject,
  output,
} from '@angular/core';
import { ModuleScope } from '../../../core/models/module-scope/module-scope';
import { ReviewRow, ReviewView, minimizeReview } from './review-view';
@Directive()
export abstract class ReviewPresentation {
  private readonly router = inject(Router, { optional: true });
  readonly navigationRequested = output<{ path: string; resourceId: string }>();
  navigateTo(path: string, id: string): void {
    if (
      ![
        '/groups/classrooms',
        '/groups/clubs',
        '/groups/zones',
        '/map-contributions',
        '/reports',
        '/ai-safety',
      ].includes(path) ||
      !this.resourceMatches() ||
      !this.filteredRows().some((row) => row.id === id)
    )
      return;
    this.navigationRequested.emit({ path, resourceId: id });
    if (path === '/reports' || path === '/ai-safety') void this.router?.navigate([path, id]);
    else void this.router?.navigate([path], { queryParams: { case: id } });
  }
  readonly requiredModule: ModuleScope | null = null;
  readonly view = input<ReviewView>({ status: 'unavailable' });
  readonly resourceId = input<string | null>(null);
  readonly query = signal('');
  readonly moduleFilter = signal('');
  readonly filters = signal<Record<string, string>>({});
  readonly page = signal(1);
  readonly pageSize = signal(5);
  readonly selectedTab = signal('');
  readonly reviewOpen = signal(false);
  readonly reviewHeading = signal('Review unavailable');
  readonly reviewResource = signal('');
  readonly reviewLayout = computed((): 'dialog' | 'drawer' =>
    /View Details|Inspect|Configure|Preview/i.test(this.reviewHeading()) ? 'drawer' : 'dialog',
  );
  readonly minimized = computed(() =>
    minimizeReview(this.view(), this.view().data?.authorizedModules ?? []),
  );
  constructor() {
    effect(() => {
      this.view();
      this.resourceId();
      untracked(() => {
        this.reviewOpen.set(false);
        this.reviewResource.set('');
        this.reviewHeading.set('Review unavailable');
      });
    });
  }
  resourceMatches(): boolean {
    const id = this.resourceId();
    if (this.view().status === 'ready' && this.minimized().status !== 'ready') return false;
    if (
      this.view().status === 'ready' &&
      this.requiredModule &&
      !this.moduleAllowed(this.requiredModule)
    )
      return false;
    return this.view().status !== 'ready' || !id || this.minimized().data?.resourceId === id;
  }
  caseModuleLabel(): string {
    const module = this.minimized().data?.resourceModule;
    return module
      ? ({ learning: 'Learning', hobbies: 'Hobbies', social: 'Social (18+ opt-in)' } as const)[
          module
        ]
      : 'Unavailable';
  }
  stateMessage(): string {
    if (this.view().status === 'ready' && this.minimized().status === 'denied')
      return 'Administrative access denied';
    if (
      this.view().status === 'ready' &&
      this.requiredModule &&
      !this.moduleAllowed(this.requiredModule)
    )
      return 'Administrative access denied';
    if (!this.resourceMatches()) return 'Resource not found';
    return (
      {
        ready: 'Authorized presentation · administrative actions unavailable',
        loading: 'Loading records',
        empty: 'No records available',
        unavailable: 'Admin service unavailable',
        denied: 'Administrative access denied',
        error: 'Unable to load records',
        'not-found': 'Resource not found',
        'invalid-input': 'Invalid lookup identifier',
        'invalid-response': 'Invalid service response',
      } as const
    )[this.view().status];
  }
  text(key: string, row?: ReviewRow): string {
    if (!this.resourceMatches()) return 'Unavailable';
    const field = (row?.fields ?? this.minimized().data?.fields)?.[key];
    return field && !field.restricted && (!field.module || this.moduleAllowed(field.module))
      ? field.value
      : 'Unavailable';
  }
  iconText(key: string, row?: ReviewRow): string {
    const value = this.text(key, row).trim();
    return !value || value === 'Unavailable' ? '—' : value;
  }
  moduleAllowed(module: ModuleScope): boolean {
    return this.minimized().data?.authorizedModules.includes(module) ?? false;
  }
  readonly filteredRows = computed(() => {
    if (!this.resourceMatches()) return [];
    const q = this.query().trim().toLocaleLowerCase(),
      m = this.moduleFilter();
    return (this.minimized().data?.rows ?? []).filter(
      (r) =>
        (!m || r.module === m) &&
        (!this.selectedTab() ||
          /^All |Account Overview|Module Entitlements/.test(this.selectedTab()) ||
          !r.categories ||
          r.categories.includes(
            this.selectedTab()
              .replace(/\s*\(18\+\)/g, '')
              .trim(),
          )) &&
        Object.entries(this.filters()).every(
          ([key, value]) => !value || r.filters?.[key]?.includes(value),
        ) &&
        (!q || Object.values(r.fields).some((f) => f.value.toLocaleLowerCase().includes(q))),
    );
  });
  readonly visibleRows = computed(() =>
    this.filteredRows().slice(
      (Math.min(this.page(), Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize()))) -
        1) *
        this.pageSize(),
      Math.min(this.page(), Math.max(1, Math.ceil(this.filteredRows().length / this.pageSize()))) *
        this.pageSize(),
    ),
  );
  setQuery(value: string): void {
    this.query.set(value);
    this.page.set(1);
  }
  setModule(value: string): void {
    this.moduleFilter.set(value);
    this.page.set(1);
  }
  setFilter(key: string, value: string): void {
    this.filters.update((f) => ({ ...f, [key]: value }));
    this.page.set(1);
  }
  resetFilters(): void {
    this.filters.set({});
    this.query.set('');
    this.moduleFilter.set('');
    this.page.set(1);
  }
  openReview(label: string, id = ''): void {
    if (this.view().status !== 'ready' || !this.resourceMatches()) return;
    this.reviewHeading.set(label);
    this.reviewResource.set(id);
    this.reviewOpen.set(true);
  }
}
