import { Injectable, InjectionToken, inject } from '@angular/core';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';
import { SessionBoundary } from '../../state/session/session-boundary';
import { BackendEndpoint } from '../backend-endpoint';
import {
  AdminReviewProvider,
  AdminReviewRequest,
} from './admin-review-boundary';
import {
  DisplayField,
  ReviewRow,
  ReviewView,
} from '../../../shared/components/review-presentation/review-view';

const bearer = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

export const ADMIN_ACCESS_TOKEN = new InjectionToken<() => string | null>(
  'Admin bearer token accessor',
  { providedIn: 'root', factory: () => () => null },
);

@Injectable()
export class HttpAdminReviewProvider implements AdminReviewProvider {
  private readonly endpoint = inject(BackendEndpoint);
  private readonly session = inject(SessionBoundary);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);

  get available(): boolean {
    return !!this.endpoint.apiBaseUrl;
  }

  async load(request: AdminReviewRequest): Promise<ReviewView> {
    const origin = this.endpoint.apiBaseUrl;
    const token = this.accessToken();
    if (!origin) return Object.freeze({ status: 'unavailable' });
    if (!token || !bearer.test(token)) return Object.freeze({ status: 'denied' });

    const authorizedModules = this.authorizedModules();
    const target = this.resolvePath(request, authorizedModules);
    if (!target) return Object.freeze({ status: 'unavailable' });

    try {
      const response = await fetch(origin + target.path, {
        method: 'GET',
        headers: new Headers({
          Accept: 'application/json',
          Authorization: 'Bearer ' + token,
        }),
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      });

      if (response.status === 401 || response.status === 403) {
        return Object.freeze({ status: 'denied' });
      }
      if (response.status === 404) {
        return Object.freeze({ status: 'not-found' });
      }
      if (response.status !== 200) {
        return Object.freeze({ status: 'unavailable' });
      }

      const body: unknown = await response.json();
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return Object.freeze({ status: 'unavailable' });
      }
      return this.mapResponse(
        request,
        body as Record<string, unknown>,
        authorizedModules,
      );
    } catch {
      return Object.freeze({ status: 'unavailable' });
    }
  }

  private authorizedModules(): readonly ModuleScope[] {
    const state = this.session.state();
    if (state.status !== 'authenticated' || !state.session) return [];
    const modules = new Set<ModuleScope>();
    for (const grant of state.session.grants) {
      if (grant.module && isModuleScope(grant.module)) {
        modules.add(grant.module);
      }
    }
    return [...modules];
  }

  private resolvePath(
    request: AdminReviewRequest,
    authorizedModules: readonly ModuleScope[],
  ): { path: string } | null {
    switch (request.screen) {
      case 'AD26':
      case 'AD34':
        return { path: '/api/v1/admin/system/health' };
      case 'AD27':
        return { path: '/api/v1/admin/access-control/audit' };
      case 'AD04':
        if (!request.resourceId || !uuid.test(request.resourceId)) return null;
        return { path: `/api/v1/admin/users/${request.resourceId}/standing` };
      case 'AD09': {
        const scope = authorizedModules[0] ?? 'social';
        return {
          path:
            '/api/v1/admin/ai-safety/flags?moduleScope=' +
            encodeURIComponent(scope),
        };
      }
      case 'AD15':
        if (!request.resourceId || !uuid.test(request.resourceId)) return null;
        return { path: `/api/v1/moderation/cases/${request.resourceId}` };
      default:
        return null;
    }
  }

  private mapResponse(
    request: AdminReviewRequest,
    body: Record<string, unknown>,
    authorizedModules: readonly ModuleScope[],
  ): ReviewView {
    const fields: Record<string, DisplayField> = {};
    const rows: ReviewRow[] = [];

    if (request.screen === 'AD26' || request.screen === 'AD34') {
      if (typeof body['status'] === 'string') {
        fields['status'] = { value: body['status'] };
      }
      if (typeof body['checkedAtUtc'] === 'string') {
        fields['checkedAtUtc'] = { value: body['checkedAtUtc'] };
      }
    } else if (request.screen === 'AD27') {
      const entries = Array.isArray(body['entries']) ? body['entries'] : [];
      for (const entry of entries) {
        if (!entry || typeof entry !== 'object') continue;
        const item = entry as Record<string, unknown>;
        const id = typeof item['id'] === 'string' ? item['id'] : String(rows.length);
        rows.push({
          id,
          variant: 0,
          fields: {
            permission: { value: String(item['permission'] ?? '') },
            outcome: { value: String(item['outcome'] ?? '') },
          },
        });
      }
    } else if (request.screen === 'AD04') {
      fields['ownerState'] = { value: String(body['ownerState'] ?? '') };
      fields['ownerRevision'] = { value: String(body['ownerRevision'] ?? '') };
    } else if (request.screen === 'AD09') {
      const flags = Array.isArray(body['flags']) ? body['flags'] : [];
      for (const flag of flags) {
        if (!flag || typeof flag !== 'object') continue;
        const item = flag as Record<string, unknown>;
        const id = typeof item['flagId'] === 'string' ? item['flagId'] : String(rows.length);
        rows.push({
          id,
          variant: 0,
          fields: {
            status: { value: String(item['status'] ?? '') },
            category: { value: String(item['category'] ?? '') },
          },
        });
      }
    } else if (request.screen === 'AD15') {
      fields['status'] = { value: String(body['status'] ?? '') };
      fields['caseId'] = { value: String(body['caseId'] ?? request.resourceId ?? '') };
    }

    return Object.freeze({
      status: 'ready',
      data: {
        screen: request.screen,
        resourceId: request.resourceId ?? null,
        fields,
        rows,
        authorizedModules,
      },
    });
  }
}
