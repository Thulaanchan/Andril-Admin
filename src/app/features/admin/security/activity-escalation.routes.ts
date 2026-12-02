import { Routes } from '@angular/router';
import { canonicalReviewRoute } from '../shell/pages/canonical-review-route';
import { activityEscalation } from './pages/activity-escalation/activity-escalation';

export const activityEscalationRoutes: Routes = [
  canonicalReviewRoute('security/escalations/:id', activityEscalation),
];
