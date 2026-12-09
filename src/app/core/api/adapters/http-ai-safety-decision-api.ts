import { Injectable, inject } from '@angular/core';
import { BackendEndpoint } from '../backend-endpoint';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';
import { SessionBoundary } from '../../state/session/session-boundary';
import { AdminAuthApi } from './admin-auth-api';
import { ADMIN_ACCESS_TOKEN } from './http-admin-review-provider';
import { isNonEmptyUuid, isUtcTimestamp } from './api-field-validation';

export const AI_SAFETY_DECISIONS = [
  'Cleared',
  'ContentRemoved',
  'AccountRestricted',
  'Escalated',
] as const;
export type AiSafetyDecisionStatus = (typeof AI_SAFETY_DECISIONS)[number];

export interface AiSafetyDecisionRequest {
  readonly flagId: string;
  readonly moduleScope: ModuleScope;
  readonly decisionStatus: AiSafetyDecisionStatus;
  readonly expectedRevision: number;
  readonly decisionId: string;
}

export interface AiSafetyDecisionReceipt {
  readonly decisionStatus: AiSafetyDecisionStatus;
  readonly revision: number;
  readonly decidedAtUtc: string;
}

export type AiSafetyDecisionResult =
  | { readonly kind: 'verified'; readonly receipt: AiSafetyDecisionReceipt }
  | { readonly kind: 'denied' | 'not-found' | 'conflict' | 'unavailable' };

const denied = { kind: 'denied' } as const;
const unavailable = { kind: 'unavailable' } as const;
const decisions: readonly string[] = AI_SAFETY_DECISIONS;

@Injectable({ providedIn: 'root' })
export class HttpAiSafetyDecisionApi {
  private readonly endpoint = inject(BackendEndpoint);
  private readonly authApi = inject(AdminAuthApi);
  private readonly session = inject(SessionBoundary);
  private readonly token = inject(ADMIN_ACCESS_TOKEN);

  get enabled(): boolean {
    return this.endpoint.healthVerified && !!this.endpoint.apiBaseUrl &&
      this.endpoint.adminBrowserConfig?.aiSafetyReviewEnabled === true;
  }

  async record(request: AiSafetyDecisionRequest): Promise<AiSafetyDecisionResult> {
    if (!this.enabled) return unavailable;
    if (
      !isNonEmptyUuid(request.flagId) ||
      !isNonEmptyUuid(request.decisionId) ||
      !isModuleScope(request.moduleScope) ||
      !decisions.includes(request.decisionStatus) ||
      !Number.isSafeInteger(request.expectedRevision) ||
      request.expectedRevision < 1 ||
      request.expectedRevision >= Number.MAX_SAFE_INTEGER
    ) return denied;

    const token = this.token();
    const flagId = request.flagId.toLowerCase();
    const owner = this.session.state();
    const allowed = () => this.session.allows('safety.ai.review', request.moduleScope);
    if (!token || !allowed()) return denied;
    const stillCurrent = () => this.enabled && this.session.state() === owner &&
      this.token() === token && allowed();
    if (!stillCurrent()) return denied;

    const result = await this.authApi.reviewPost(
      `/api/v1/admin/ai-safety/flags/${flagId}/decisions`,
      token,
      {
        moduleScope: request.moduleScope,
        decisionId: request.decisionId,
        decisionStatus: request.decisionStatus,
        expectedRevision: request.expectedRevision,
      },
      request.decisionId,
    );
    if (!stillCurrent()) return denied;
    if (result.kind === 'denied') return denied;
    if (result.kind === 'not-found') return { kind: 'not-found' };
    if (result.kind === 'unavailable' && result.status === 409) return { kind: 'conflict' };
    if (result.kind !== 'verified') return unavailable;

    const body = result.value;
    const revision = request.expectedRevision + 1;
    const decidedAtUtc = body['decidedAtUtc'];
    if (
      typeof body['flagId'] !== 'string' || body['flagId'].toLowerCase() !== flagId ||
      body['moduleScope'] !== request.moduleScope ||
      body['decisionStatus'] !== request.decisionStatus ||
      body['decisionId'] !== request.decisionId ||
      body['revision'] !== revision ||
      !isUtcTimestamp(decidedAtUtc)
    ) return unavailable;

    const readback = await this.authApi.reviewGet(
      `/api/v1/admin/ai-safety/flags/${flagId}?moduleScope=${encodeURIComponent(request.moduleScope)}`,
      token,
    );
    if (!stillCurrent()) return denied;
    if (readback.kind === 'denied') return denied;
    if (readback.kind === 'not-found') return { kind: 'not-found' };
    if (readback.kind !== 'verified') return unavailable;
    const current = readback.value;
    if (
      typeof current['flagId'] !== 'string' || current['flagId'].toLowerCase() !== flagId ||
      current['moduleScope'] !== request.moduleScope ||
      current['decisionStatus'] !== request.decisionStatus ||
      current['decisionId'] !== request.decisionId ||
      current['revision'] !== revision ||
      current['decidedAtUtc'] !== decidedAtUtc
    ) return unavailable;

    return {
      kind: 'verified',
      receipt: Object.freeze({ decisionStatus: request.decisionStatus, revision, decidedAtUtc }),
    };
  }
}
