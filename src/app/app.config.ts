import { ApplicationConfig, inject, provideAppInitializer, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { BackendEndpoint } from './core/api/backend-endpoint';
import {
  ADMIN_REVIEW_PROVIDER,
  ADMIN_REVIEW_REQUIREMENTS,
} from './core/api/adapters/admin-review-boundary';
import {
  ADMIN_ACCESS_TOKEN,
  HttpAdminReviewProvider,
} from './core/api/adapters/http-admin-review-provider';
import { HttpDashboardProvider } from './core/api/adapters/http-dashboard-provider';
import {
  DASHBOARD_PROVIDER,
  DASHBOARD_REQUIREMENT,
} from './features/admin/dashboard/services/dashboard-boundary';
import { AUTH_PROVIDER, PERMISSION_CATALOG } from './core/services/auth/auth-provider';
import { approvedAdminPermissions } from './core/services/auth/admin-browser-config';
import { SupabaseAdminProvider } from './core/services/auth/supabase-admin-provider';
export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    HttpAdminReviewProvider,
    HttpDashboardProvider,
    { provide: DASHBOARD_PROVIDER, useExisting: HttpDashboardProvider },
    {
      provide: DASHBOARD_REQUIREMENT,
      useValue: Object.freeze({ permission: 'system.health.read' }),
    },
    { provide: AUTH_PROVIDER, useExisting: SupabaseAdminProvider },
    { provide: PERMISSION_CATALOG, useValue: approvedAdminPermissions },
    {
      provide: ADMIN_ACCESS_TOKEN,
      useFactory: () => {
        const provider = inject(SupabaseAdminProvider);
        return () => provider.currentToken;
      },
    },
    { provide: ADMIN_REVIEW_PROVIDER, useExisting: HttpAdminReviewProvider },
    {
      provide: ADMIN_REVIEW_REQUIREMENTS,
      useValue: Object.freeze({
        AD05: { permission: 'users.standing.read' },
        AD14: { permission: 'moderation.case.read', module: 'social' },
        AD15: { permission: 'safety.ai.review', module: 'social' },
        AD16: { permission: 'safety.ai.review', module: 'social' },
        AD26: { permission: 'system.health.read' },
        AD27: { permission: 'admin.audit.read' },
        AD34: { permission: 'system.health.read' },
      }),
    },
    provideAppInitializer(() => inject(BackendEndpoint).load()),
  ],
};
