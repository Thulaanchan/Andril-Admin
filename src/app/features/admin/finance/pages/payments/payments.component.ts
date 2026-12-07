import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../models/review-policy';
import { Component, input, effect, inject, signal, untracked } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import {
  EconomyReconciliationResult,
  HttpEconomyReconciliationApi,
} from '../../../../../core/api/adapters/http-economy-reconciliation-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './payments.component.html',
  styleUrl: './payments.component.scss',
})
export class PaymentsComponent extends ReviewPresentation {
  private readonly reconciliationApi = inject(HttpEconomyReconciliationApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly sessionBoundary = inject(SessionBoundary);

  readonly reconciliationStatus = signal<
    'idle' | 'loading' | 'verified' | 'denied' | 'not-found' | 'unavailable'
  >('idle');

  override readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, raw?.data?.authorizedModules ?? [], 'AD18') },
  );
  constructor() {
    super();
    effect(() => {
      const id = this.reviewResource();
      const rows = this.filteredRows();
      if (id && !rows.some((row) => row.id === id))
        untracked(() => {
          this.reviewOpen.set(false);
          this.reviewResource.set('');
        });
    });
  }
  override openReview(label: string, id = ''): void {
    if (id && !this.filteredRows().some((row) => row.id === id)) return;
    super.openReview(label, id);
  }

  canLoadReconciliation(): boolean {
    return (
      this.sessionBoundary.hasSession() &&
      this.sessionBoundary.allows('finance.reconciliation.read') &&
      !!this.accessToken()
    );
  }

  async triggerReconciliation(): Promise<EconomyReconciliationResult> {
    return this.loadReconciliation();
  }

  async loadReconciliation(options?: {
    limit?: number;
    offset?: number;
  }): Promise<EconomyReconciliationResult> {
    if (
      !this.sessionBoundary.hasSession() ||
      !this.sessionBoundary.allows('finance.reconciliation.read')
    ) {
      this.reconciliationStatus.set('denied');
      return { kind: 'denied' };
    }
    const token = this.accessToken();
    if (!token) {
      this.reconciliationStatus.set('denied');
      return { kind: 'denied' };
    }
    this.reconciliationStatus.set('loading');
    const res = await this.reconciliationApi.readReconciliation(token, options);
    this.reconciliationStatus.set(res.kind);
    return res;
  }
}
