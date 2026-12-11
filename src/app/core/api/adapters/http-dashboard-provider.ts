import { Injectable, inject } from '@angular/core';
import { SessionBoundary } from '../../state/session/session-boundary';
import { adminReads } from '../../services/auth/admin-reads';
import { BackendEndpoint } from '../backend-endpoint';
import { AdminAuthApi } from './admin-auth-api';
import { projectAdminRead } from './admin-read-result';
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
    if (!this.available) return { status: 'unavailable' };

    const owner = this.session.state();
    const token = this.accessToken();
    const { endpoint, permission } = adminReads.health;
    if (!token || !bearer.test(token) || !this.session.allows(permission))
      return { status: 'denied' };

    const stillCurrent = () => this.session.state() === owner && this.accessToken() === token &&
      this.session.allows(permission);
    const result = await this.authApi.reviewGet(endpoint, token);
    if (!stillCurrent()) return { status: 'denied' };
    if (result.kind === 'denied') return { status: 'denied' };
    if (result.kind !== 'verified') {
      return {
        status:
          result.kind === 'unavailable' && result.malformed ? 'invalid-response' : 'unavailable',
      };
    }

    const readiness = projectAdminRead('health', result.value);
    if (readiness.kind !== 'ready' || !('health' in readiness)) return { status: 'invalid-response' };
    const authority = await this.authApi.permission(token, permission);
    if (!stillCurrent() || authority.kind === 'denied') return { status: 'denied' };
    if (authority.kind !== 'verified') return { status: 'unavailable' };
    return authority.value ? { status: 'ready', readiness: readiness.health } : { status: 'denied' };
  }
}
