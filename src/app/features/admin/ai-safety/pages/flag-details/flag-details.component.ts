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
import { isNonEmptyUuid } from '../../../../../core/api/adapters/api-field-validation';
import { AuthState } from '../../../../../core/models/auth/auth-state';

interface DecisionFlag {
  readonly owner: AuthState;
  readonly flagId: string;
  readonly expectedRevision: number;
}

interface ReviewedDecision {
  readonly flag: DecisionFlag;
  readonly status: AiSafetyDecisionStatus;
}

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
  readonly notice = signal<{ kind: 'info' | 'error'; text: string } | null>(null);
  readonly receipt = signal<AiSafetyDecisionReceipt | null>(null);
  private readonly session = inject(SessionBoundary);
  private readonly decisionApi = inject(HttpAiSafetyDecisionApi);
  private readonly boundary = inject(AdminReviewBoundary, { optional: true });
  private readonly reviewed = signal<ReviewedDecision | null>(null);
  private readonly pending = signal<ReviewedDecision | null>(null);
  private readonly submittedFlag = signal<DecisionFlag | null>(null);
  private readonly decisionFlag = computed<DecisionFlag | null>(() => {
    const data = this.minimized().data;
    const rawRevision = data?.fields['revision']?.value;
    const expectedRevision = rawRevision === undefined ? NaN : Number(rawRevision);
    const evidenceRevision = Number(data?.fields['evidenceRevision']?.value);
    if (
      !this.resourceMatches() ||
      data?.resourceModule !== 'social' ||
      !isNonEmptyUuid(data.resourceId) ||
      data.resourceId !== this.resourceId() ||
      data.fields['decisionStatus']?.value !== 'PendingHumanReview' ||
      !Number.isSafeInteger(expectedRevision) ||
      expectedRevision < 1 ||
      expectedRevision >= Number.MAX_SAFE_INTEGER ||
      !Number.isSafeInteger(evidenceRevision) ||
      evidenceRevision < 1 ||
      !this.boundary ||
      !this.decisionApi.enabled ||
      !this.session.allows('safety.ai.review', 'social')
    ) return null;
    return { owner: this.session.state(), flagId: data.resourceId, expectedRevision };
  });
  readonly canDecide = computed(() => {
    const flag = this.decisionFlag();
    const submitted = this.submittedFlag();
    return flag !== null && (
      submitted?.owner !== flag.owner || submitted.flagId !== flag.flagId ||
      flag.expectedRevision > submitted.expectedRevision
    );
  });
  readonly confirmation = computed(() => {
    const reviewed = this.reviewed();
    return reviewed?.flag === this.decisionFlag() && reviewed?.status === this.selectedDecision()
      ? reviewed
      : null;
  });
  readonly confirmationOpen = computed(() => this.confirmation() !== null);
  readonly submitting = computed(() => this.pending() !== null);

  constructor() {
    super();
    let previousOwner = this.session.state();
    let previousFlag = this.resourceId();
    effect(() => {
      const owner = this.session.state();
      const flagId = this.resourceId();
      const status = this.view().status;
      const contextChanged = owner !== previousOwner || flagId !== previousFlag;
      if (contextChanged) {
        previousOwner = owner;
        previousFlag = flagId;
        this.pending.set(null);
        this.submittedFlag.set(null);
      }
      if (contextChanged || status !== 'ready') {
        this.clearSelection();
        this.notice.set(null);
        this.receipt.set(null);
      }
    });
  }

  private clearSelection(): void {
    this.reviewed.set(null);
    this.selectedDecision.set(null);
  }

  selectDecision(status: AiSafetyDecisionStatus): void {
    if (!this.canDecide() || this.confirmationOpen() || this.submitting() || this.receipt()) return;
    if (!AI_SAFETY_DECISIONS.includes(status)) return;
    this.selectedDecision.set(status);
  }

  reviewSelectedDecision(): void {
    const flag = this.decisionFlag();
    const status = this.selectedDecision();
    if (!flag || !status || !this.canDecide() || this.submitting() || this.receipt()) return;
    this.reviewed.set({ flag, status });
  }

  cancelConfirmation(): void {
    if (this.submitting()) return;
    this.clearSelection();
  }

  async confirmDecision(): Promise<void> {
    const review = this.confirmation();
    if (!review || this.submitting() || this.receipt() || !this.isCurrent(review)) return;
    const { flagId, expectedRevision } = review.flag;
    let decisionId: string;
    try {
      decisionId = crypto.randomUUID();
    } catch {
      this.clearSelection();
      this.notice.set({ kind: 'error', text: 'A secure decision identifier is unavailable. No decision was sent.' });
      return;
    }
    this.pending.set(review);
    this.submittedFlag.set(review.flag);
    this.notice.set(null);
    try {
      let result: AiSafetyDecisionResult;
      try {
        result = await this.decisionApi.record({
          flagId, moduleScope: 'social', decisionStatus: review.status, expectedRevision, decisionId,
        });
      } catch {
        result = { kind: 'unavailable' };
      }
      if (this.pending() !== review || !this.isCurrent(review)) return;
      this.clearSelection();
      try {
        await this.boundary?.load({ screen: 'AD16', resourceId: flagId });
        if (this.pending() !== review || !this.isCurrent(review)) return;
        if (result.kind === 'verified' && !this.refreshedFlagMatches(review, result.receipt)) {
          this.notice.set({ kind: 'error', text: 'The refreshed flag did not confirm the decision. Reload it before trying again.' });
          return;
        }
        this.showOutcome(result);
      } catch {
        if (this.pending() !== review || !this.isCurrent(review)) return;
        this.notice.set({ kind: 'error', text: 'The flag could not be refreshed. Reload it before trying again.' });
      }
    } finally {
      if (this.pending() === review) {
        this.clearSelection();
        this.pending.set(null);
      }
    }
  }

  private isCurrent(review: ReviewedDecision): boolean {
    return this.session.state() === review.flag.owner &&
      this.resourceId() === review.flag.flagId &&
      this.decisionApi.enabled &&
      this.session.allows('safety.ai.review', 'social');
  }

  private refreshedFlagMatches(review: ReviewedDecision, receipt: AiSafetyDecisionReceipt): boolean {
    const view = this.boundary?.state();
    const data = view?.data;
    return view?.status === 'ready' && data?.screen === 'AD16' &&
      data.resourceId === review.flag.flagId && data.resourceModule === 'social' &&
      data.fields['decisionStatus']?.value === receipt.decisionStatus &&
      data.fields['revision']?.value === String(receipt.revision) &&
      data.fields['decidedAtUtc']?.value === receipt.decidedAtUtc;
  }

  private showOutcome(result: AiSafetyDecisionResult): void {
    if (result.kind === 'verified') {
      this.receipt.set(result.receipt);
      this.notice.set({ kind: 'info', text: 'Human decision recorded and verified against a fresh flag read.' });
    } else if (result.kind === 'conflict') {
      this.notice.set({ kind: 'error', text: 'The flag changed before this decision was accepted. Review the current flag before trying again.' });
    } else if (result.kind === 'denied') {
      this.notice.set({ kind: 'error', text: 'Reviewer authorization or current MFA was denied. No decision receipt was accepted.' });
    } else if (result.kind === 'not-found') {
      this.notice.set({ kind: 'error', text: 'The flag is no longer available in this authorized scope.' });
    } else {
      this.notice.set({ kind: 'error', text: 'The decision outcome could not be verified. Review the flag before trying again.' });
    }
  }

  stateTitle(): string {
    if (this.view().status === 'ready' && !this.resourceMatches()) return 'Flag not found';
    return this.stateMessage();
  }
}
