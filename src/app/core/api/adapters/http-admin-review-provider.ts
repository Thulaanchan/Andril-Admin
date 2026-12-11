import { Injectable, InjectionToken, inject } from '@angular/core';
import { isModuleScope, ModuleScope } from '../../models/module-scope/module-scope';
import { SessionBoundary } from '../../state/session/session-boundary';
import { BackendEndpoint } from '../backend-endpoint';
import { AdminAuthApi } from './admin-auth-api';
import { accountStandingPermission, projectAccountStanding } from './account-standing';
import { isNonEmptyUuid } from './api-field-validation';
import { isCaseDecisionName, isCaseDecisionTime } from './http-moderation-actions-api';
import {
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewProvider,
  AdminReviewRequest,
} from './admin-review-boundary';
import {
  DisplayField,
  ReviewRow,
  ReviewView,
} from '../../../shared/components/review-presentation/review-view';

const bearer = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

export const ADMIN_ACCESS_TOKEN = new InjectionToken<() => string | null>(
  'Admin bearer token accessor',
  { providedIn: 'root', factory: () => () => null },
);

@Injectable()
export class HttpAdminReviewProvider implements AdminReviewProvider {
  private readonly endpoint = inject(BackendEndpoint);
  private readonly authApi = inject(AdminAuthApi);
  private readonly session = inject(SessionBoundary);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly requirements = inject(ADMIN_REVIEW_REQUIREMENTS);

  get available(): boolean {
    return !!this.endpoint.apiBaseUrl;
  }

  private aiReviewsEnabled(): boolean {
    return this.available && this.endpoint.healthVerified &&
      this.endpoint.adminBrowserConfig?.aiSafetyReviewEnabled === true;
  }

  async load(input: AdminReviewRequest): Promise<ReviewView> {
    const request = { ...input };
    const aiReview = request.screen === 'AD15' || request.screen === 'AD16';
    if (!this.available) return Object.freeze({ status: 'unavailable' });
    if (aiReview && !this.aiReviewsEnabled())
      return Object.freeze({ status: 'unavailable' });
    const token = this.accessToken();
    if (!token || !bearer.test(token)) return Object.freeze({ status: 'denied' });

    if (
      request.moduleScope !== undefined &&
      (request.screen !== 'AD14' || !isModuleScope(request.moduleScope))
    )
      return Object.freeze({ status: 'denied' });
    const scoped = request.screen === 'AD14' || aiReview;
    const requirement = this.requirements[request.screen];
    const scope = scoped
      ? request.screen === 'AD14'
        ? (request.moduleScope ?? requirement?.module)
        : requirement?.module
      : undefined;
    const session = this.session.state();
    const standing = request.screen === 'AD05';
    const allowsReview = () => {
      if (standing)
        return (
          requirement?.permission === accountStandingPermission &&
          requirement.module === undefined &&
          this.session.allows(accountStandingPermission)
        );
      if (aiReview)
        return scope === 'social' && requirement?.permission === 'safety.ai.review' &&
          this.session.allows(requirement.permission, scope);
      return !scoped || (!!scope && this.session.allows(requirement.permission, scope));
    };
    if (!allowsReview()) return Object.freeze({ status: 'denied' });
    if (standing && !isNonEmptyUuid(request.resourceId))
      return Object.freeze({ status: 'invalid-input' });

    const path = this.resolvePath(request, scope);
    if (!path) return Object.freeze({ status: 'unavailable' });

    const result = await this.authApi.reviewGet(path, token);
    if (this.session.state() !== session || this.accessToken() !== token || !allowsReview()) {
      return Object.freeze({ status: 'denied' });
    }
    if (aiReview && !this.aiReviewsEnabled()) return Object.freeze({ status: 'unavailable' });
    if (result.kind === 'denied') return Object.freeze({ status: 'denied' });
    if (result.kind === 'not-found') return Object.freeze({ status: 'not-found' });
    if (result.kind !== 'verified')
      return Object.freeze({
        status: standing && result.malformed ? 'invalid-response' : 'unavailable',
      });
    return this.mapResponse(request, result.value, scope);
  }

  private resolvePath(request: AdminReviewRequest, scope?: ModuleScope): string | null {
    switch (request.screen) {
      case 'AD05':
        if (!isNonEmptyUuid(request.resourceId)) return null;
        return `/api/v1/admin/users/${request.resourceId.toLowerCase()}/standing`;
      case 'AD15':
        if (!scope) return null;
        return `/api/v1/admin/ai-safety/flags?moduleScope=${encodeURIComponent(scope)}`;
      case 'AD16':
        if (!scope || !isNonEmptyUuid(request.resourceId)) return null;
        return `/api/v1/admin/ai-safety/flags/${request.resourceId.toLowerCase()}?moduleScope=${encodeURIComponent(scope)}`;
      case 'AD14':
        if (!scope || !request.resourceId || !uuid.test(request.resourceId)) return null;
        return `/api/v1/moderation/cases/${request.resourceId}?moduleScope=${encodeURIComponent(scope)}`;
      default:
        return null;
    }
  }

