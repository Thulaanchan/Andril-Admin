import { MAP_REVIEW_POLICY } from '../../models/map-review-policy';
import { Component, computed, inject, signal } from '@angular/core';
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
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
const guid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const emptyGuid = '00000000-0000-0000-0000-000000000000';

interface PendingContribution {
  attractionId: string;
  contributionId: string;
  revision: number;
}

type ActionState = 'idle' | 'loading' | 'ready' | 'submitting' | 'applied' |
  'denied' | 'not-found' | 'unavailable';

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
  private readonly mapModerationApi = inject(HttpMapModerationApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly sessionBoundary = inject(SessionBoundary);

  readonly policy = MAP_REVIEW_POLICY;
  override readonly requiredModule = 'hobbies' as const;
  readonly selectedAttractionId = signal('');
  readonly selectedContributionId = signal('');
  readonly selectedAction = signal<MapModerationReviewAction>(1);
  private readonly result = signal<{
    owner: AuthState;
    status: ActionState;
    pending?: PendingContribution;
  } | null>(null);
  private readonly confirmation = signal<MapModerationReviewAction | null>(null);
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
  }

  canModerateMap(): boolean {
    return !!this.authorizedToken();
  }

  clearPending(): void {
    this.result.set(null);
    this.confirmation.set(null);
  }

  openDecisionConfirmation(): void {
    if (this.pending() && this.actionStatus() === 'ready')
      this.confirmation.set(this.selectedAction());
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
    if (![attractionId, contributionId].every((id) => guid.test(id) && id !== emptyGuid)) {
      this.result.set({ owner, status: 'not-found' });
      return;
    }

    this.result.set({ owner, status: 'loading' });
    try {
      const response = await this.mapModerationApi.getPendingContribution(attractionId, contributionId, token);
      if (!this.isCurrent(owner, token, 'loading')) return;
      if (response.kind !== 'verified') {
        this.result.set({ owner, status: response.kind });
        return;
      }
      const { scope, isPending, revision } = response.value;
      if (!scope || typeof scope !== 'object' || Array.isArray(scope) ||
          !('attractionId' in scope) || scope.attractionId !== attractionId ||
          !('contributionId' in scope) || scope.contributionId !== contributionId ||
          isPending !== true || typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) {
        this.result.set({ owner, status: 'unavailable' });
        return;
      }
      this.result.set({ owner, status: 'ready', pending: { attractionId, contributionId, revision } });
    } catch {
      if (this.isCurrent(owner, token, 'loading')) this.result.set({ owner, status: 'unavailable' });
    }
  }

  async submitContributionDecision(): Promise<void> {
    const pending = this.pending();
    const action = this.confirmedAction();
    const owner = this.sessionBoundary.state();
    const token = this.authorizedToken();
    if (!pending || !action || !token || this.actionStatus() !== 'ready') return;
    this.result.set({ owner, status: 'submitting' });
    this.confirmation.set(null);
    try {
      const response = await this.mapModerationApi.decideContribution(
        pending.attractionId, pending.contributionId,
        { decisionId: crypto.randomUUID(), action, expectedRevision: pending.revision },
        token,
      );
      if (!this.isCurrent(owner, token, 'submitting')) return;
      this.result.set({ owner, status: response.kind === 'verified'
        ? (response.value['outcome'] === 'Applied' || response.value['outcome'] === 'Replay'
          ? 'applied' : 'unavailable')
        : response.kind });
    } catch {
      if (this.isCurrent(owner, token, 'submitting')) this.result.set({ owner, status: 'unavailable' });
    }
  }

  private isCurrent(owner: AuthState, token: string, status: ActionState): boolean {
    return this.sessionBoundary.state() === owner && this.authorizedToken() === token && this.actionStatus() === status;
  }

  private authorizedToken(): string | null {
    return this.sessionBoundary.hasSession() &&
      this.sessionBoundary.allows('hobbies.map.moderation', 'hobbies') ? this.accessToken() : null;
  }
}
