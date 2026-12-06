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
import { AUTH_PROVIDER, PERMISSION_CATALOG } from './core/services/auth/auth-provider';
import { approvedAdminPermissions } from './core/services/auth/admin-browser-config';
import { SupabaseAdminProvider } from './core/services/auth/supabase-admin-provider';
export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    HttpAdminReviewProvider,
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
        AD04: { permission: 'users.standing.read' },
        AD09: { permission: 'safety.ai.review', module: 'social' },
        AD15: { permission: 'moderation.case.read', module: 'social' },
        AD26: { permission: 'system.health.read' },
        AD27: { permission: 'admin.audit.read' },
        AD34: { permission: 'system.health.read' },
      }),
    },
    provideAppInitializer(() => inject(BackendEndpoint).load()),
  ],
};
