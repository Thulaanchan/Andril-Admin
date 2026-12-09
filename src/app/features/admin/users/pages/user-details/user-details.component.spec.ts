import { signal } from '@angular/core';
import { vi } from 'vitest';
import {
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewBoundary,
} from '../../../../../core/api/adapters/admin-review-boundary';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { UserDetailsComponent } from './user-details.component';
import { AD05_FIXTURE } from '../../../../../../../tests/fixtures/ad05.fixture';
describe('AD05 canonical presentation without operational authority', () => {
  function setup(view: any = AD05_FIXTURE) {
    const f = TestBed.createComponent(UserDetailsComponent);
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('renders its canonical journey and reuses the approved shell', () => {
    const f = setup();
    expect(f.nativeElement.querySelector('h1').textContent).toBe('Account Details');
    expect(f.nativeElement.querySelectorAll('app-admin-shell')).toHaveLength(1);
  });
  it.each(['unavailable', 'loading', 'empty', 'denied', 'error', 'not-found'])(
    'suppresses business data in %s state',
    (status) => {
      const f = setup({ ...AD05_FIXTURE, status });
      expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
      expect(f.nativeElement.textContent).not.toContain('account@example.invalid');
      expect(f.nativeElement.querySelector('[role=status]')).toBeTruthy();
    },
  );
  it('never falls back to a different resource', () => {
    const f = setup();
    f.componentRef.setInput('resourceId', 'unknown-resource');
    f.detectChanges();
    expect(f.nativeElement.querySelector('.h-screen')).toBeNull();
    expect(f.nativeElement.textContent).toContain('Resource not found');
  });
  it('denies administrative confirmation and clears its context on invalidation', () => {
    const f = setup();
    f.componentInstance.openReview('Review', 'resource-one');
    f.detectChanges();
    const confirm = [...f.nativeElement.querySelectorAll('button')].find(
      (b: any) => b.textContent === 'Confirm unavailable',
    ) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    f.componentRef.setInput('view', { status: 'denied' });
    f.detectChanges();
    expect(f.componentInstance.reviewOpen()).toBe(false);
    expect(f.componentInstance.reviewResource()).toBe('');
  });
  it.each([undefined, '', 'Unavailable', 'LongAccountAvatarLabel'.repeat(8)])(
    'contains account avatar text for %s',
    (value) => {
      const fields = value === undefined ? {} : { f5: { value } };
      const f = setup({ ...AD05_FIXTURE, data: { ...AD05_FIXTURE.data!, fields } });
      const avatar = f.nativeElement.querySelector('.hero-avatar');
      expect(avatar.getAttribute('aria-hidden')).toBe('true');
      expect(avatar.firstElementChild.textContent).toBe(
        value && value !== 'Unavailable' ? value : '—',
      );
      expect(f.nativeElement.querySelector('.hero-email').textContent).toBe('Unavailable');
    },
  );
});

describe('AD05 verified account standing', () => {
  const id = 'abcd1234-1111-4111-8111-111111111111';
  const otherId = 'abcd2222-1111-4111-8111-111111111111';
  const changedAt = '2026-11-29T21:10:05Z';
  const ready: ReviewView = {
    status: 'ready',
    data: {
      screen: 'AD05',
      resourceId: id,
      rows: [],
      authorizedModules: [],
      fields: {
        accountId: { value: id },
        ownerState: { value: 'Deactivated' },
        ownerRevision: { value: '5' },
        changedAtUtc: { value: changedAt },
        email: { value: 'private-user@example.invalid' },
      },
    },
  };

  function setup(view: ReviewView = ready, requestId: string | null = id) {
    const accountReview = signal(view);
    const allowed = signal(true);
    const session = signal<AuthState>({
      status: 'authenticated',
      session: { subject: otherId, sessionId: otherId, expiresAt: Date.now() + 60_000, grants: [] },
    });
    const load = vi.fn(async () => {
      accountReview.set({ status: 'loading' });
    });
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ADMIN_REVIEW_REQUIREMENTS,
          useValue: { AD05: { permission: 'users.standing.read' } },
        },
        {
          provide: SessionBoundary,
          useValue: { state: session, allows: () => allowed(), logoutWarning: () => false },
        },
        { provide: AdminReviewBoundary, useValue: { state: accountReview, load } },
      ],
    });
    const fixture = TestBed.createComponent(UserDetailsComponent);
    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('resourceId', requestId);
    fixture.detectChanges();
    return { fixture, accountReview, session, allowed, load };
  }

  it('renders the validated standing, exact ID and UTC time with a read-only retry control', async () => {
    const { fixture, load } = setup();
    const root = fixture.nativeElement as HTMLElement;
    const panel = root.querySelector('[aria-labelledby="ad05-standing-heading"]')!;
    expect(panel.textContent).toContain(id);
    expect(panel.textContent).toContain('Deactivated');
    expect(panel.querySelector('time')?.getAttribute('datetime')).toBe(changedAt);
    expect(root.innerHTML).not.toContain('private-user');
    expect(panel.querySelectorAll('button')).toHaveLength(1);
    (panel.querySelector('button') as HTMLButtonElement).click();
    await fixture.componentInstance.reloadStanding();
    expect(load).toHaveBeenCalledExactlyOnceWith({ screen: 'AD05', resourceId: id });
  });

  it.each([
    ['loading', 'Loading account standing'],
    ['empty', 'No account standing was returned'],
    ['not-found', 'No accessible account was found'],
    ['denied', 'Access to account standing was denied'],
    ['invalid-response', 'The account-standing response could not be verified'],
    ['unavailable', 'Account standing is unavailable'],
  ] as const)('displays the safe %s state', (status, message) => {
    const { fixture } = setup({ status });
    expect(fixture.nativeElement.querySelector('[role=status]').textContent).toContain(message);
    expect(fixture.nativeElement.querySelector('time')).toBeNull();
  });

  it('shows initial and invalid-input states without sending a request', async () => {
    const { fixture, load } = setup({ status: 'unavailable' }, null);
    expect(fixture.nativeElement.textContent).toContain('Select an account');
    fixture.componentRef.setInput('resourceId', 'bad-id');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Enter a valid account identifier');
    await fixture.componentInstance.reloadStanding();
    expect(load).not.toHaveBeenCalled();
  });

  it('withholds the old standing when the selected ID changes', () => {
    const { fixture } = setup();
    fixture.componentRef.setInput('resourceId', otherId);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Deactivated');
  });

  it('clears values on expiry, loss of permission and replacement of the bound view', () => {
    const { fixture, session, allowed, accountReview } = setup();
    const initial = session();
    allowed.set(false);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Deactivated');

    allowed.set(true);
    session.set({ status: 'expired' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Session expired');
    expect(fixture.nativeElement.textContent).not.toContain('Deactivated');

    session.set(initial);
    accountReview.set({ status: 'loading' });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).not.toContain('Deactivated');
  });
});
