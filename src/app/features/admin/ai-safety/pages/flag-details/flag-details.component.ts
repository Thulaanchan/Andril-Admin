import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectReview } from '../../models/review-policy';
import { ReviewPresentation } from '../../../../../shared/components/review-presentation/review-presentation';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { ModalComponent } from '../../../../../shared/components/modal/modal.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import {
  AI_SAFETY_DECISIONS,
  AiSafetyDecisionReceipt,
  AiSafetyDecisionResult,
  AiSafetyDecisionStatus,
  HttpAiSafetyDecisionApi,
} from '../../../../../core/api/adapters/http-ai-safety-decision-api';
import { AdminReviewBoundary } from '../../../../../core/api/adapters/admin-review-boundary';
import { isModuleScope } from '../../../../../core/models/module-scope/module-scope';

const decisionDescriptions: Readonly<Record<AiSafetyDecisionStatus, string>> = Object.freeze({
  Cleared: 'Record that human review cleared this flag.',
  ContentRemoved: 'Record a human decision that the associated content should be removed.',
  AccountRestricted: 'Record a human restriction decision for this flag.',
  Escalated: 'Record that a human reviewer escalated this flag.',
});

@Component({
  selector: 'app-flag-details',
  standalone: true,
  imports: [AdminShellComponent, ModalComponent, EmptyStateComponent, LoadingSkeletonComponent],
  templateUrl: './flag-details.component.html',
  styleUrl: './flag-details.component.scss',
})
export class FlagDetailsComponent extends ReviewPresentation {
  override readonly requiredModule = 'social' as const;
  override readonly view = input<ReviewView, ReviewView>(
    { status: 'unavailable' },
    { transform: (raw) => projectReview(raw, raw?.data?.authorizedModules ?? []) },
  );
  readonly decisionOptions = AI_SAFETY_DECISIONS.map((status) => ({
    status,
    description: decisionDescriptions[status],
  }));
  readonly selectedDecision = signal<AiSafetyDecisionStatus | null>(null);
  readonly confirmationOpen = signal(false);
  readonly submitting = signal(false);
  readonly notice = signal<{ kind: 'info' | 'error'; text: string } | null>(null);
  readonly receipt = signal<AiSafetyDecisionReceipt | null>(null);
  private readonly session = inject(SessionBoundary);
  private readonly decisionApi = inject(HttpAiSafetyDecisionApi);
  private readonly boundary = inject(AdminReviewBoundary, { optional: true });
  readonly canDecide = computed(() => {
    const data = this.minimized().data;
    const rawRevision = data?.fields['revision']?.value;
    const revision = rawRevision === undefined ? NaN : Number(rawRevision);
    return this.resourceMatches() &&
      data?.resourceModule === 'social' &&
      data.resourceId === this.resourceId() &&
      data.fields['decisionStatus']?.value === 'PendingHumanReview' &&
      Number.isSafeInteger(revision) && revision > 0 && revision < Number.MAX_SAFE_INTEGER &&
      this.decisionApi.enabled &&
      this.session.allows('safety.ai.review', 'social');
  });

  constructor() {
    super();
    let previousOwner = this.session.state();
    effect(() => {
      const owner = this.session.state();
      const status = this.view().status;
      this.resourceId();
      if (owner !== previousOwner) {
        previousOwner = owner;
        this.resetDecisionState();
      } else if (status !== 'ready') {
        this.resetDecisionState();
      }
    });
  }

  private resetDecisionState(): void {
    this.confirmationOpen.set(false);
    this.selectedDecision.set(null);
    this.notice.set(null);
    this.receipt.set(null);
    this.submitting.set(false);
  }

  selectDecision(status: AiSafetyDecisionStatus): void {
    if (!this.canDecide() || this.submitting() || this.receipt()) return;
    if (!AI_SAFETY_DECISIONS.includes(status)) return;
    this.selectedDecision.set(status);
  }

  reviewSelectedDecision(): void {
    if (!this.canDecide() || !this.selectedDecision() || this.submitting() || this.receipt()) return;
    this.confirmationOpen.set(true);
  }

  cancelConfirmation(): void {
    if (this.submitting()) return;
    this.confirmationOpen.set(false);
    this.selectedDecision.set(null);
  }

  async confirmDecision(): Promise<void> {
    if (!this.canDecide() || !this.selectedDecision() || this.submitting() || this.receipt()) return;
    const data = this.minimized().data;
    const flagId = data?.resourceId;
    const scope = data?.resourceModule;
    const revisionText = data?.fields['revision']?.value;
    const expectedRevision = revisionText === undefined ? NaN : Number(revisionText);
    if (!flagId || !isModuleScope(scope) || scope !== 'social' ||
        !Number.isSafeInteger(expectedRevision) || expectedRevision < 1 ||
        expectedRevision >= Number.MAX_SAFE_INTEGER) {
      this.notice.set({ kind: 'error', text: 'The current flag revision could not be verified. Reload the flag before deciding.' });
      this.confirmationOpen.set(false);
      void this.refreshAfterOutcome();
      return;
    }

    let decisionId: string;
    try {
      decisionId = crypto.randomUUID();
    } catch {
      this.notice.set({ kind: 'error', text: 'A secure decision identifier is unavailable. No decision was sent.' });
      return;
    }
    const owner = this.session.state();
    this.submitting.set(true);
    this.notice.set(null);
    const status = this.selectedDecision()!;
    let result: AiSafetyDecisionResult;
    try {
      result = await this.decisionApi.record({
        flagId,
        moduleScope: scope,
        decisionStatus: status,
        expectedRevision,
        decisionId,
      });
    } catch {
      result = { kind: 'unavailable' as const };
    }
    if (this.session.state() !== owner) {
      this.submitting.set(false);
      this.confirmationOpen.set(false);
      return;
    }

    this.submitting.set(false);
    this.confirmationOpen.set(false);
    this.selectedDecision.set(null);
    await this.refreshAfterOutcome();
    if (this.session.state() !== owner) return;

    if (result.kind === 'verified') {
      this.receipt.set(result.receipt);
      this.notice.set({ kind: 'info', text: 'Human decision recorded and verified against a fresh flag read.' });
    } else if (result.kind === 'conflict') {
      this.notice.set({ kind: 'error', text: 'The flag changed before this decision was accepted. The current revision has been reloaded.' });
    } else if (result.kind === 'denied') {
      this.notice.set({ kind: 'error', text: 'Reviewer authorization or current MFA was denied. No decision receipt was accepted.' });
    } else if (result.kind === 'not-found') {
      this.notice.set({ kind: 'error', text: 'The flag is no longer available in this authorized scope.' });
    } else {
      this.notice.set({ kind: 'error', text: 'The decision outcome could not be verified. The current flag was reloaded. Review it before trying again.' });
    }
  }

  private async refreshAfterOutcome(): Promise<void> {
    const resourceId = this.resourceId();
    if (!resourceId || !this.boundary) return;
    await this.boundary.load({ screen: 'AD16', resourceId });
  }

  stateTitle(): string {
    if (this.view().status === 'ready' && !this.resourceMatches()) return 'Flag not found';
    return this.stateMessage();
  }
}
