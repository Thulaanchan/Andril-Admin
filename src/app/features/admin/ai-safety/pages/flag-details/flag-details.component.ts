import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../models/review-policy';
import { Component, inject, input, signal } from '@angular/core';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import {
  HttpModerationActionsApi,
  ModerationActionResult,
} from '../../../../../core/api/adapters/http-moderation-actions-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { ModuleScope } from '../../../../../core/models/module-scope/module-scope';
@Component({
  selector: 'app-flag-details',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './flag-details.component.html',
  styleUrl: './flag-details.component.scss',
})
export class FlagDetailsComponent extends ReviewPresentation {
  private readonly moderationApi = inject(HttpModerationActionsApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly sessionBoundary = inject(SessionBoundary);

  readonly actionStatus = signal<
    'idle' | 'submitting' | 'verified' | 'denied' | 'not-found' | 'unavailable'
  >('idle');
  readonly selectedOutcome = signal<'approve' | 'escalate' | 'dismiss'>('dismiss');
  readonly selectedModuleScope = signal<ModuleScope>('social');

  override readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, raw?.data?.authorizedModules ?? []) },
  );

  canSubmitDecision(moduleScope: ModuleScope = this.selectedModuleScope()): boolean {
    return (
      this.sessionBoundary.hasSession() &&
      this.sessionBoundary.allows('safety.ai.review', moduleScope) &&
      !!this.accessToken()
    );
  }

  async submitOperatorDecision(): Promise<ModerationActionResult> {
    const flagId = this.resourceId() ?? this.view().data?.resourceId ?? '';
    if (!flagId) {
      this.actionStatus.set('not-found');
      return { kind: 'not-found' };
    }
    return this.submitDecision(flagId, {
      decisionId: crypto.randomUUID(),
      moduleScope: this.selectedModuleScope(),
      outcome: this.selectedOutcome(),
    });
  }

  async submitDecision(
    flagId: string,
    payload: { decisionId: string; moduleScope: ModuleScope; outcome: string },
  ): Promise<ModerationActionResult> {
    if (
      !this.sessionBoundary.hasSession() ||
      !this.sessionBoundary.allows('safety.ai.review', payload.moduleScope)
    ) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    const token = this.accessToken();
    if (!token) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    this.actionStatus.set('submitting');
    const res = await this.moderationApi.recordAiSafetyDecision(flagId, payload, token);
    this.actionStatus.set(res.kind);
    return res;
  }
}
