import { Injectable, inject } from '@angular/core';
import { AdminAuthApi } from './admin-auth-api';
import { isNonEmptyUuid } from './api-field-validation';

export type MapModerationReviewAction = 1 | 2;

export type MapModerationResult<T = Record<string, unknown>> =
  | { readonly kind: 'verified'; readonly value: T }
  | { readonly kind: 'denied' | 'not-found' | 'unavailable' };

export interface MapPendingContribution {
  readonly scope: { readonly attractionId: string; readonly contributionId: string };
  readonly revision: number;
  readonly isPending: true;
}

type MapDecisionResult =
  | MapModerationResult<{ readonly outcome: 'Applied' | 'Replay' }>
  | { readonly kind: 'conflict' | 'ineligible' };

@Injectable({ providedIn: 'root' })
export class HttpMapModerationApi {
  private readonly authApi = inject(AdminAuthApi);

  async getPendingContribution(
    attractionId: string,
    contributionId: string,
    token: string,
  ): Promise<MapModerationResult<MapPendingContribution>> {
    if (!isNonEmptyUuid(attractionId) || !isNonEmptyUuid(contributionId)) {
      return { kind: 'denied' };
    }
    const scope = { attractionId: attractionId.toLowerCase(), contributionId: contributionId.toLowerCase() };
    const result = await this.authApi.reviewGet(
      `/api/v1/hobbies/map/moderation/attractions/${scope.attractionId}/contributions/${scope.contributionId}/pending`,
      token,
    );
    if (result.kind !== 'verified') return { kind: result.kind };
    const { scope: returned, revision, isPending } = result.value;
    if (!returned || typeof returned !== 'object' || Array.isArray(returned) ||
        !('attractionId' in returned) || returned.attractionId !== scope.attractionId ||
        !('contributionId' in returned) || returned.contributionId !== scope.contributionId ||
        isPending !== true || typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 0) {
      return { kind: 'unavailable' };
    }
    return { kind: 'verified', value: { scope, revision, isPending } };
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
  ): Promise<MapDecisionResult> {
    if (
      !isNonEmptyUuid(attractionId) ||
      !isNonEmptyUuid(contributionId) ||
      !isNonEmptyUuid(payload.decisionId) ||
      (payload.action !== 1 && payload.action !== 2) ||
      !Number.isSafeInteger(payload.expectedRevision) ||
      payload.expectedRevision < 0
    ) {
      return { kind: 'denied' };
    }
    const result = await this.authApi.reviewPost(
      `/api/v1/hobbies/map/moderation/attractions/${attractionId}/contributions/${contributionId}/decide`,
      token,
      {
        decisionId: payload.decisionId,
        action: payload.action,
        expectedRevision: payload.expectedRevision,
      },
      payload.decisionId,
    );
    if (result.kind === 'unavailable' && result.status === 409) return { kind: 'conflict' };
    if (result.kind === 'unavailable' && result.status === 422) return { kind: 'ineligible' };
    if (result.kind !== 'verified') return { kind: result.kind };

    const outcome = result.value['outcome'];
    return outcome === 'Applied' || outcome === 'Replay'
      ? { kind: 'verified', value: { outcome } }
      : { kind: 'unavailable' };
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
      !isNonEmptyUuid(attractionId) ||
      !isNonEmptyUuid(payload.requestId) ||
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
