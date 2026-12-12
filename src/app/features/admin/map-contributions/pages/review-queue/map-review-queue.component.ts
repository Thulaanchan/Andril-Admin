import { MAP_REVIEW_POLICY } from '../../models/map-review-policy';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import {
  HttpMapModerationApi,
  MapModerationReviewAction,
} from '../../../../../core/api/adapters/http-map-moderation-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { isNonEmptyUuid } from '../../../../../core/api/adapters/api-field-validation';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

interface PendingContribution {
  attractionId: string;
  contributionId: string;
  revision: number;
}

interface DecisionAttempt {
  readonly decisionId: string;
  readonly action: MapModerationReviewAction;
  readonly expectedRevision: number;
  readonly status: 'submitting' | 'unconfirmed' | 'settled';
}

type ActionState = 'idle' | 'invalid' | 'loading' | 'ready' | 'submitting' | 'applied' |
  'denied' | 'not-found' | 'conflict' | 'ineligible' | 'unavailable';

@Component({
  selector: 'app-map-review-queue',
  standalone: true,
  imports: [
    AdminShellComponent,
    ModalComponent,
    EmptyStateComponent,
    LoadingSkeletonComponent,
    PaginationComponent,
  ],
  templateUrl: './map-review-queue.component.html',
  styleUrl: './map-review-queue.component.scss',
})
export class MapReviewQueueComponent extends ReviewPresentation {
  private readonly lifetime = inject(DestroyRef);
  private readonly mapModerationApi = inject(HttpMapModerationApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly sessionBoundary = inject(SessionBoundary);

  readonly policy = MAP_REVIEW_POLICY;
  override readonly requiredModule = 'hobbies' as const;
  readonly selectedAttractionId = signal('');
  readonly selectedContributionId = signal('');
  readonly validAttractionId = computed(() => isNonEmptyUuid(this.selectedAttractionId().trim()));
  readonly validContributionId = computed(() => isNonEmptyUuid(this.selectedContributionId().trim()));
  readonly selectedAction = signal<MapModerationReviewAction>(1);
  private readonly result = signal<{
    owner: AuthState;
    status: ActionState;
    pending?: PendingContribution;
  } | null>(null);
  private readonly confirmation = signal<MapModerationReviewAction | null>(null);
  private readonly attempts = new WeakMap<AuthState, Map<string, DecisionAttempt>>();
  readonly actionStatus = computed(() => {
    const result = this.result();
    return result?.owner === this.sessionBoundary.state() ? result.status : 'idle';
  });
  readonly pending = computed(() => {
    const result = this.result();
    if (!result || result.owner !== this.sessionBoundary.state() || !this.canModerateMap()) return undefined;
    const pending = result.pending;
    return pending?.attractionId === this.selectedAttractionId().trim().toLowerCase() &&
      pending.contributionId === this.selectedContributionId().trim().toLowerCase() ? pending : undefined;
  });
  readonly confirmedAction = computed(() => this.pending() ? this.confirmation() : null);
  readonly busy = computed(() => this.actionStatus() === 'loading' || this.actionStatus() === 'submitting');

  constructor() {
    super();
    this.pageSize.set(6);
    this.selectedTab.set('Pending Review');
  }

  canModerateMap(): boolean {
    return !!this.authorizedToken();
  }

  clearPending(): void {
    this.result.set(null);
    this.confirmation.set(null);
  }

  openDecisionConfirmation(): void {
    if (this.canReviewDecision())
      this.confirmation.set(this.selectedAction());
  }

  canReviewDecision(): boolean {
    return this.actionStatus() === 'ready' && this.canSubmit(this.pending(), this.selectedAction());
  }

  closeDecisionConfirmation(): void {
    this.confirmation.set(null);
  }

  async inspectSelectedContribution(): Promise<void> {
    if (this.busy()) return;
    const owner = this.sessionBoundary.state();
    const token = this.authorizedToken();
    const attractionId = this.selectedAttractionId().trim().toLowerCase();
    const contributionId = this.selectedContributionId().trim().toLowerCase();
    this.confirmation.set(null);
    if (!token) { this.result.set({ owner, status: 'denied' }); return; }
    if (!isNonEmptyUuid(attractionId) || !isNonEmptyUuid(contributionId)) {
      this.result.set({ owner, status: 'invalid' });
      return;
    }

    const operation = { owner, status: 'loading' } as const;
    this.result.set(operation);
    try {
      const response = await this.mapModerationApi.getPendingContribution(attractionId, contributionId, token);
      if (!this.isCurrent(operation, token)) return;
      if (response.kind !== 'verified') {
        this.result.set({ owner, status: response.kind });
        return;
      }
      const { scope, isPending, revision } = response.value;
      if (scope.attractionId !== attractionId || scope.contributionId !== contributionId || !isPending) {
        this.result.set({ owner, status: 'unavailable' });
        return;
      }
      if (!(await this.sessionBoundary.revalidate()) || !this.isCurrent(operation, token)) return;
      this.result.set({ owner, status: 'ready', pending: { attractionId, contributionId, revision } });
    } catch {
      if (this.isCurrent(operation, token)) this.result.set({ owner, status: 'unavailable' });
    } finally {
      this.finishUnconfirmed(operation, token);
    }
  }

  async submitContributionDecision(): Promise<void> {
    const pending = this.pending();
    const action = this.confirmedAction();
    const owner = this.sessionBoundary.state();
    const token = this.authorizedToken();
    if (!pending || !action || !token || this.actionStatus() !== 'ready' || !this.canSubmit(pending, action)) return;
    const operation = { owner, status: 'submitting' } as const;
    this.result.set(operation);
    this.confirmation.set(null);
    try {
      if (!(await this.sessionBoundary.revalidate()) || !this.isCurrent(operation, token)) return;
      const key = this.contributionKey(pending);
      const attempts = this.attempts.get(owner) ?? new Map<string, DecisionAttempt>();
      const previous = attempts.get(key);
      const command = {
        decisionId: previous?.expectedRevision === pending.revision ? previous.decisionId : crypto.randomUUID(),
        action,
        expectedRevision: pending.revision,
      };
      attempts.set(key, { ...command, status: 'submitting' });
      this.attempts.set(owner, attempts);
      const response = await this.mapModerationApi.decideContribution(
        pending.attractionId, pending.contributionId, command, token,
      ).catch(() => ({ kind: 'unavailable' as const }));
      // A retry of an uncertain write uses the original idempotency key for this revision and action.
      if (response.kind === 'verified' || response.kind === 'conflict')
        attempts.set(key, { ...command, status: 'settled' });
      else if (response.kind === 'ineligible') attempts.delete(key);
      else attempts.set(key, { ...command, status: 'unconfirmed' });
      if (!this.isCurrent(operation, token)) return;
      if (response.kind === 'verified' &&
          (!(await this.sessionBoundary.revalidate()) || !this.isCurrent(operation, token))) return;
      this.result.set({ owner, status: response.kind === 'verified' ? 'applied' : response.kind });
    } catch {
      if (this.isCurrent(operation, token)) this.result.set({ owner, status: 'unavailable' });
    } finally {
      this.finishUnconfirmed(operation, token);
    }
  }

  private contributionKey(record: PendingContribution): string {
    return `${record.attractionId}/${record.contributionId}`;
  }

  private canSubmit(record: PendingContribution | undefined, action: MapModerationReviewAction): boolean {
    if (!record || (action !== 1 && action !== 2)) return false;
    const attempt = this.attempts.get(this.sessionBoundary.state())?.get(this.contributionKey(record));
    return !attempt || (attempt.status !== 'submitting' && (
      record.revision > attempt.expectedRevision ||
      (record.revision === attempt.expectedRevision && attempt.status === 'unconfirmed' && action === attempt.action)
    ));
  }

  private finishUnconfirmed(operation: { readonly owner: AuthState }, token: string): void {
    if (!this.lifetime.destroyed && this.result() === operation)
      this.result.set(this.isCurrent(operation, token) ? { owner: operation.owner, status: 'unavailable' } : null);
  }

  private isCurrent(operation: { readonly owner: AuthState }, token: string): boolean {
    return !this.lifetime.destroyed && this.result() === operation &&
      this.sessionBoundary.state() === operation.owner && this.authorizedToken() === token;
  }

  private authorizedToken(): string | null {
    return this.sessionBoundary.hasSession() &&
      this.sessionBoundary.allows('hobbies.map.moderation', 'hobbies') ? this.accessToken() : null;
  }
}
