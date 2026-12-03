import { Component, inject } from '@angular/core';
import { AdminShellComponent } from '../../../shell/layout/admin-shell.component';
import { DashboardOverviewComponent } from './dashboard-overview.component';
import { DashboardBoundary } from '../../services/dashboard-boundary';
@Component({
  selector: 'app-dashboard-route',
  standalone: true,
  imports: [AdminShellComponent, DashboardOverviewComponent],
  template: `<app-admin-shell (logoutRequested)="data.clear()"
    ><app-dashboard-overview [view]="data.state()" (refreshRequested)="data.load()"
  /></app-admin-shell>`,
})
export class DashboardRouteComponent {
  readonly data = inject(DashboardBoundary);

  constructor() {
    void this.data.load();
  }
}
