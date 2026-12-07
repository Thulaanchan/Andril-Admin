import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { AdminReadResult } from '../../../../core/api/adapters/admin-read-result';
import { AuthState } from '../../../../core/models/auth/auth-state';
import { AdminRead } from '../../../../core/services/auth/admin-reads';
import { SupabaseAdminProvider } from '../../../../core/services/auth/supabase-admin-provider';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { AdminShellComponent } from '../layout/admin-shell.component';

type State = AdminReadResult | { kind: 'loading' };

@Component({
  selector: 'app-protected-admin-read',
  standalone: true,
  imports: [AdminShellComponent, DatePipe],
  template: `
    <app-admin-shell [activeNavigation]="read() === 'health' ? 'health-monitoring' : 'audit'">
      <section aria-labelledby="admin-read-heading">
        <h1 id="admin-read-heading">
          {{ read() === 'health' ? 'System Health Summary' : 'Admin Grant and Revocation History' }}
        </h1>
        @if (read() === 'grantAudit') {
          <p>Recent changes to Admin permissions. This view covers grant and revocation events only.</p>
        }
        @let result = view();
        @switch (result.kind) {
          @case ('loading') { <p role="status">Loading…</p> }
          @case ('unauthorized') { <p role="status">Your session is unavailable. Sign in again to continue.</p> }
          @case ('forbidden') { <p role="status">Your session does not have access to this view.</p> }
          @case ('unavailable') { <p role="status">The backend could not provide this information.</p> }
          @case ('empty') { <p role="status">No Admin grant or revocation events were returned.</p> }
          @case ('ready') {
            @if ('health' in result) {
              <dl>
                <dt>Admin endpoint status</dt><dd>Ready</dd>
                <dt>Checked at (UTC)</dt><dd>{{ result.health.checkedAtUtc | date:'medium':'UTC' }}</dd>
                <dt>Reported modules</dt><dd>{{ result.health.modules.join(', ') || 'None reported' }}</dd>
              </dl>
            } @else {
              <table>
                <caption>Admin grant and revocation events</caption>
                <thead><tr>
                  <th scope="col">Recorded at (UTC)</th><th scope="col">Operation</th>
                  <th scope="col">Permission</th><th scope="col">Scope</th>
                </tr></thead>
                <tbody>
                  @for (entry of result.entries; track $index) {
                    <tr>
                      <td>{{ entry.recordedAtUtc | date:'medium':'UTC' }}</td><td>{{ entry.operation }}</td>
                      <td>{{ entry.permission }}</td><td>{{ entry.moduleScope ?? 'Global' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          }
        }
      </section>
    </app-admin-shell>
  `,
  styles: `
    section { padding: 1.5rem; }
    table { width: 100%; border-collapse: collapse; text-align: start; }
    th, td { padding: 0.75rem; text-align: start; border-bottom: 1px solid currentColor; }
    caption { text-align: start; margin-bottom: 0.5rem; }
    dt { font-weight: 600; margin-top: 0.75rem; }
    dd { margin-inline-start: 0; }
  `,
})
export class ProtectedAdminReadComponent {
  readonly read = input.required<AdminRead>();
  private readonly session = inject(SessionBoundary);
  private readonly provider = inject(SupabaseAdminProvider);
  private readonly state = signal<{ owner: AuthState; read: AdminRead; result: State } | null>(null);

  readonly view = computed<State>(() => {
    const owner = this.session.state();
    if (owner.status !== 'authenticated' || !owner.session || owner.session.expiresAt <= Date.now())
      return { kind: 'unauthorized' };
    const current = this.state();
    return current?.owner === owner && current.read === this.read() ? current.result : { kind: 'loading' };
  });

  constructor() {
    effect((onCleanup) => {
      const owner = this.session.state();
      const read = this.read();
      if (owner.status !== 'authenticated' || !owner.session) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      const publish = (result: AdminReadResult) => {
        if (!controller.signal.aborted && this.session.state() === owner)
          this.state.set({ owner, read, result });
      };
      void this.provider.readReview(read, owner.session, controller.signal).then(
        publish,
        () => publish({ kind: 'unavailable' }),
      );
    });
  }
}
