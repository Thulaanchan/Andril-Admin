import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { RolesComponent } from './roles.component';
import { HttpAccessControlMutationsApi } from '../../../../../core/api/adapters/http-access-control-mutations-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { AuthState } from '../../../../../core/models/auth/auth-state';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const REQ_KEY = '11111111-1111-4111-8111-111111111111';
const SUBJECT_ID = '22222222-2222-4222-8222-222222222222';
const grant = {
  requestKey: REQ_KEY, targetSubject: SUBJECT_ID, permission: 'moderation.case.read',
  moduleScope: 'hobbies',
} as const;

describe('RolesComponent runtime wiring', () => {
  function setup(authorized: boolean, grantSpy = vi.fn()) {
    TestBed.resetTestingModule();
    const state = signal<AuthState>({ status: authorized ? 'authenticated' : 'unauthenticated' });
    const hasSession = () => state().status === 'authenticated';
    const applied = { kind: 'verified', value: { outcome: 'Applied' } };
    const revokeSpy = vi.fn().mockResolvedValue(applied);
    const revalidate = vi.fn().mockResolvedValue(true);
    TestBed.configureTestingModule({
      imports: [RolesComponent],
      providers: [
        provideRouter([]),
        {
          provide: SessionBoundary,
          useValue: {
            hasSession,
            revalidate,
            allows: (perm: string, mod?: string) =>
              hasSession() && ['admin.grant.issue', 'admin.grant.revoke'].includes(perm) && mod === 'hobbies',
            state,
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (hasSession() ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpAccessControlMutationsApi,
          useValue: {
            grantPermission: grantSpy.mockResolvedValue(applied),
            revokePermission: revokeSpy,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(RolesComponent);
    return { fixture, cmp: fixture.componentInstance, state, revokeSpy, revalidate };
  }

  it('denies permission grants without admin.grant.issue authority', async () => {
    const grantSpy = vi.fn();
    const { cmp } = setup(false, grantSpy);
    const res = await cmp.grantPermission(grant);
    expect(res.kind).toBe('denied');
    expect(cmp.mutationStatus()).toBe('denied');
    expect(grantSpy).not.toHaveBeenCalled();
  });

  it('delegates permission grants when authorized', async () => {
    const grantSpy = vi.fn();
    const { cmp } = setup(true, grantSpy);
    const res = await cmp.grantPermission(grant);
    expect(res.kind).toBe('verified');
    expect(cmp.mutationStatus()).toBe('verified');
    expect(grantSpy).toHaveBeenCalledTimes(1);
  });

  it('does not issue a second mutation while the first is pending', async () => {
    const grantSpy = vi.fn();
    const { cmp, revokeSpy } = setup(true, grantSpy);
    let finish!: (value: unknown) => void;
    grantSpy.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const pending = cmp.grantPermission(grant);
    await cmp.grantPermission(grant);
    await cmp.revokePermission(grant);
    const calls = grantSpy.mock.calls.length;
    const revokeCalls = revokeSpy.mock.calls.length;
    finish({ kind: 'verified', value: { outcome: 'Applied' } });
    await pending;
    expect(calls).toBe(1);
    expect(revokeCalls).toBe(0);
  });

  it('withholds completion when the session that submitted a grant has ended', async () => {
    const grantSpy = vi.fn();
    const { cmp, state } = setup(true, grantSpy);
    let finish!: (value: unknown) => void;
    grantSpy.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    const pending = cmp.grantPermission(grant);
    await vi.waitFor(() => expect(grantSpy).toHaveBeenCalledOnce());
    state.set({ status: 'unauthenticated' });
    finish({ kind: 'verified', value: { outcome: 'Applied' } });
    expect(await pending).toEqual({ kind: 'unavailable' });
    expect(cmp.mutationStatus()).toBe('idle');
  });

  it('preserves the exact revoke scope and blocks foreign scopes and invalid subjects', async () => {
    const { cmp, revokeSpy } = setup(true);
    expect(await cmp.revokePermission({ ...grant, moduleScope: 'learning' })).toEqual({ kind: 'denied' });
    cmp.targetModuleScope.set('hobbies');
    cmp.targetPermission.set(grant.permission);
    cmp.targetSubject.set('invalid');
    expect(await cmp.submitRevoke()).toEqual({ kind: 'denied' });
    expect(revokeSpy).not.toHaveBeenCalled();
    cmp.targetSubject.set(SUBJECT_ID);
    expect((await cmp.submitRevoke()).kind).toBe('verified');
    expect(revokeSpy).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      targetSubject: SUBJECT_ID, moduleScope: 'hobbies', permission: grant.permission,
    }), 'aaa.bbb.ccc');
  });

  it('sends no permission write when server session revalidation fails', async () => {
    const grantSpy = vi.fn();
    const { cmp, revalidate } = setup(true, grantSpy);
    revalidate.mockResolvedValue(false);
    expect(await cmp.grantPermission(grant)).toEqual({ kind: 'unavailable' });
    expect(grantSpy).not.toHaveBeenCalled();
  });

  it('withholds a permission revoke acknowledgement after server revalidation invalidates authority', async () => {
    const { cmp, revalidate, revokeSpy, state } = setup(true);
    revalidate.mockResolvedValueOnce(true).mockImplementationOnce(async () => {
      state.set({ status: 'denied' });
      return false;
    });
    expect(await cmp.revokePermission(grant)).toEqual({ kind: 'unavailable' });
    expect(revokeSpy).toHaveBeenCalledOnce();
    expect(cmp.mutationStatus()).toBe('idle');
  });

  it('reuses the same request key for an explicit retry of an unconfirmed grant', async () => {
    const grantSpy = vi.fn();
    const { cmp } = setup(true, grantSpy);
    grantSpy
      .mockResolvedValueOnce({ kind: 'unavailable' })
      .mockResolvedValueOnce({ kind: 'verified', value: { outcome: 'Replayed' } });
    cmp.targetModuleScope.set('hobbies');
    cmp.targetSubject.set(SUBJECT_ID);
    cmp.targetPermission.set(grant.permission);
    expect((await cmp.submitGrant()).kind).toBe('unavailable');
    expect(grantSpy).toHaveBeenCalledOnce();
    expect((await cmp.submitGrant()).kind).toBe('verified');
    expect(grantSpy).toHaveBeenCalledTimes(2);
    expect(grantSpy.mock.calls[1][0]).toEqual(grantSpy.mock.calls[0][0]);
  });

  it('preserves an unconfirmed grant key while allowing a separate target to be submitted', async () => {
    const grantSpy = vi.fn();
    const { cmp } = setup(true, grantSpy);
    grantSpy.mockResolvedValueOnce({ kind: 'unavailable' });
    cmp.targetModuleScope.set('hobbies');
    cmp.targetSubject.set(SUBJECT_ID);
    cmp.targetPermission.set(grant.permission);
    expect((await cmp.submitGrant()).kind).toBe('unavailable');

    cmp.targetSubject.set('33333333-3333-4333-8333-333333333333');
    expect((await cmp.submitGrant()).kind).toBe('verified');
    expect(grantSpy.mock.calls[1][0].requestKey).not.toBe(grantSpy.mock.calls[0][0].requestKey);

    cmp.targetSubject.set(SUBJECT_ID);
    expect((await cmp.submitGrant()).kind).toBe('verified');
    expect(grantSpy.mock.calls[2][0]).toEqual(grantSpy.mock.calls[0][0]);
  });

  it('does not reuse an unconfirmed grant key for a replacement session', async () => {
    const grantSpy = vi.fn();
    const { cmp, state } = setup(true, grantSpy);
    grantSpy.mockResolvedValueOnce({ kind: 'unavailable' });
    cmp.targetModuleScope.set('hobbies');
    cmp.targetSubject.set(SUBJECT_ID);
    cmp.targetPermission.set(grant.permission);

    expect((await cmp.submitGrant()).kind).toBe('unavailable');
    state.set({ status: 'authenticated' });
    expect((await cmp.submitGrant()).kind).toBe('verified');
    expect(grantSpy.mock.calls[1][0].requestKey).not.toBe(grantSpy.mock.calls[0][0].requestKey);
  });

  it('keeps the rendered grant button disabled for a malformed subject', () => {
    const grantSpy = vi.fn();
    const { fixture, cmp } = setup(true, grantSpy);
    cmp.targetModuleScope.set('hobbies');
    fixture.detectChanges();
    const controls: HTMLElement = fixture.nativeElement.querySelector('[data-testid="roles-operator-actions"]');
    const subject = controls.querySelector<HTMLInputElement>('[aria-label="Target subject"]')!;
    const permission = controls.querySelector<HTMLInputElement>('[aria-label="Target permission"]')!;
    subject.value = 'malformed-identifier';
    subject.dispatchEvent(new Event('input', { bubbles: true }));
    permission.value = grant.permission;
    permission.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const button = controls.querySelector<HTMLButtonElement>('.button-primary')!;
    expect(button.disabled).toBe(true);
    expect(subject.getAttribute('aria-invalid')).toBe('true');
    expect(controls.querySelector('#' + subject.getAttribute('aria-describedby'))?.textContent)
      .toContain('Enter a valid subject UUID.');
    button.click();
    expect(grantSpy).not.toHaveBeenCalled();
  });

  it('shows a safe error when the authorized form request fails', async () => {
    const grantSpy = vi.fn();
    const { fixture, cmp } = setup(true, grantSpy);
    grantSpy.mockRejectedValueOnce(new Error('private test transport error'));
    cmp.targetModuleScope.set('hobbies');
    fixture.detectChanges();
    const controls: HTMLElement = fixture.nativeElement.querySelector('[data-testid="roles-operator-actions"]');
    const subject = controls.querySelector<HTMLInputElement>('[aria-label="Target subject"]')!;
    const permission = controls.querySelector<HTMLInputElement>('[aria-label="Target permission"]')!;
    subject.value = SUBJECT_ID;
    subject.dispatchEvent(new Event('input', { bubbles: true }));
    permission.value = grant.permission;
    permission.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    const button = controls.querySelector<HTMLButtonElement>('.button-primary')!;
    expect(button.disabled).toBe(false);
    button.click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(controls.querySelector('[data-testid="roles-mutation-status"]')?.textContent)
      .toContain('unavailable');
    expect(controls.textContent).not.toContain('private test transport error');
    expect(grantSpy).toHaveBeenCalledOnce();
  });
});
