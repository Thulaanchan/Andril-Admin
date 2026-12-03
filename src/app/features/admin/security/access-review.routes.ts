import { Routes } from '@angular/router';
import { canonicalReviewRoute } from '../shell/pages/canonical-review-route';
import {
  accessViolationInvestigation,
  accessRiskAssessment,
  permissionRemediationPlan,
  remediationApproval,
  remediationExecution,
  remediationAuditHistory,
} from './pages/access-review/access-review';

export const accessReviewRoutes: Routes = [
  canonicalReviewRoute('security/incidents/access-violations/:id', accessViolationInvestigation),
  canonicalReviewRoute('security/access-review/risk-assessment', accessRiskAssessment),
  canonicalReviewRoute(
    'security/access-review/remediation/plan/:adminId',
    permissionRemediationPlan,
  ),
  canonicalReviewRoute(
    'security/access-review/remediation/approval/:requestId',
    remediationApproval,
  ),
  canonicalReviewRoute(
    'security/access-review/remediation/execution/:requestId',
    remediationExecution,
  ),
  canonicalReviewRoute('security/access-review/remediation/audit-history', remediationAuditHistory),
];
