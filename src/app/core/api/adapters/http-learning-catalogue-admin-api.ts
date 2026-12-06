import { Injectable, inject } from '@angular/core';
import { AdminAuthApi } from './admin-auth-api';

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;

export interface LearningCatalogueCategoryPayload {
  readonly categoryId: string;
  readonly name: string;
}

export interface LearningCatalogueSkillPayload {
  readonly skillId: string;
  readonly categoryId: string;
  readonly name: string;
  readonly approved: boolean;
  readonly status: number;
}

export interface LearningCataloguePublishPayload {
  readonly revision: string;
  readonly expectedRevision?: string | null;
  readonly approvalReference: string;
  readonly categories: readonly LearningCatalogueCategoryPayload[];
  readonly skills: readonly LearningCatalogueSkillPayload[];
}

export type LearningCatalogueAdminResult =
  | { readonly kind: 'verified'; readonly value: Record<string, unknown> }
  | { readonly kind: 'denied' | 'not-found' | 'unavailable' };

@Injectable({ providedIn: 'root' })
export class HttpLearningCatalogueAdminApi {
  private readonly authApi = inject(AdminAuthApi);

  async publishCatalogue(
    payload: LearningCataloguePublishPayload,
    idempotencyKey: string,
    token: string,
  ): Promise<LearningCatalogueAdminResult> {
    if (
      !uuid.test(payload.revision) ||
      !uuid.test(idempotencyKey) ||
      !payload.approvalReference.trim() ||
      (payload.expectedRevision != null && !uuid.test(payload.expectedRevision))
    ) {
      return { kind: 'denied' };
    }
    return this.authApi.reviewPost(
      '/api/v1/admin/learning/catalogue/publications',
      token,
      {
        revision: payload.revision,
        expectedRevision: payload.expectedRevision ?? null,
        approvalReference: payload.approvalReference,
        categories: payload.categories,
        skills: payload.skills,
      },
      idempotencyKey,
    );
  }
}
