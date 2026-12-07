import { MAP_REVIEW_POLICY } from '../../models/map-review-policy';
import { Component, inject, signal } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import { PaginationComponent } from '../../../../../shared/components/pagination/pagination.component';
import {
  HttpMapModerationApi,
  MapModerationResult,
  MapModerationReviewAction,
} from '../../../../../core/api/adapters/http-map-moderation-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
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
  readonly actionStatus = signal<
    'idle' | 'submitting' | 'verified' | 'denied' | 'not-found' | 'unavailable'
  >('idle');
  readonly selectedAttractionId = signal('');
  readonly selectedContributionId = signal('');
  readonly selectedAction = signal<MapModerationReviewAction>(1);
  readonly selectedAttractionActive = signal<boolean>(true);

  canModerateMap(): boolean {
    return !!this.authorizedToken();
  }

  async toggleAttractionLifecycle(): Promise<MapModerationResult> {
    const token = this.authorizedToken();
    if (!token) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    this.actionStatus.set('submitting');
    const res = await this.mapModerationApi.changeAttractionLifecycle(
      this.selectedAttractionId().trim(),
      {
        requestId: crypto.randomUUID(),
        isActive: this.selectedAttractionActive(),
        expectedVersion: 1,
      },
      token,
    );
    this.actionStatus.set(res.kind);
    return res;
  }

  async inspectSelectedContribution(): Promise<MapModerationResult> {
    return this.loadPendingContribution(
      this.selectedAttractionId().trim(),
      this.selectedContributionId().trim(),
    );
  }

  async submitContributionDecision(): Promise<MapModerationResult> {
    return this.decideContribution(
      this.selectedAttractionId().trim(),
      this.selectedContributionId().trim(),
      {
        decisionId: crypto.randomUUID(),
        action: this.selectedAction(),
        expectedRevision: 1,
      },
    );
  }

  constructor() {
    super();
    this.pageSize.set(6);
  }

  private authorizedToken(): string | null {
    if (
      !this.sessionBoundary.hasSession() ||
      !this.sessionBoundary.allows('hobbies.map.moderation', 'hobbies')
    ) {
      return null;
    }
    return this.accessToken();
  }

  async loadPendingContribution(
    attractionId: string,
    contributionId: string,
  ): Promise<MapModerationResult> {
    const token = this.authorizedToken();
    if (!token) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    this.actionStatus.set('submitting');
    const res = await this.mapModerationApi.getPendingContribution(
      attractionId,
      contributionId,
      token,
    );
    this.actionStatus.set(res.kind);
    return res;
  }

  async decideContribution(
    attractionId: string,
    contributionId: string,
    payload: {
      decisionId: string;
      action: MapModerationReviewAction;
      expectedRevision: number;
    },
  ): Promise<MapModerationResult> {
    const token = this.authorizedToken();
    if (!token) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    this.actionStatus.set('submitting');
    const res = await this.mapModerationApi.decideContribution(
      attractionId,
      contributionId,
      payload,
      token,
    );
    this.actionStatus.set(res.kind);
    return res;
  }
}
