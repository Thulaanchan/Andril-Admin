import { Injectable, inject } from '@angular/core';
import { AdminAuthApi } from './admin-auth-api';

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

export type MapModerationReviewAction = 1 | 2;

export type MapModerationResult =
  | { readonly kind: 'verified'; readonly value: Record<string, unknown> }
  | { readonly kind: 'denied' | 'not-found' | 'unavailable' };

@Injectable({ providedIn: 'root' })
export class HttpMapModerationApi {
  private readonly authApi = inject(AdminAuthApi);

  async getPendingContribution(
    attractionId: string,
    contributionId: string,
    token: string,
  ): Promise<MapModerationResult> {
    if (!uuid.test(attractionId) || !uuid.test(contributionId)) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewGet(
      `/api/v1/hobbies/map/moderation/attractions/${attractionId}/contributions/${contributionId}/pending`,
      token,
    );
  }

  async decideContribution(
    attractionId: string,
    contributionId: string,
    payload: {
      decisionId: string;
      action: MapModerationReviewAction;
      expectedRevision: number;
    },
    token: string,
  ): Promise<MapModerationResult> {
    if (
      !uuid.test(attractionId) ||
      !uuid.test(contributionId) ||
      !uuid.test(payload.decisionId) ||
      !Number.isSafeInteger(payload.expectedRevision) ||
      payload.expectedRevision < 0
    ) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      `/api/v1/hobbies/map/moderation/attractions/${attractionId}/contributions/${contributionId}/decide`,
      token,
      {
        decisionId: payload.decisionId,
        action: payload.action,
        expectedRevision: payload.expectedRevision,
      },
      payload.decisionId,
    );
  }

  async changeAttractionLifecycle(
    attractionId: string,
    payload: {
      requestId: string;
      isActive: boolean;
      expectedVersion: number;
    },
    token: string,
  ): Promise<MapModerationResult> {
    if (
      !uuid.test(attractionId) ||
      !uuid.test(payload.requestId) ||
      !Number.isSafeInteger(payload.expectedVersion) ||
      payload.expectedVersion < 0
    ) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      `/api/v1/hobbies/map/moderation/attractions/${attractionId}/lifecycle`,
      token,
      {
        requestId: payload.requestId,
        isActive: payload.isActive,
        expectedVersion: payload.expectedVersion,
      },
      payload.requestId,
    );
  }
}
