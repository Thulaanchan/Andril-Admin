import { Injectable, inject } from '@angular/core';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';
import { AdminAuthApi } from './admin-auth-api';
import { BackendEndpoint } from '../backend-endpoint';
import {
  isNonEmptyUuid as isModerationId,
  isUtcTimestamp as isCaseDecisionTime,
} from './api-field-validation';

export { isModerationId, isCaseDecisionTime };

export const caseDecisionKinds = {
  1: 'NoViolation',
  2: 'ContentRemoved',
  3: 'AccountRestricted',
  4: 'Escalated',
} as const;

export type CaseDecisionKind = keyof typeof caseDecisionKinds;
export type CaseDecisionName = (typeof caseDecisionKinds)[CaseDecisionKind];

export function isCaseDecisionName(value: unknown): value is CaseDecisionName {
  return Object.values(caseDecisionKinds).some((name) => name === value);
}

export function isCaseDecision(value: number): value is CaseDecisionKind {
  return Number.isInteger(value) && Object.hasOwn(caseDecisionKinds, value);
}

export function isModerationRevision(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export interface CaseReference {
  readonly caseId: string;
  readonly moduleScope: ModuleScope;
}

export interface ModerationCaseSummary extends CaseReference {
  readonly sourceReportId: string;
  readonly state: 'Open' | 'Assigned' | 'Decided' | 'Closed';
  readonly caseRevision: number;
  readonly assignmentRevision: number;
  readonly evidenceRevision: number;
  readonly assignedReviewerAccountId: string | null;
  readonly decisionKind: CaseDecisionName | null;
  readonly decidedAtUtc: string | null;
}

export interface CaseAssignmentRequest {
  readonly assigneeReviewerAccountId: string;
  readonly expectedCaseRevision: number;
  readonly expectedAssignmentRevision: number;
}

export interface CaseAssignmentReceipt {
  readonly caseId: string;
  readonly caseRevision: number;
  readonly assignmentRevision: number;
}

export interface CaseDecisionRequest {
  readonly decisionId: string;
  readonly decisionKind: CaseDecisionKind;
  readonly expectedCaseRevision: number;
  readonly expectedAssignmentRevision: number;
  readonly expectedEvidenceRevision: number;
}

export interface CaseDecisionReceipt {
  readonly caseId: string;
  readonly moduleScope: ModuleScope;
  readonly caseRevision: number;
  readonly decisionKind: CaseDecisionName;
  readonly decidedAtUtc: string;
}

export type ModerationActionResult<T> =
  | { readonly kind: 'verified'; readonly value: T }
  | { readonly kind: 'denied' | 'not-found' | 'conflict' | 'unavailable' };

@Injectable({ providedIn: 'root' })
export class HttpModerationActionsApi {
  private readonly authApi = inject(AdminAuthApi);
  private readonly endpoint = inject(BackendEndpoint);

  get queueAvailable(): boolean {
    return (
      this.endpoint.healthVerified &&
      this.endpoint.adminBrowserConfig?.moderationCaseQueueEnabled === true
    );
  }

  async listCases(
    moduleScope: ModuleScope,
    token: string,
    limit = 25,
  ): Promise<ModerationActionResult<readonly ModerationCaseSummary[]>> {
    if (!this.queueAvailable) return { kind: 'unavailable' };
    if (!isModuleScope(moduleScope) || !Number.isInteger(limit) || limit < 1 || limit > 50)
      return { kind: 'denied' };
    const result = await this.authApi.reviewGet(
      `/api/v1/moderation/cases?moduleScope=${encodeURIComponent(moduleScope)}&limit=${limit}`,
      token,
    );
    if (result.kind !== 'verified') return { kind: result.kind };
    const body = result.value;
    const keys = Object.keys(body);
    if (
      keys.length !== 1 ||
      keys[0] !== 'cases' ||
      !Array.isArray(body['cases']) ||
      body['cases'].length > limit
    )
      return { kind: 'unavailable' };
    const cases: ModerationCaseSummary[] = [];
    for (const value of body['cases']) {
      if (!value || typeof value !== 'object' || Array.isArray(value))
        return { kind: 'unavailable' };
      const item = value as Record<string, unknown>;
      const state = item['state'];
      const expectedKeys = [
        'caseId',
        'sourceReportId',
        'moduleScope',
        'state',
        'caseRevision',
        'assignmentRevision',
        'evidenceRevision',
        'assignedReviewerAccountId',
        'decisionKind',
        'decidedAtUtc',
      ];
      if (
        Object.keys(item).length !== expectedKeys.length ||
        expectedKeys.some((key) => !Object.hasOwn(item, key)) ||
        item['moduleScope'] !== moduleScope ||
        !isModerationId(item['caseId']) ||
        !isModerationId(item['sourceReportId']) ||
        typeof state !== 'string' ||
        !['Open', 'Assigned', 'Decided', 'Closed'].includes(state) ||
        ![item['caseRevision'], item['assignmentRevision'], item['evidenceRevision']].every(
          isModerationRevision,
        ) ||
        (item['assignedReviewerAccountId'] !== null &&
          !isModerationId(item['assignedReviewerAccountId'])) ||
        (item['decisionKind'] !== null && !isCaseDecisionName(item['decisionKind'])) ||
        (item['decidedAtUtc'] !== null && !isCaseDecisionTime(item['decidedAtUtc']))
      )
        return { kind: 'unavailable' };
      cases.push(
        Object.freeze({
          caseId: item['caseId'] as string,
          sourceReportId: item['sourceReportId'] as string,
          moduleScope,
          state: state as ModerationCaseSummary['state'],
          caseRevision: item['caseRevision'] as number,
          assignmentRevision: item['assignmentRevision'] as number,
          evidenceRevision: item['evidenceRevision'] as number,
          assignedReviewerAccountId: item['assignedReviewerAccountId'] as string | null,
          decisionKind: item['decisionKind'] as CaseDecisionName | null,
          decidedAtUtc: item['decidedAtUtc'] as string | null,
        }),
      );
    }
    return { kind: 'verified', value: Object.freeze(cases) };
  }

  async assignCase(
    { caseId, moduleScope }: CaseReference,
    request: CaseAssignmentRequest,
    token: string,
  ): Promise<ModerationActionResult<CaseAssignmentReceipt>> {
    if (!this.queueAvailable) return { kind: 'unavailable' };
    const { assigneeReviewerAccountId, expectedCaseRevision, expectedAssignmentRevision } = request;
    if (
      !isModerationId(caseId) ||
      !isModuleScope(moduleScope) ||
      !isModerationId(assigneeReviewerAccountId) ||
      ![expectedCaseRevision, expectedAssignmentRevision].every(
        (revision) => isModerationRevision(revision) && revision < Number.MAX_SAFE_INTEGER,
      )
    )
      return { kind: 'denied' };

    const result = await this.authApi.reviewPost(
      `/api/v1/moderation/cases/${caseId}/assign`,
      token,
      { moduleScope, assigneeReviewerAccountId, expectedCaseRevision, expectedAssignmentRevision },
    );
    if (result.kind === 'unavailable' && result.status === 409) return { kind: 'conflict' };
    if (result.kind !== 'verified') return { kind: result.kind };

    const body = result.value;
    const caseRevision = expectedCaseRevision + 1;
    const assignmentRevision = expectedAssignmentRevision + 1;
    if (
      body['caseId'] !== caseId ||
      body['moduleScope'] !== moduleScope ||
      body['state'] !== 'Assigned' ||
      body['assignedReviewerAccountId'] !== assigneeReviewerAccountId ||
      body['caseRevision'] !== caseRevision ||
      body['assignmentRevision'] !== assignmentRevision
    )
      return { kind: 'unavailable' };

    return { kind: 'verified', value: { caseId, caseRevision, assignmentRevision } };
  }

  async verifyCaseAssignment(
    { caseId, moduleScope }: CaseReference,
    assignee: string,
    receipt: CaseAssignmentReceipt,
    token: string,
  ): Promise<boolean> {
    if (!this.queueAvailable || !isModerationId(caseId) || !isModuleScope(moduleScope) ||
        !isModerationId(assignee) || receipt.caseId !== caseId) return false;

    const result = await this.authApi.reviewGet(
      `/api/v1/moderation/cases/${caseId}?moduleScope=${encodeURIComponent(moduleScope)}`,
      token,
    );
    if (result.kind !== 'verified' || !this.queueAvailable) return false;
    const body = result.value;
    return body['caseId'] === caseId && body['moduleScope'] === moduleScope &&
      body['state'] === 'Assigned' && body['assignedReviewerAccountId'] === assignee &&
      body['caseRevision'] === receipt.caseRevision &&
      body['assignmentRevision'] === receipt.assignmentRevision;
  }

  async inspectEvidence(
    { caseId, moduleScope }: CaseReference,
    expectedEvidenceRevision: number,
    token: string,
  ): Promise<ModerationActionResult<number>> {
    if (
      !isModerationId(caseId) ||
      !isModuleScope(moduleScope) ||
      !isModerationRevision(expectedEvidenceRevision)
    ) {
      return { kind: 'denied' };
    }
    const result = await this.authApi.reviewPost(
      `/api/v1/moderation/cases/${caseId}/evidence`,
      token,
      { moduleScope, expectedEvidenceRevision },
    );
    if (result.kind !== 'verified') return { kind: result.kind };
    const body = result.value;
    return body['caseId'] === caseId &&
      body['moduleScope'] === moduleScope &&
      body['evidenceRevision'] === expectedEvidenceRevision
      ? { kind: 'verified', value: expectedEvidenceRevision }
      : { kind: 'unavailable' };
  }

  async recordCaseDecision(
    { caseId, moduleScope }: CaseReference,
    request: CaseDecisionRequest,
    token: string,
  ): Promise<ModerationActionResult<CaseDecisionReceipt>> {
    if (!this.queueAvailable) return { kind: 'unavailable' };
    const {
      decisionId,
      decisionKind,
      expectedCaseRevision,
      expectedAssignmentRevision,
      expectedEvidenceRevision,
    } = request;
    if (
      !isModerationId(caseId) ||
      !isModuleScope(moduleScope) ||
      !isModerationId(decisionId) ||
      !isCaseDecision(decisionKind) ||
      ![expectedCaseRevision, expectedAssignmentRevision, expectedEvidenceRevision].every(
        isModerationRevision,
      ) ||
      expectedCaseRevision >= Number.MAX_SAFE_INTEGER
    ) {
      return { kind: 'denied' };
    }
    const result = await this.authApi.reviewPost(
      `/api/v1/moderation/cases/${caseId}/decisions`,
      token,
      {
        moduleScope,
        decisionId,
        decisionKind,
        expectedCaseRevision,
        expectedAssignmentRevision,
        expectedEvidenceRevision,
      },
      decisionId,
    );
    if (result.kind === 'unavailable' && result.status === 409) return { kind: 'conflict' };
    if (result.kind !== 'verified') return { kind: result.kind };

    const body = result.value;
    const decidedAtUtc = body['decidedAtUtc'];
    const caseRevision = expectedCaseRevision + 1;
    const name = caseDecisionKinds[decisionKind];
    if (
      body['caseId'] !== caseId ||
      body['moduleScope'] !== moduleScope ||
      body['state'] !== 'Decided' ||
      body['caseRevision'] !== caseRevision ||
      body['decisionKind'] !== name ||
      !isCaseDecisionTime(decidedAtUtc)
    ) {
      return { kind: 'unavailable' };
    }
    return {
      kind: 'verified',
      value: { caseId, moduleScope, caseRevision, decisionKind: name, decidedAtUtc },
    };
  }

  async verifyCaseReceipt(
    { caseId, moduleScope }: CaseReference,
    receipt: CaseDecisionReceipt,
    token: string,
  ): Promise<boolean> {
    if (
      !this.queueAvailable ||
      !isModerationId(caseId) ||
      !isModuleScope(moduleScope) ||
      receipt.caseId !== caseId ||
      receipt.moduleScope !== moduleScope
    ) {
      return false;
    }
    const result = await this.authApi.reviewGet(
      `/api/v1/moderation/cases/${caseId}?moduleScope=${encodeURIComponent(moduleScope)}`,
      token,
    );
    if (result.kind !== 'verified' || !this.queueAvailable) return false;
    const body = result.value;
    return (
      body['caseId'] === caseId &&
      body['moduleScope'] === moduleScope &&
      body['state'] === 'Decided' &&
      body['caseRevision'] === receipt.caseRevision &&
      body['decisionKind'] === receipt.decisionKind &&
      body['decidedAtUtc'] === receipt.decidedAtUtc
    );
  }
}
