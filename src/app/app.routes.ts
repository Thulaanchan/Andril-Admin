import { permissionReviewRoutes } from './features/admin/access-control/permission-review.routes';
import { accessReviewRoutes } from './features/admin/security/access-review.routes';
import { activityEscalationRoutes } from './features/admin/security/activity-escalation.routes';
import { reportReviewRoutes } from './features/admin/audit-logs/report-review.routes';
import { audienceReviewRoutes } from './features/admin/analytics/audience-review.routes';
import { notificationsReviewRoutes } from './features/admin/notifications/notifications-review.routes';
import { Routes } from '@angular/router';
import { canonicalRouteAliases } from './canonical-route-aliases';
import {
  authenticatedGuard,
  businessUnavailableGuard,
  adminAiSafetyReviewGuard,
  moderationCaseQueueGuard,
  permissionGuard,
  verificationGuard,
} from './core/guards/auth.guards';
const unavailable = () =>
  import('./features/errors/service-unavailable-page/service-unavailable-page.component').then(
    (m) => m.ServiceUnavailablePageComponent,
  );
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'auth/login' },
  ...canonicalRouteAliases,
  {
    path: 'auth/login',
    loadComponent: () =>
      import('./features/auth/pages/login/login-page.component').then((m) => m.LoginPageComponent),
    title: 'Admin Login | Andril',
  },
  {
    path: 'auth/verification',
    canActivate: [verificationGuard],
    loadComponent: () =>
      import('./features/auth/pages/verification/verification-route.component').then(
        (m) => m.VerificationRouteComponent,
      ),
    title: 'Security Verification | Andril',
  },
  {
    path: 'auth/access-denied',
    loadComponent: () =>
      import('./features/errors/unauthorized-page/unauthorized-page.component').then(
        (m) => m.UnauthorizedPageComponent,
      ),
    title: 'Access denied | Andril',
  },
  {
    path: 'dashboard',
    canActivate: [authenticatedGuard, permissionGuard],
    data: { permission: 'system.health.read' },
    loadComponent: () =>
      import('./features/admin/dashboard/pages/overview/dashboard-route.component').then(
        (m) => m.DashboardRouteComponent,
      ),
  },
  // M6-FE-003L security and governance reviews. Their AdminReviewBoundary defaults to deny.
  {
    path: 'settings/roles-permissions',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD25' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'settings/system',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD26' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'security/audit-logs',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD27' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'security/profile',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD28' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  // M6-FE-003L-R2-A observability screens. AdminReviewBoundary remains default-deny.
  {
    path: 'admin/system/health-monitoring',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD34' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'System Health & Infrastructure Monitoring | Andril Admin',
  },
  {
    path: 'settings/backups',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD35' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Backup & Recovery | Andril Admin',
  },
  {
    path: 'security/threat-monitoring',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD36' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Security & Threat Monitoring | Andril Admin',
  },
  {
    path: 'security/incidents',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD37' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Security Incident Investigation | Andril Admin',
  },
  {
    path: 'security/incidents/:id',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD37' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Security Incident Investigation | Andril Admin',
  },
  {
    path: 'settings/integrations',
    canActivate: [authenticatedGuard],
    data: { screen: 'AD39' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Integration & API Management | Andril Admin',
  },
  // M6-FE-003H routes
  {
    path: 'groups/classrooms',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD08' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'groups/clubs',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD09' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'groups/zones',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD11' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'map-contributions',
    canActivate: [authenticatedGuard, permissionGuard],
    data: { screen: 'AD10', permission: 'hobbies.map.moderation', module: 'hobbies' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'moderation',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD12' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'modules',
    canActivate: [authenticatedGuard, permissionGuard],
    data: { screen: 'AD07', permission: 'learning.catalogue.publish', module: 'learning' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'reports',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD13' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'users',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD04' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'users/privacy-requests',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD31' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'moderation/cases/learning',
    canActivate: [authenticatedGuard, permissionGuard],
    data: {
      permission: 'moderation.case.read',
      module: 'learning',
      moduleScope: 'learning',
    },
    loadComponent: () =>
      import('./features/admin/safety/pages/scoped-case-lookup/scoped-case-lookup.component').then(
        (m) => m.ScopedCaseLookupComponent,
      ),
    title: 'Learning Case Lookup | Andril Admin',
  },
  {
    path: 'moderation/cases/learning/:id',
    canActivate: [authenticatedGuard, permissionGuard],
    data: {
      screen: 'AD14',
      permission: 'moderation.case.read',
      module: 'learning',
      moduleScope: 'learning',
    },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Learning Case Investigation | Andril Admin',
  },
  {
    path: 'moderation/cases/hobbies',
    canActivate: [authenticatedGuard, permissionGuard],
    data: {
      permission: 'moderation.case.read',
      module: 'hobbies',
      moduleScope: 'hobbies',
    },
    loadComponent: () =>
      import('./features/admin/safety/pages/scoped-case-lookup/scoped-case-lookup.component').then(
        (m) => m.ScopedCaseLookupComponent,
      ),
    title: 'Hobbies Case Lookup | Andril Admin',
  },
  {
    path: 'moderation/cases/hobbies/:id',
    canActivate: [authenticatedGuard, permissionGuard],
    data: {
      screen: 'AD14',
      permission: 'moderation.case.read',
      module: 'hobbies',
      moduleScope: 'hobbies',
    },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Hobbies Case Investigation | Andril Admin',
  },
  {
    path: 'moderation/cases/social',
    canActivate: [authenticatedGuard, moderationCaseQueueGuard, permissionGuard],
    data: {
      permission: 'moderation.case.read',
      module: 'social',
      moduleScope: 'social',
    },
    loadComponent: () =>
      import('./features/admin/safety/pages/scoped-case-lookup/scoped-case-lookup.component').then(
        (m) => m.ScopedCaseLookupComponent,
      ),
    title: 'Social Case Lookup | Andril Admin',
  },
  {
    path: 'moderation/cases/social/:id',
    canActivate: [authenticatedGuard, moderationCaseQueueGuard, permissionGuard],
    data: {
      screen: 'AD14',
      permission: 'moderation.case.read',
      module: 'social',
      moduleScope: 'social',
    },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Social Case Investigation | Andril Admin',
  },
  {
    path: 'reports/:id',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD14' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'users/restrictions',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD06', requiresResource: true },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'users/:id',
    canActivate: [authenticatedGuard, permissionGuard],
    data: { screen: 'AD05', permission: 'users.standing.read' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'users/:id/restrictions',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD06' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'users',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    children: [{ path: '**', loadComponent: unavailable }],
  },
  {
    path: 'ai-safety',
    canActivate: [authenticatedGuard, adminAiSafetyReviewGuard],
    data: { screen: 'AD15' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'ai-safety/:id',
    canActivate: [authenticatedGuard, adminAiSafetyReviewGuard],
    data: { screen: 'AD16' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'ai-safety/:id/review',
    canActivate: [authenticatedGuard, adminAiSafetyReviewGuard],
    data: { screen: 'AD16' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'moderation/chat-live',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD17' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'finance/transactions',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD18' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'finance/transactions/:id',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD18' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'finance/refunds',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD29' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'finance/refunds/:id',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD29' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'rewards/xp-rules',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD19' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'rewards/xp-rules/:id',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD19' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'gamification/flight-points',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD20' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'gamification/flight-points/:id',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD20' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
  },
  {
    path: 'notifications',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD23' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Notifications | Andril Admin',
  },
  ...notificationsReviewRoutes,
  ...audienceReviewRoutes,
  ...activityEscalationRoutes,
  ...permissionReviewRoutes,
  ...accessReviewRoutes,
  ...reportReviewRoutes,
  {
    path: 'analytics/reports',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD24' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Analytics & Reports | Andril Admin',
  },
  {
    path: 'support/tickets/:id',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD40' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Support Ticket | Andril Admin',
  },
  {
    path: 'support/tickets',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD40' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Support Tickets | Andril Admin',
  },
  {
    path: 'support/knowledge-base',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD42' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'Knowledge Base | Andril Admin',
  },
  {
    path: 'support/feedback',
    canActivate: [authenticatedGuard, businessUnavailableGuard],
    data: { screen: 'AD43' },
    loadComponent: () =>
      import('./features/admin/shell/pages/admin-review-route.component').then(
        (m) => m.AdminReviewRouteComponent,
      ),
    title: 'User Feedback | Andril Admin',
  },
  {
    path: 'service-unavailable',
    loadComponent: unavailable,
    title: 'Service unavailable | Andril Admin',
  },
  {
    path: 'session-expired',
    data: { reason: 'expired' },
    loadComponent: () =>
      import('./features/errors/unauthorized-page/unauthorized-page.component').then(
        (m) => m.UnauthorizedPageComponent,
      ),
    title: 'Session expired | Andril Admin',
  },
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/not-found-page/not-found-page.component').then(
        (m) => m.NotFoundPageComponent,
      ),
    title: 'Page not found | Andril Admin',
  },
];
