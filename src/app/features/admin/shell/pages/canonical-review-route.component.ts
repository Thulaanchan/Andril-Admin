import { Component, computed, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, ParamMap } from '@angular/router';
import {
  ADMIN_REVIEW_MINIMIZER,
  AdminReviewBoundary,
} from '../../../../core/api/adapters/admin-review-boundary';
import { CanonicalReviewComponent } from '../../../../shared/components/canonical-review/canonical-review.component';
import { CanonicalReview } from '../../../../shared/components/canonical-review/canonical-review.model';
import { projectSafeReviewStatus } from '../../../../shared/components/operational-review-console/operational-review-state.component';
import { ReviewView } from '../../../../shared/components/review-presentation/review-view';

export function reviewResourceId(value: string | null): string | null {
  return value && /^[A-Za-z0-9][A-Za-z0-9_-]{0,95}$/.test(value) ? value : null;
}

export function reviewSegmentTab(params: ParamMap): 'overview' | 'usage' | 'history' {
  const [tab, extra] = params.getAll('tab');
  if (extra !== undefined) return 'overview';
  return tab === 'usage' || tab === 'history' ? tab : 'overview';
}

@Component({
  selector: 'app-canonical-review-route',
  imports: [CanonicalReviewComponent],
  providers: [
    AdminReviewBoundary,
    { provide: ADMIN_REVIEW_MINIMIZER, useValue: projectSafeReviewStatus },
  ],
  template: `
    @for (page of [config()]; track page.id + ':' + (resourceId() ?? '')) {
      <app-canonical-review
        [config]="page"
        [view]="view()"
        [segmentTabs]="tabs !== undefined"
        [activeTab]="activeTab()"
      />
    }
  `,
})
export class CanonicalReviewRouteComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly boundary = inject(AdminReviewBoundary);
  private readonly data = this.route.snapshot.data;
  private readonly params = toSignal(this.route.paramMap, { requireSync: true });
  private readonly query = toSignal(this.route.queryParamMap, { requireSync: true });

  readonly tabs = this.data['segmentTabs'] as
    Readonly<Record<'usage' | 'history', CanonicalReview>> | undefined;
  readonly resourceId = computed(() =>
    reviewResourceId(this.params().get(this.data['resourceParameter'] ?? 'id')),
  );
  readonly activeTab = computed(() => (this.tabs ? reviewSegmentTab(this.query()) : 'overview'));
  readonly config = computed(() => {
    const tab = this.activeTab();
    return tab === 'overview' ? (this.data['review'] as CanonicalReview) : this.tabs![tab];
  });
  readonly view = computed<ReviewView>(() =>
    this.data['resource'] && !this.resourceId() ? { status: 'not-found' } : this.boundary.state(),
  );

  constructor() {
    effect(() => {
      const screen = this.config().id;
      const resourceId = this.resourceId();
      this.boundary.clear();
      if (this.data['resource'] && !resourceId) return;
      void this.boundary.load({ screen, ...(resourceId ? { resourceId } : {}) });
    });
  }
}
