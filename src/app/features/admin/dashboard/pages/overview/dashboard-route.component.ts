import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { DashboardOverviewComponent } from './dashboard-overview.component';
import { DashboardBoundary } from '../../services/dashboard-boundary';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
@Component({
  selector: 'app-dashboard-route',
  standalone: true,
  imports: [AdminShellComponent, DashboardOverviewComponent],
  template: `<app-admin-shell (logoutRequested)="logout()"
    ><app-dashboard-overview [view]="data.state()" (refreshRequested)="data.load()"
  /></app-admin-shell>`,
})
export class DashboardRouteComponent {
  readonly data = inject(DashboardBoundary);
  private readonly session = inject(SessionBoundary);
  private readonly router = inject(Router);
  constructor() {
    void this.data.load();
  }
  async logout(): Promise<void> {
    this.data.clear();
    this.session.logout();
    await this.router.navigateByUrl('/auth/login');
  }
}
