import { ApplicationConfig, inject, provideAppInitializer, provideZonelessChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { BackendEndpoint } from './core/api/backend-endpoint';
import { AUTH_PROVIDER, PERMISSION_CATALOG } from './core/services/auth/auth-provider';
import { approvedAdminPermissions } from './core/services/auth/admin-browser-config';
import { SupabaseAdminProvider } from './core/services/auth/supabase-admin-provider';
export const appConfig: ApplicationConfig = {
  providers: [
    provideZonelessChangeDetection(),
    provideRouter(routes),
    { provide: AUTH_PROVIDER, useExisting: SupabaseAdminProvider },
    { provide: PERMISSION_CATALOG, useValue: approvedAdminPermissions },
    provideAppInitializer(() => inject(BackendEndpoint).load()),
  ],
};