  private mapResponse(
    request: AdminReviewRequest,
    body: Record<string, unknown>,
    scope?: ModuleScope,
  ): ReviewView {
    const fields: Record<string, DisplayField> = {};
    const rows: ReviewRow[] = [];

    if (request.screen === 'AD05') {
      const standing = request.resourceId && projectAccountStanding(request.resourceId, body);
      if (!standing) return Object.freeze({ status: 'invalid-response' });
      fields['accountId'] = { value: standing.accountId };
      fields['ownerState'] = { value: standing.ownerState };
      fields['ownerRevision'] = { value: String(standing.ownerRevision) };
      if (standing.changedAtUtc !== null) fields['changedAtUtc'] = { value: standing.changedAtUtc };
    } else if (request.screen === 'AD15') {
      if (!Array.isArray(body['flags'])) return Object.freeze({ status: 'unavailable' });
      for (const flag of body['flags']) {
        if (!flag || typeof flag !== 'object') continue;
        const item = flag as Record<string, unknown>;
        const id = item['flagId'];
        const status = item['decisionStatus'];
        if (
          item['moduleScope'] !== scope ||
          !isNonEmptyUuid(id) ||
          status !== 'PendingHumanReview'
        ) {
          continue;
        }
        const flagId = id.toLowerCase();
        rows.push({
          id: flagId,
          variant: 0,
          module: scope,
          fields: {
            f59: { value: flagId, module: scope },
            status: { value: status, module: scope },
          },
        });
      }
    } else if (request.screen === 'AD16') {
      const flagId = body['flagId'];
      const decisionStatus = body['decisionStatus'];
      if (
        typeof flagId !== 'string' ||
        flagId.toLowerCase() !== request.resourceId?.toLowerCase() ||
        body['moduleScope'] !== scope ||
        typeof decisionStatus !== 'string' ||
        ![
          'PendingHumanReview',
          'Cleared',
          'ContentRemoved',
          'AccountRestricted',
          'Escalated',
        ].includes(decisionStatus)
      )
        return Object.freeze({ status: 'not-found' });
      const revision = body['revision'];
      const evidenceRevision = body['evidenceRevision'];
      const stage = body['stage'];
      const createdAtUtc = body['createdAtUtc'];
      if (
        !Number.isSafeInteger(revision) ||
        (revision as number) < 1 ||
        !Number.isSafeInteger(evidenceRevision) ||
        (evidenceRevision as number) < 1 ||
        typeof stage !== 'string' ||
        !stage.trim() ||
        !isCaseDecisionTime(createdAtUtc)
      )
        return Object.freeze({ status: 'invalid-response' });
      fields['decisionStatus'] = { value: decisionStatus, module: scope };
      fields['stage'] = { value: stage, module: scope };
      fields['revision'] = { value: String(revision), module: scope };
      fields['evidenceRevision'] = { value: String(evidenceRevision), module: scope };
      fields['createdAtUtc'] = { value: createdAtUtc, module: scope };
      const decisionId = body['decisionId'];
      const decidedAtUtc = body['decidedAtUtc'];
      if (decisionStatus === 'PendingHumanReview') {
        if (decisionId !== null || decidedAtUtc !== null)
          return Object.freeze({ status: 'invalid-response' });
      } else {
        if (!isNonEmptyUuid(decisionId) || !isCaseDecisionTime(decidedAtUtc))
          return Object.freeze({ status: 'invalid-response' });
        fields['decidedAtUtc'] = { value: decidedAtUtc, module: scope };
      }
    } else if (request.screen === 'AD14') {
      if (body['moduleScope'] !== scope) return Object.freeze({ status: 'denied' });
      const caseId = body['caseId'];
      if (typeof caseId !== 'string' || caseId.toLowerCase() !== request.resourceId?.toLowerCase())
        return Object.freeze({ status: 'not-found' });
      const state = body['state'];
      if (typeof state !== 'string' || !['Open', 'Assigned', 'Decided', 'Closed'].includes(state))
        return Object.freeze({ status: 'unavailable' });

      const reviewer = body['assignedReviewerAccountId'];
      if (reviewer === null || (typeof reviewer === 'string' && uuid.test(reviewer))) {
        fields['reviewerStatus'] = {
          value: reviewer === null ? 'Unassigned' : 'Assigned',
          module: scope,
        };
      }
      const kind = body['decisionKind'];
      const time = body['decidedAtUtc'];
      if ((state === 'Open' || state === 'Assigned') && (kind != null || time != null))
        return Object.freeze({ status: 'unavailable' });
      if (isCaseDecisionName(kind) && isCaseDecisionTime(time)) {
        fields['decisionKind'] = { value: kind, module: scope };
        fields['decidedAtUtc'] = { value: time, module: scope };
        fields['historyState'] = { value: 'recorded', module: scope };
      } else {
        const explicitlyEmpty = kind === null && time === null;
        const absent = kind === undefined && time === undefined;
        const historyState = absent
          ? 'unavailable'
          : explicitlyEmpty && state !== 'Decided'
            ? 'none'
            : 'invalid';
        fields['historyState'] = { value: historyState, module: scope };
      }

      fields['status'] = { value: state, module: scope };
      fields['caseId'] = { value: caseId, module: scope };
      const reportId = body['sourceReportId'];
      if (typeof reportId === 'string' && uuid.test(reportId))
        fields['sourceReportId'] = { value: reportId, module: scope };
      for (const key of ['caseRevision', 'assignmentRevision', 'evidenceRevision']) {
        const revision = body[key];
        if (typeof revision === 'number' && Number.isSafeInteger(revision) && revision > 0)
          fields[key] = { value: String(revision), module: scope };
      }
    }

    return Object.freeze({
      status: 'ready',
      data: {
        screen: request.screen,
        resourceId: request.resourceId ?? null,
        resourceModule: scope,
        fields,
        rows,
        authorizedModules: scope ? [scope] : [],
      },
    });
  }
}
