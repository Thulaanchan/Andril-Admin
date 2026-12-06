import { Injectable, inject } from '@angular/core';
import { AdminAuthApi } from './admin-auth-api';

export type EconomyReconciliationResult =
  | { readonly kind: 'verified'; readonly value: Record<string, unknown> }
  | { readonly kind: 'denied' | 'not-found' | 'unavailable' };

@Injectable({ providedIn: 'root' })
export class HttpEconomyReconciliationApi {
  private readonly authApi = inject(AdminAuthApi);

  async readReconciliation(
    token: string,
    options?: { limit?: number; offset?: number },
  ): Promise<EconomyReconciliationResult> {
    const limit = options?.limit ?? 20;
    const offset = options?.offset ?? 0;
    if (
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100 ||
      !Number.isSafeInteger(offset) ||
      offset < 0
    ) {
      return { kind: 'denied' };
    }
    const query = new URLSearchParams({
      limit: String(limit),
      offset: String(offset),
    });
    return this.authApi.reviewGet(
      `/api/v1/economy/reconciliation?${query.toString()}`,
      token,
    );
  }
}
