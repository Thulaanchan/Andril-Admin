import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { AuthState } from '../../../../core/models/auth/auth-state';
import { SupabaseAdminProvider } from '../../../../core/services/auth/supabase-admin-provider';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { ProtectedAdminReadComponent } from './protected-admin-read.component';

describe('Protected Admin read view', () => {
  it('renders only grant lifecycle metadata and clears existing rows on session revocation', async () => {
    const state = signal<AuthState>({
      status: 'authenticated',
      session: {
        subject: 'subject',
        sessionId: 'session',
        expiresAt: Date.now() + 60000,
        grants: [{ permission: 'admin.audit.read' }],
      },
    });
    const readReview = vi.fn().mockResolvedValue({
      kind: 'ready',
      entries: [
        {
          permission: 'safety.ai.review',
          moduleScope: 'social',
          operation: 'Revoke',
          recordedAtUtc: '2026-12-07T03:10:00Z',
          intentHash: 'must never render',
        },
      ],
    });
    TestBed.configureTestingModule({
      imports: [ProtectedAdminReadComponent],
      providers: [
        provideRouter([]),
        { provide: SessionBoundary, useValue: { state } },
        { provide: SupabaseAdminProvider, useValue: { readReview, readEnabled: () => true } },
      ],
    });
    const fixture = TestBed.createComponent(ProtectedAdminReadComponent);
    fixture.componentRef.setInput('read', 'grantAudit');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Admin Grant and Revocation History');
    expect(fixture.nativeElement.querySelector('td:nth-child(4)').textContent).toContain('social');
    expect(fixture.nativeElement.textContent).not.toContain('must never render');
    state.set({ status: 'denied' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Sign in again');
  });

  function setup(read: 'health' | 'grantAudit' = 'grantAudit', enabled = true) {
    const session = {
      subject: 'subject',
      sessionId: 'session',
      expiresAt: Date.now() + 60000,
      grants: [{ permission: read === 'health' ? 'system.health.read' : 'admin.audit.read' }],
    };
    const state = signal<AuthState>({ status: 'authenticated', session });
    const readReview = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: SessionBoundary, useValue: { state } },
        { provide: SupabaseAdminProvider, useValue: { readReview, readEnabled: () => enabled } },
      ],
    });
    const fixture = TestBed.createComponent(ProtectedAdminReadComponent);
    fixture.componentRef.setInput('read', read);
    return { fixture, state, session, readReview };
  }

  it.each([
    ['health', 'Admin endpoint readiness checked.'],
    ['grantAudit', 'Admin grant and revocation history loaded.'],
  ] as const)('keeps the %s status region mounted across refresh and denial', async (read, message) => {
    const { fixture, readReview, state, session } = setup(read);
    readReview.mockResolvedValueOnce(
      read === 'health'
        ? { kind: 'ready', health: { checkedAtUtc: '2026-12-07T03:10:00Z', modules: [] } }
        : { kind: 'ready', entries: [] },
    );
    readReview.mockResolvedValueOnce({ kind: 'unavailable' });
    fixture.detectChanges();

    const section: HTMLElement = fixture.nativeElement.querySelector(
      'section[aria-labelledby=admin-read-heading]',
    );
    const getStatus = () => section.querySelector<HTMLElement>('[role=status]')!;
    const status = getStatus();
    expect(status.textContent?.trim()).toBe('Loading…');
    expect(status.getAttribute('aria-atomic')).toBe('true');

    await fixture.whenStable();
    fixture.detectChanges();
    expect(getStatus()).toBe(status);
    expect(status.textContent?.trim()).toBe(message);
    expect(status.classList.contains('sr-only')).toBe(true);

    section.querySelector('button')!.click();
    fixture.detectChanges();
    expect(getStatus()).toBe(status);
    expect(status.textContent?.trim()).toBe('Loading…');
    expect(status.classList.contains('sr-only')).toBe(false);

    await fixture.whenStable();
    fixture.detectChanges();
    expect(getStatus()).toBe(status);
    expect(status.textContent?.trim()).toBe(
      read === 'health'
        ? 'Current readiness is unknown.'
        : 'The backend could not provide this information.',
    );

    state.set({ status: 'authenticated', session: { ...session, grants: [] } });
    fixture.detectChanges();
    expect(getStatus()).toBe(status);
    expect(status.textContent?.trim()).toBe('Your session does not have access to this view.');
  });

  it('guards duplicate refresh and clears stale rows before a failed refresh', async () => {
    const { fixture, readReview } = setup();
    readReview
      .mockResolvedValueOnce({
        kind: 'ready',
        entries: [
          {
            permission: 'admin.audit.read',
            moduleScope: null,
            operation: 'Grant',
            recordedAtUtc: '2026-12-07T03:10:00Z',
          },
        ],
      })
      .mockResolvedValueOnce({ kind: 'unavailable' });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('table')).toBeTruthy();
    const component = fixture.componentInstance;
    const page: HTMLElement = fixture.nativeElement;
    const refresh = page.querySelector<HTMLButtonElement>(
      'section[aria-labelledby=admin-read-heading] button',
    )!;
    refresh.click();
    refresh.click();
    expect(component.view().kind).toBe('loading');
    fixture.detectChanges();
    expect(refresh.disabled).toBe(true);
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('backend could not provide');
    expect(refresh.disabled).toBe(false);
    expect(readReview).toHaveBeenCalledTimes(2);
    expect(
      [
        ...fixture.nativeElement.querySelectorAll(
          'section[aria-labelledby=admin-read-heading] button',
        ),
      ].map((button) => (button as HTMLButtonElement).textContent?.trim()),
    ).toEqual(['Refresh audit records']);
  });

  it('aborts the pending protected read when the view is destroyed', () => {
    const { fixture, readReview } = setup();
    readReview.mockImplementation((_read, _session, signal: AbortSignal) =>
      new Promise((resolve) => {
        signal.addEventListener('abort', () => resolve({ kind: 'unavailable' }), { once: true });
      }),
    );
    fixture.detectChanges();
    expect(readReview).toHaveBeenCalledOnce();
    const signal: AbortSignal = readReview.mock.calls[0][2];
    expect(signal.aborted).toBe(false);

    fixture.destroy();

    expect(signal.aborted).toBe(true);
  });

  it('preserves exact UTC timestamps for otherwise identical actions recorded within one second', async () => {
    const { fixture, readReview } = setup();
    const times = ['2026-12-07T03:10:00.1234560Z', '2026-12-07T03:10:00.1234561Z'];
    readReview.mockResolvedValue({
      kind: 'ready', entries: times.map((recordedAtUtc) => ({
        recordedAtUtc, permission: 'system.health.read', moduleScope: null, operation: 'Grant',
      })),
    });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    const page: HTMLElement = fixture.nativeElement;
    expect([...page.querySelectorAll<HTMLTimeElement>('tbody time')].map((time) => [time.dateTime, time.textContent?.trim()]))
      .toEqual(times.map((time) => [time, time]));
  });

  it('drops a late response after a session replacement and masks expiry and revoked grants', async () => {
    const { fixture, readReview, state, session } = setup();
    let finish!: (result: unknown) => void;
    readReview
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finish = resolve;
        }),
      )
      .mockResolvedValueOnce({ kind: 'empty' });
    fixture.detectChanges();
    state.set({ status: 'authenticated', session: { ...session, sessionId: 'replacement' } });
    expect(fixture.componentInstance.view().kind).toBe('loading');
    fixture.detectChanges();
    finish({ kind: 'ready', entries: [] });
    await fixture.whenStable();
    expect(fixture.componentInstance.view().kind).toBe('empty');
    state.set({ status: 'authenticated', session: { ...session, grants: [] } });
    expect(fixture.componentInstance.view().kind).toBe('forbidden');
    fixture.componentInstance.refresh();
    state.set({ status: 'expired' });
    expect(fixture.componentInstance.view().kind).toBe('expired');
    fixture.componentInstance.refresh();
    expect(readReview).toHaveBeenCalledTimes(2);
  });

  const checkedAtUtc = '2026-12-07T03:10:00Z';
  const health = {
    kind: 'ready',
    health: { checkedAtUtc, modules: ['learning', 'social'], host: 'hidden-host' },
  };

  it.each([
    { grants: [] },
    { grants: [{ permission: 'admin.audit.read' }] },
    { grants: [{ permission: 'system.health.read', module: 'social' as const }] },
  ])('denies health without the exact global grant', ({ grants }) => {
    const { fixture, state, session, readReview } = setup('health');
    state.set({ status: 'authenticated', session: { ...session, grants } });
    fixture.detectChanges();
    expect(fixture.componentInstance.view().kind).toBe('forbidden');
    fixture.componentInstance.refresh();
    expect(readReview).not.toHaveBeenCalled();
  });
  it('shows the disabled state without loading or refreshing when health is opted out', async () => {
    const { fixture, readReview } = setup('health', false);
    fixture.detectChanges();
    expect(fixture.componentInstance.view().kind).toBe('disabled');
    expect(fixture.nativeElement.textContent).toContain('has not enabled');
    fixture.componentInstance.refresh();
    expect(readReview).not.toHaveBeenCalled();
  });

  it('clears health immediately, prevents duplicate refreshes and accepts only the new result', async () => {
    const { fixture, readReview, state, session } = setup('health');
    const fresh = '2026-12-07T03:11:00Z';
    readReview
      .mockResolvedValueOnce(health)
      .mockResolvedValueOnce({ kind: 'invalid-response' })
      .mockResolvedValueOnce({
        kind: 'ready',
        health: { checkedAtUtc: fresh, modules: ['hobbies'] },
      });
    expect(fixture.componentInstance.view().kind).toBe('initial');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('time').dateTime).toBe(checkedAtUtc);
    expect(fixture.nativeElement.textContent).toContain('Module inventory');
    expect(fixture.nativeElement.textContent).not.toContain('hidden-host');
    const component = fixture.componentInstance;
    component.refresh();
    component.refresh();
    expect(component.view().kind).toBe('loading');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('time')).toBeNull();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(component.view().kind).toBe('invalid-response');
    expect(fixture.nativeElement.textContent).toContain('readiness response could not be verified');
    expect(fixture.nativeElement.querySelector('time')).toBeNull();
    expect(readReview).toHaveBeenCalledTimes(2);
    component.refresh();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('time').dateTime).toBe(fresh);
    state.set({ status: 'authenticated', session: { ...session, grants: [] } });
    expect(component.view().kind).toBe('forbidden');
    state.set({ status: 'unauthenticated' });
    expect(component.view().kind).toBe('unauthorized');
  });

  it('discards late health data after session replacement and does not refresh after expiry', async () => {
    const { fixture, readReview, state, session } = setup('health');
    let finish!: (result: unknown) => void;
    readReview
      .mockReturnValueOnce(
        new Promise((resolve) => {
          finish = resolve;
        }),
      )
      .mockResolvedValueOnce({ kind: 'unavailable' });
    fixture.detectChanges();
    state.set({ status: 'authenticated', session: { ...session, sessionId: 'replacement' } });
    fixture.detectChanges();
    finish(health);
    await fixture.whenStable();
    expect(fixture.componentInstance.view().kind).toBe('unavailable');
    state.set({ status: 'expired' });
    expect(fixture.componentInstance.view().kind).toBe('expired');
    fixture.componentInstance.refresh();
    expect(readReview).toHaveBeenCalledTimes(2);
  });

  it('shows unknown readiness after a transport failure and only restores Ready from a successful retry', async () => {
    const { fixture, readReview } = setup('health');
    readReview.mockResolvedValueOnce(health)
      .mockRejectedValueOnce(new Error('sensitive transport detail'))
      .mockResolvedValueOnce(health);
    const page: HTMLElement = fixture.nativeElement;
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    expect(page.querySelector('dd')?.textContent).toBe('Ready');
    fixture.componentInstance.refresh();
    await settle();
    expect(page.querySelector('dd')).toBeNull();
    expect(page.textContent).toContain('Current readiness is unknown.');
    expect(page.textContent).not.toContain('sensitive transport detail');
    expect(fixture.componentInstance.canRefresh()).toBe(true);
    fixture.componentInstance.refresh();
    await settle();
    expect(page.querySelector('dd')?.textContent).toBe('Ready');
  });
});
