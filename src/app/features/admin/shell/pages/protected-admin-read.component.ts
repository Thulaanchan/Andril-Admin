import { DatePipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { AdminReadResult } from '../../../../core/api/adapters/admin-read-result';
import { AuthState } from '../../../../core/models/auth/auth-state';
import { AdminRead, adminReads } from '../../../../core/services/auth/admin-reads';
import { SupabaseAdminProvider } from '../../../../core/services/auth/supabase-admin-provider';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { AdminShellComponent } from '../layout/admin-shell.component';

type State = AdminReadResult | { kind: 'initial' | 'loading' | 'expired' | 'disabled' };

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
          <p>
            Recent changes to Admin permissions. This view covers grant and revocation events only.
          </p>
        }
        <button class="btn-outline" type="button" [disabled]="!canRefresh()" (click)="refresh()">
          {{ read() === 'health' ? 'Refresh readiness' : 'Refresh audit records' }}
        </button>
        @let result = view();
        <p role="status" aria-atomic="true" [class.sr-only]="result.kind === 'ready'">
          {{ statusMessage() }}
        </p>
        @if (result.kind === 'ready') {
            @if (read() === 'health' && 'health' in result) {
              <dl>
                <dt>Admin endpoint status</dt>
                <dd>Ready</dd>
                <dt>Checked at (UTC)</dt>
                <dd>
                  <time [attr.datetime]="result.health.checkedAtUtc">{{
                    result.health.checkedAtUtc | date: 'medium' : 'UTC'
                  }}</time>
                </dd>
                <dt>Module inventory</dt>
                <dd>{{ result.health.modules.join(', ') || 'None reported' }}</dd>
              </dl>
              <p>
                Module inventory lists product areas. Individual service health requires separate
                checks.
              </p>
            } @else if (read() === 'grantAudit' && 'entries' in result) {
              <table>
                <caption>
                  Admin grant and revocation events
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Recorded at (UTC)</th>
                    <th scope="col">Operation</th>
                    <th scope="col">Permission</th>
                    <th scope="col">Scope</th>
                  </tr>
                </thead>
                <tbody>
                  @for (entry of result.entries; track $index) {
                    <tr>
                      <td><time [attr.datetime]="entry.recordedAtUtc">{{ entry.recordedAtUtc }}</time></td>
                      <td>{{ entry.operation }}</td>
                      <td>{{ entry.permission }}</td>
                      <td>{{ entry.moduleScope ?? 'Global' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
        }
      </section>
    </app-admin-shell>
  `,
  styles: `
    section {
      padding: 1.5rem;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      text-align: start;
    }
    th,
    td {
      padding: 0.75rem;
      text-align: start;
      border-bottom: 1px solid currentColor;
    }
    caption {
      text-align: start;
      margin-bottom: 0.5rem;
    }
    dt {
      font-weight: 600;
      margin-top: 0.75rem;
    }
    dd {
      margin-inline-start: 0;
    }
  `,
})
export class ProtectedAdminReadComponent {
  readonly read = input.required<AdminRead>();
  private readonly session = inject(SessionBoundary);
  private readonly provider = inject(SupabaseAdminProvider);
  private readonly request = signal(0);
  private readonly state = signal<{
    owner: AuthState;
    read: AdminRead;
    request: number;
    result: State;
  } | null>(null);

  private readonly authorized = computed(() => {
    const owner = this.session.state();
    return (
      owner.status === 'authenticated' &&
      !!owner.session &&
      owner.session.expiresAt > Date.now() &&
      owner.session.grants.some(
        (grant) =>
          grant.permission === adminReads[this.read()].permission && grant.module === undefined,
      )
    );
  });

  readonly view = computed<State>(() => {
    const owner = this.session.state();
    if (
      owner.status === 'expired' ||
      (owner.status === 'authenticated' && owner.session && owner.session.expiresAt <= Date.now())
    )
      return { kind: 'expired' };
    if (owner.status !== 'authenticated' || !owner.session) return { kind: 'unauthorized' };
    if (!this.authorized()) return { kind: 'forbidden' };
    if (!this.provider.readEnabled(this.read())) return { kind: 'disabled' };
    const current = this.state();
    if (!current) return { kind: 'initial' };
    return current.owner === owner &&
      current.read === this.read() &&
      current.request === this.request()
      ? current.result
      : { kind: 'loading' };
  });

  readonly statusMessage = computed(() => {
    const isHealth = this.read() === 'health';
    switch (this.view().kind) {
      case 'initial':
        return 'Preparing authorized read…';
      case 'expired':
        return 'Your session has expired. Sign in again to continue.';
      case 'disabled':
        return 'This deployment has not enabled the protected read.';
      case 'invalid-response':
        return `The ${isHealth ? 'readiness' : 'audit'} response could not be verified.`;
      case 'loading':
        return 'Loading…';
      case 'unauthorized':
        return 'Your session is unavailable. Sign in again to continue.';
      case 'forbidden':
        return 'Your session does not have access to this view.';
      case 'unavailable':
        return isHealth
          ? 'Current readiness is unknown.'
          : 'The backend could not provide this information.';
      case 'empty':
        return 'No Admin grant or revocation events were returned.';
      case 'ready':
        return isHealth
          ? 'Admin endpoint readiness checked.'
          : 'Admin grant and revocation history loaded.';
    }
  });

  readonly canRefresh = computed(() => {
    const kind = this.view().kind;
    return (
      this.provider.readEnabled(this.read()) &&
      this.authorized() &&
      ['ready', 'empty', 'unavailable', 'invalid-response'].includes(kind)
    );
  });

  refresh(): void {
    if (this.canRefresh()) this.request.update((request) => request + 1);
  }

  constructor() {
    effect((onCleanup) => {
      const owner = this.session.state();
      const read = this.read();
      const request = this.request();
      this.state.set(null);
      if (!this.authorized() || !owner.session || !this.provider.readEnabled(read)) return;
      const controller = new AbortController();
      onCleanup(() => controller.abort());
      this.state.set({ owner, read, request, result: { kind: 'loading' } });
      const publish = (result: AdminReadResult) => {
        if (
          !controller.signal.aborted &&
          this.session.state() === owner &&
          this.read() === read &&
          this.request() === request &&
          this.authorized() &&
          this.provider.readEnabled(read)
        )
          this.state.set({ owner, read, request, result });
      };
      void this.provider
        .readReview(read, owner.session, controller.signal)
        .then(publish, () => publish({ kind: 'unavailable' }));
    });
  }
}
