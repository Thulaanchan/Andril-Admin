import { Routes } from '@angular/router';
import { canonicalReviewRoute } from '../shell/pages/canonical-review-route';
import {
  rolePermissionAudit,
  rolePermissionReview,
} from './pages/permission-review/permission-review';

export const permissionReviewRoutes: Routes = [
  canonicalReviewRoute('settings/roles/permission-requests', rolePermissionReview),
  canonicalReviewRoute('settings/roles/audit-trail', rolePermissionAudit),
];
