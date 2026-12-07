import { Component, inject, signal } from '@angular/core';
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
  selector: 'app-report-details',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './report-details.component.html',
  styleUrl: './report-details.component.scss',
})
export class ReportDetailsComponent extends ReviewPresentation {
  private readonly moderationApi = inject(HttpModerationActionsApi);
  private readonly accessToken = inject(ADMIN_ACCESS_TOKEN);
  private readonly sessionBoundary = inject(SessionBoundary);

  readonly actionStatus = signal<
    'idle' | 'submitting' | 'verified' | 'denied' | 'not-found' | 'unavailable'
  >('idle');
  readonly selectedModuleScope = signal<ModuleScope>('social');
  readonly selectedDecisionKind = signal<number>(1);

  canCaseAction(permission: 'moderation.case.assign' | 'moderation.case.read' | 'moderation.case.decide'): boolean {
    return !!this.authorizedToken(permission, this.selectedModuleScope());
  }

  async triggerAssignCase(): Promise<ModerationActionResult> {
    const caseId = this.resourceId() ?? this.view().data?.resourceId ?? '';
    return this.assignCase(caseId, { moduleScope: this.selectedModuleScope() });
  }

  async triggerInspectEvidence(): Promise<ModerationActionResult> {
    const caseId = this.resourceId() ?? this.view().data?.resourceId ?? '';
    return this.inspectEvidence(caseId, { moduleScope: this.selectedModuleScope() });
  }

  async triggerRecordDecision(): Promise<ModerationActionResult> {
    const caseId = this.resourceId() ?? this.view().data?.resourceId ?? '';
    return this.recordDecision(caseId, {
      decisionId: crypto.randomUUID(),
      moduleScope: this.selectedModuleScope(),
      decisionKind: this.selectedDecisionKind(),
    });
  }

  private authorizedToken(permission: string, moduleScope: ModuleScope): string | null {
    if (
      !this.sessionBoundary.hasSession() ||
      !this.sessionBoundary.allows(permission, moduleScope)
    ) {
      return null;
    }
    return this.accessToken();
  }

  async assignCase(
    caseId: string,
    payload: { moduleScope: ModuleScope; expectedRevision?: number },
  ): Promise<ModerationActionResult> {
    const token = this.authorizedToken('moderation.case.assign', payload.moduleScope);
    if (!token) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    this.actionStatus.set('submitting');
    const res = await this.moderationApi.assignCase(caseId, payload, token);
    this.actionStatus.set(res.kind);
    return res;
  }

  async inspectEvidence(
    caseId: string,
    payload: { moduleScope: ModuleScope; expectedEvidenceRevision?: number },
  ): Promise<ModerationActionResult> {
    const token = this.authorizedToken('moderation.case.read', payload.moduleScope);
    if (!token) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    this.actionStatus.set('submitting');
    const res = await this.moderationApi.inspectEvidence(caseId, payload, token);
    this.actionStatus.set(res.kind);
    return res;
  }

  async recordDecision(
    caseId: string,
    payload: {
      decisionId: string;
      moduleScope: ModuleScope;
      decisionKind: number;
      expectedRevision?: number;
    },
  ): Promise<ModerationActionResult> {
    const token = this.authorizedToken('moderation.case.decide', payload.moduleScope);
    if (!token) {
      this.actionStatus.set('denied');
      return { kind: 'denied' };
    }
    this.actionStatus.set('submitting');
    const res = await this.moderationApi.recordCaseDecision(caseId, payload, token);
    this.actionStatus.set(res.kind);
    return res;
  }
}
