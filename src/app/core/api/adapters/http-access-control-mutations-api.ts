import { Injectable, inject } from '@angular/core';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';
import { AdminAuthApi } from './admin-auth-api';

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

export type AccessControlMutationResult =
  | { readonly kind: 'verified'; readonly value: Record<string, unknown> }
  | { readonly kind: 'denied' | 'not-found' | 'unavailable' };

@Injectable({ providedIn: 'root' })
export class HttpAccessControlMutationsApi {
  private readonly authApi = inject(AdminAuthApi);

  async grantPermission(
    payload: {
      requestKey: string;
      targetSubject: string;
      permission: string;
      moduleScope?: ModuleScope | null;
      expiresAtUtc?: string | null;
    },
    token: string,
  ): Promise<AccessControlMutationResult> {
    if (
      !uuid.test(payload.requestKey) ||
      !uuid.test(payload.targetSubject) ||
      !payload.permission.trim() ||
      (payload.moduleScope != null && !isModuleScope(payload.moduleScope))
    ) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      '/api/v1/admin/access-control/grants',
      token,
      {
        requestKey: payload.requestKey,
        targetSubject: payload.targetSubject,
        permission: payload.permission,
        moduleScope: payload.moduleScope ?? null,
        expiresAtUtc: payload.expiresAtUtc ?? null,
      },
      payload.requestKey,
    );
  }

  async revokePermission(
    payload: {
      requestKey: string;
      targetSubject: string;
      permission: string;
      moduleScope?: ModuleScope | null;
    },
    token: string,
  ): Promise<AccessControlMutationResult> {
    if (
      !uuid.test(payload.requestKey) ||
      !uuid.test(payload.targetSubject) ||
      !payload.permission.trim() ||
      (payload.moduleScope != null && !isModuleScope(payload.moduleScope))
    ) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      '/api/v1/admin/access-control/revocations',
      token,
      {
        requestKey: payload.requestKey,
        targetSubject: payload.targetSubject,
        permission: payload.permission,
        moduleScope: payload.moduleScope ?? null,
      },
      payload.requestKey,
    );
  }
}
