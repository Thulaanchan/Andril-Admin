import { Injectable, inject } from '@angular/core';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';
import { AdminAuthApi } from './admin-auth-api';

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

export type ModerationActionResult =
  | { readonly kind: 'verified'; readonly value: Record<string, unknown> }
  | { readonly kind: 'denied' | 'not-found' | 'unavailable' };

@Injectable({ providedIn: 'root' })
export class HttpModerationActionsApi {
  private readonly authApi = inject(AdminAuthApi);

  async assignCase(
    caseId: string,
    payload: { moduleScope: ModuleScope; expectedRevision?: number },
    token: string,
  ): Promise<ModerationActionResult> {
    if (!uuid.test(caseId) || !isModuleScope(payload.moduleScope)) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      `/api/v1/moderation/cases/${caseId}/assign`,
      token,
      payload,
    );
  }

  async inspectEvidence(
    caseId: string,
    payload: { moduleScope: ModuleScope; expectedEvidenceRevision?: number },
    token: string,
  ): Promise<ModerationActionResult> {
    if (!uuid.test(caseId) || !isModuleScope(payload.moduleScope)) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      `/api/v1/moderation/cases/${caseId}/evidence`,
      token,
      payload,
    );
  }

  async recordCaseDecision(
    caseId: string,
    payload: {
      decisionId: string;
      moduleScope: ModuleScope;
      decisionKind: number;
      expectedRevision?: number;
    },
    token: string,
  ): Promise<ModerationActionResult> {
    if (
      !uuid.test(caseId) ||
      !uuid.test(payload.decisionId) ||
      !isModuleScope(payload.moduleScope) ||
      !Number.isSafeInteger(payload.decisionKind)
    ) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      `/api/v1/moderation/cases/${caseId}/decisions`,
      token,
      payload,
      payload.decisionId,
    );
  }

  async recordAiSafetyDecision(
    flagId: string,
    payload: { decisionId: string; moduleScope: ModuleScope; outcome: string },
    token: string,
  ): Promise<ModerationActionResult> {
    if (
      !uuid.test(flagId) ||
      !uuid.test(payload.decisionId) ||
      !isModuleScope(payload.moduleScope) ||
      !payload.outcome.trim()
    ) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      `/api/v1/admin/ai-safety/flags/${flagId}/decisions`,
      token,
      payload,
      payload.decisionId,
    );
  }
}
