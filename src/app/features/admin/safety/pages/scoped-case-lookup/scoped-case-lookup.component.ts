import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { isNonEmptyUuid } from '../../../../../core/api/adapters/api-field-validation';
import { isModuleScope, ModuleScope } from '../../../../../core/models/module-scope/module-scope';
import {
  HttpModerationActionsApi,
  ModerationCaseSummary,
} from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';

type QueueState =
  | {
      readonly status: 'loading' | 'denied' | 'expired' | 'unavailable';
      readonly cases: readonly ModerationCaseSummary[];
    }
  | { readonly status: 'empty' | 'ready'; readonly cases: readonly ModerationCaseSummary[] };

@Component({
  selector: 'app-scoped-case-lookup',
  standalone: true,
  imports: [AdminShellComponent, RouterLink],
  templateUrl: './scoped-case-lookup.component.html',
  styleUrl: './scoped-case-lookup.component.scss',
})
export class ScopedCaseLookupComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly session = inject(SessionBoundary);
  private readonly moderationApi = inject(HttpModerationActionsApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly lifetime = inject(DestroyRef);
  private generation = 0;
  readonly queue = signal<QueueState>({ status: 'loading', cases: [] });
  readonly caseId = signal('');
  readonly moduleScope = computed<ModuleScope | null>(() => {
    const value = this.route.snapshot.data['moduleScope'];
    return isModuleScope(value) ? value : null;
  });
  readonly validCaseId = computed(() => isNonEmptyUuid(this.caseId().trim()));
  readonly moduleLabel = computed(() =>
    this.moduleScope() === 'learning'
      ? 'Learning'
      : this.moduleScope() === 'hobbies'
        ? 'Hobbies'
        : this.moduleScope() === 'social'
          ? 'Social'
          : 'Unavailable',
  );
  readonly availableModules = computed(() =>
    (['learning', 'hobbies', 'social'] as const)
      .filter(
        (scope) =>
          (scope !== 'social' || this.moderationApi.queueAvailable) &&
          this.session.allowsRoute(`moderation/cases/${scope}`) &&
          this.session.allows('moderation.case.read', scope),
      )
      .map((scope) => ({
        scope,
        label: scope === 'learning' ? 'Learning' : scope === 'hobbies' ? 'Hobbies' : 'Social',
      })),
  );

  constructor() {
    effect(() => {
      const scope = this.moduleScope();
      const state = this.session.state();
      untracked(() => {
        if (state.status === 'authenticated' && scope) void this.refreshQueue();
        else {
          this.generation++;
          this.queue.set({
            status: state.status === 'expired' ? 'expired' : 'denied',
            cases: [],
          });
        }
      });
    });
    this.lifetime.onDestroy(() => this.generation++);
  }

  async refreshQueue(): Promise<void> {
    const scope = this.moduleScope();
    const session = this.session.state();
    const token = this.accessToken();
    const epoch = ++this.generation;
    if (!this.moderationApi.queueAvailable) {
      this.queue.set({ status: 'unavailable', cases: [] });
      return;
    }
    if (
      !scope ||
      !token ||
      !this.session.hasSession() ||
      !this.session.allows('moderation.case.read', scope)
    ) {
      this.queue.set({ status: session.status === 'expired' ? 'expired' : 'denied', cases: [] });
      return;
    }
    this.queue.set({ status: 'loading', cases: [] });
    const isActive = () => !this.lifetime.destroyed && epoch === this.generation;
    const canRelease = () =>
      this.session.state() === session &&
      this.accessToken() === token &&
      this.session.hasSession() &&
      this.session.allows('moderation.case.read', scope);
    const deny = () =>
      this.queue.set({
        status: this.session.state().status === 'expired' ? 'expired' : 'denied',
        cases: [],
      });
    try {
      const current = await this.session.revalidate();
      if (!isActive()) return;
      if (!current || !canRelease()) {
        deny();
        return;
      }
      const result = await this.moderationApi.listCases(scope, token);
      if (!isActive()) return;
      const verified = result.kind !== 'verified' || (await this.session.revalidate());
      if (!isActive()) return;
      if (!verified || !canRelease()) {
        deny();
        return;
      }
      if (result.kind === 'verified') {
        this.queue.set({ status: result.value.length ? 'ready' : 'empty', cases: result.value });
      } else {
        this.queue.set({
          status:
            result.kind === 'denied'
              ? this.session.state().status === 'expired'
                ? 'expired'
                : 'denied'
              : 'unavailable',
          cases: [],
        });
      }
    } catch {
      if (!this.lifetime.destroyed && epoch === this.generation)
        this.queue.set({ status: 'unavailable', cases: [] });
    }
  }

  canOpenCase(): boolean {
    const scope = this.moduleScope();
    return (
      !!scope &&
      (scope !== 'social' || this.moderationApi.queueAvailable) &&
      this.session.allows('moderation.case.read', scope) &&
      this.session.allowsRoute(`moderation/cases/${scope}/:id`)
    );
  }

  openQueuedCase(item: ModerationCaseSummary): void {
    const scope = this.moduleScope();
    if (!scope || item.moduleScope !== scope || !this.canOpenCase()) return;
    void this.router.navigate([`/moderation/cases/${scope}`, item.caseId]);
  }

  async openCase(event?: Event): Promise<boolean> {
    event?.preventDefault();
    const module = this.moduleScope();
    const caseId = this.caseId().trim().toLowerCase();
    if (!module || !this.canOpenCase() || !isNonEmptyUuid(caseId)) return false;
    return this.router.navigate([`/moderation/cases/${module}`, caseId]);
  }
}
