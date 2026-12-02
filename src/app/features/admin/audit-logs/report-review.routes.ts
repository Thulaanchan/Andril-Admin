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

export const reportReviewRoutes: Routes = [
  canonicalReviewRoute('security/audit-reports/delivery-failures/:id', staffDeliveryFailure),
  canonicalReviewRoute('security/audit-reports/retry-rules', retryRules),
  canonicalReviewRoute('security/audit-reports/retry-analytics', retryAnalytics),
  canonicalReviewRoute('security/audit-reports/retry-performance', retryReport),
  canonicalReviewRoute('security/audit-reports/details/:id', executionDetails),
  canonicalReviewRoute('security/audit-reports/export-access', exportAccess),
];
