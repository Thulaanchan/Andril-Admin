import { Routes } from '@angular/router';
import { canonicalReviewRoute } from '../shell/pages/canonical-review-route';
import {
  staffDeliveryFailure,
  retryRules,
  retryAnalytics,
} from '../security/pages/staff-delivery/staff-delivery';
import {
  executionDetails,
  exportAccess,
  retryReport,
} from './pages/report-governance/report-governance';

import {
  auditChangeComparison,
  auditExportReports,
  scheduledAuditReports,
  reportExecutionLedger,
  reportFailureForensics,
  reportSchedulingSettings,
  reportNotificationDelivery,
  exportPermissionAudit,
} from './pages/audit-reporting/audit-reporting';

export const reportReviewRoutes: Routes = [
  canonicalReviewRoute('security/audit-logs/compare/:id', auditChangeComparison),
  canonicalReviewRoute('security/audit-reports/export', auditExportReports),
  canonicalReviewRoute('security/audit-reports/schedules', scheduledAuditReports),
  canonicalReviewRoute('security/audit-reports/executions/:id', reportExecutionLedger),
  canonicalReviewRoute('security/audit-reports/failures/:id', reportFailureForensics),
  canonicalReviewRoute('security/audit-reports/settings', reportSchedulingSettings),
  canonicalReviewRoute('security/audit-reports/delivery-history', reportNotificationDelivery),
  canonicalReviewRoute('security/audit-reports/export-permissions', exportPermissionAudit),
  canonicalReviewRoute('security/audit-reports/delivery-failures/:id', staffDeliveryFailure),
  canonicalReviewRoute('security/audit-reports/retry-rules', retryRules),
  canonicalReviewRoute('security/audit-reports/retry-analytics', retryAnalytics),
  canonicalReviewRoute('security/audit-reports/retry-performance', retryReport),
  canonicalReviewRoute('security/audit-reports/details/:id', executionDetails),
  canonicalReviewRoute('security/audit-reports/export-access', exportAccess),
];
