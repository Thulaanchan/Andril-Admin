import { Component, computed, inject, signal } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import {
  HttpLearningCatalogueAdminApi,
  LearningCatalogueAdminResult,
  LearningCataloguePublishPayload,
} from '../../../../../core/api/adapters/http-learning-catalogue-admin-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
@Component({
  selector: 'app-module-overview',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './module-overview.component.html',
  styleUrl: './module-overview.component.scss',
})
export class ModuleOverviewComponent extends ReviewPresentation {
  private readonly catalogueApi = inject(HttpLearningCatalogueAdminApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly sessionBoundary = inject(SessionBoundary);

  private readonly publication = signal<{
    readonly owner: AuthState;
    readonly status: 'submitting' | LearningCatalogueAdminResult['kind'];
  } | null>(null);
  readonly publishStatus = computed(() => {
    const publication = this.publication();
    return publication?.owner === this.sessionBoundary.state() ? publication.status : 'idle';
  });

  private authorizedToken(): string | null {
    return this.sessionBoundary.hasSession() &&
      this.sessionBoundary.allows('learning.catalogue.publish', 'learning')
      ? this.accessToken()
      : null;
  }

  distributionPercent(key: string): number | null {
    const value = this.text(key).trim();
    if (value === '0') return 0;

    // A distribution requires an explicit percentage or an explicit zero.
    const match = value.match(/^(?:(?:\d+(?:,\d{3})* MAU) \((\d+(?:\.\d+)?)%\)|(\d+(?:\.\d+)?)%)$/);
    if (!match) return null;
    const percent = Number(match[1] ?? match[2]);
    return percent <= 100 ? percent : null;
  }

  async publishLearningCatalogue(
    payload: LearningCataloguePublishPayload,
    idempotencyKey: string,
  ): Promise<LearningCatalogueAdminResult> {
    if (this.publishStatus() === 'submitting') return { kind: 'denied' };
    const token = this.authorizedToken();
    const owner = this.sessionBoundary.state();
    if (!token) {
      this.publication.set({ owner, status: 'denied' });
      return { kind: 'denied' };
    }

    const request = { owner, status: 'submitting' } as const;
    this.publication.set(request);
    let result: LearningCatalogueAdminResult;
    try {
      result = await this.catalogueApi.publishCatalogue(payload, idempotencyKey, token);
    } catch {
      result = { kind: 'unavailable' };
    }
    if (this.publication() !== request) return { kind: 'unavailable' };
    if (this.sessionBoundary.state() !== owner || this.authorizedToken() !== token) {
      this.publication.set(null);
      return { kind: 'unavailable' };
    }
    this.publication.set({ owner, status: result.kind });
    return result;
  }
}
