import { Injectable, inject } from '@angular/core';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';
import { SessionBoundary } from '../../state/session/session-boundary';
import { BackendEndpoint } from '../backend-endpoint';
import { AdminAuthApi } from './admin-auth-api';
import { ADMIN_ACCESS_TOKEN } from './http-admin-review-provider';
import { DashboardProvider } from '../../../features/admin/dashboard/services/dashboard-boundary';
import { DashboardView } from '../../../features/admin/dashboard/models/dashboard-view';

const bearer = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

@Injectable()
export class HttpDashboardProvider implements DashboardProvider {
  private readonly endpoint = inject(BackendEndpoint);
  private readonly authApi = inject(AdminAuthApi);
  private readonly session = inject(SessionBoundary);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);

  get available(): boolean {
    return !!this.endpoint.apiBaseUrl;
  }

  async load(): Promise<DashboardView> {
    if (!this.endpoint.apiBaseUrl) {
      return Object.freeze({ status: 'unavailable' });
    }
    const token = this.accessToken();
    if (!token || !bearer.test(token)) {
      return Object.freeze({ status: 'denied' });
    }
    const result = await this.authApi.reviewGet('/api/v1/admin/system/health', token);
    if (result.kind === 'denied') return Object.freeze({ status: 'denied' });
    if (result.kind !== 'verified') return Object.freeze({ status: 'unavailable' });

    const state = this.session.state();
    const modules: ModuleScope[] = [];
    if (state.status === 'authenticated' && state.session) {
      for (const grant of state.session.grants) {
        if (grant.module && isModuleScope(grant.module) && !modules.includes(grant.module)) {
          modules.push(grant.module);
        }
      }
    }
    const healthStatus = typeof result.value['status'] === 'string' ? result.value['status'] : 'ok';
    return Object.freeze({
      status: 'ready',
      data: Object.freeze({
        stats: Object.freeze([{ value: healthStatus, note: 'System health' }]),
        modules: Object.freeze(
          modules.map((m) =>
            Object.freeze({
              module: m,
              status: healthStatus,
              values: Object.freeze([]),
            }),
          ),
        ),
        series: Object.freeze([]),
        reviews: Object.freeze([]),
        audit: Object.freeze([]),
      }),
    });
  }
}
