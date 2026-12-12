import { Injectable, inject } from '@angular/core';
import { ModuleScope, isModuleScope } from '../../models/module-scope/module-scope';
import { AdminAuthApi } from './admin-auth-api';
import { isNonEmptyUuid } from './api-field-validation';

export interface AccessControlMutationPayload {
  readonly requestKey: string;
  readonly targetSubject: string;
  readonly permission: string;
  readonly moduleScope?: ModuleScope | null;
}

export type AccessControlMutationResult =
  | { readonly kind: 'verified'; readonly value: { readonly outcome: 'Applied' | 'Replayed' } }
  | { readonly kind: 'denied' | 'not-found' | 'unavailable' };

@Injectable({ providedIn: 'root' })
export class HttpAccessControlMutationsApi {
  private readonly authApi = inject(AdminAuthApi);

  async grantPermission(
    payload: AccessControlMutationPayload & { readonly expiresAtUtc?: string | null },
    token: string,
  ): Promise<AccessControlMutationResult> {
    return this.postMutation('grants', payload, token, payload.expiresAtUtc);
  }

  async revokePermission(
    payload: AccessControlMutationPayload,
    token: string,
  ): Promise<AccessControlMutationResult> {
    return this.postMutation('revocations', payload, token);
  }

  private async postMutation(
    operation: 'grants' | 'revocations',
    payload: AccessControlMutationPayload,
    token: string,
    expiresAtUtc?: string | null,
  ): Promise<AccessControlMutationResult> {
    if (
      !isNonEmptyUuid(payload.requestKey) ||
      !isNonEmptyUuid(payload.targetSubject) ||
      !payload.permission.trim() ||
      (payload.moduleScope != null && !isModuleScope(payload.moduleScope))
    ) {
      return { kind: 'denied' };
    }
    const result = await this.authApi.reviewPost(
      `/api/v1/admin/access-control/${operation}`,
      token,
      {
        requestKey: payload.requestKey,
        targetSubject: payload.targetSubject,
        permission: payload.permission,
        moduleScope: payload.moduleScope ?? null,
        ...(operation === 'grants' ? { expiresAtUtc: expiresAtUtc ?? null } : {}),
      },
      payload.requestKey,
    );
    if (result.kind !== 'verified') return { kind: result.kind };
    const outcome = result.value['outcome'];
    return outcome === 'Applied' || outcome === 'Replayed'
      ? { kind: 'verified', value: { outcome } }
      : { kind: 'unavailable' };
  }
}
