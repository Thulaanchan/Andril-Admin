import { Component, inject, signal } from '@angular/core';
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

  readonly publishStatus = signal<
    'idle' | 'submitting' | 'verified' | 'denied' | 'not-found' | 'unavailable'
  >('idle');
  readonly skillSlug = signal('');
  readonly skillDisplayName = signal('');
  readonly skillCategory = signal('General');

  canPublishCatalogue(): boolean {
    return (
      this.sessionBoundary.hasSession() &&
      this.sessionBoundary.allows('learning.catalogue.publish', 'learning') &&
      !!this.accessToken()
    );
  }

  async submitCataloguePublication(): Promise<LearningCatalogueAdminResult> {
    const categoryId = crypto.randomUUID();
    return this.publishLearningCatalogue(
      {
        revision: this.skillSlug().trim(),
        approvalReference: `admin-pub-${Date.now()}`,
        categories: [
          {
            categoryId,
            name: this.skillCategory().trim() || 'General',
          },
        ],
        skills: [
          {
            skillId: crypto.randomUUID(),
            categoryId,
            name: this.skillDisplayName().trim(),
            approved: true,
            status: 1,
          },
        ],
      },
      crypto.randomUUID(),
    );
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
    if (
      !this.sessionBoundary.hasSession() ||
      !this.sessionBoundary.allows('learning.catalogue.publish', 'learning')
    ) {
      this.publishStatus.set('denied');
      return { kind: 'denied' };
    }
    const token = this.accessToken();
    if (!token) {
      this.publishStatus.set('denied');
      return { kind: 'denied' };
    }
    this.publishStatus.set('submitting');
    const res = await this.catalogueApi.publishCatalogue(
      payload,
      idempotencyKey,
      token,
    );
    this.publishStatus.set(res.kind);
    return res;
  }
}
