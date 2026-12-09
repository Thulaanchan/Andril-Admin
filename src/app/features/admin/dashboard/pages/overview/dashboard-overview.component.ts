import { Component, input, output } from '@angular/core';
import { DashboardView, MODULE_PRESENTATION } from '../../models/dashboard-view';
import { ModuleScope } from '../../../../../core/models/module-scope/module-scope';
import { PageHeaderComponent } from '../../../../../shared/components/page-header/page-header.component';
import { StatCardComponent } from '../../../../../shared/components/stat-card/stat-card.component';
import { EmptyStateComponent } from '../../../../../shared/components/empty-state/empty-state.component';
import { StatusBadgeComponent } from '../../../../../shared/components/status-badge/status-badge.component';
import { AlertBannerComponent } from '../../../../../shared/components/alert-banner/alert-banner.component';
import { PermissionDeniedComponent } from '../../../../../shared/components/permission-denied/permission-denied.component';
import { LoadingSkeletonComponent } from '../../../../../shared/components/loading-skeleton/loading-skeleton.component';
import { BreadcrumbsComponent } from '../../../shell/components/breadcrumbs/breadcrumbs.component';
@Component({
  selector: 'app-dashboard-overview',
  standalone: true,
  imports: [
    PageHeaderComponent,
    StatCardComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
    AlertBannerComponent,
    PermissionDeniedComponent,
    LoadingSkeletonComponent,
    BreadcrumbsComponent,
  ],
  templateUrl: './dashboard-overview.component.html',
})
export class DashboardOverviewComponent {
  readonly view = input<DashboardView>({ status: 'unavailable' });
  readonly readinessOnly = input(false);
  readonly refreshEnabled = input(false);
  readonly refreshRequested = output<void>();
  readonly modules = MODULE_PRESENTATION;
  readonly cards = [
    { label: 'Total Registered Accounts', icon: '👥', tone: 'users' },
    { label: 'Active Core Modules', icon: '📦', tone: 'modules' },
    { label: 'Pending Moderation Items', icon: '🛡️', tone: 'queue' },
    { label: 'Revenue (30D)', icon: '💳', tone: 'finance' },
  ] as const;
  data() {
    return this.view().status === 'ready' ? this.view().data : undefined;
  }
  moduleData(module: ModuleScope) {
    return this.data()?.modules.find((item) => item.module === module);
  }
  color(module: ModuleScope): string {
    return module === 'learning' ? '#0284C7' : module === 'hobbies' ? '#D97706' : '#E11D48';
  }
  refresh(): void {
    if (this.refreshEnabled() && this.view().status !== 'loading') this.refreshRequested.emit();
  }
}
