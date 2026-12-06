import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { RolesComponent } from './roles.component';
import { HttpAccessControlMutationsApi } from '../../../../../core/api/adapters/http-access-control-mutations-api';
import { ADMIN_ACCESS_TOKEN } from '../../../../../core/api/adapters/http-admin-review-provider';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';

const REQ_KEY = '11111111-1111-4111-8111-111111111111';
const SUBJECT_ID = '22222222-2222-4222-8222-222222222222';

describe('RolesComponent runtime wiring', () => {
  function setup(authorized: boolean, grantSpy = vi.fn()) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      imports: [RolesComponent],
      providers: [
        provideRouter([]),
        {
          provide: SessionBoundary,
          useValue: {
            hasSession: () => authorized,
            allows: (perm: string, mod?: string) =>
              authorized && perm === 'admin.grant.issue' && mod === 'hobbies',
            state: () => ({ status: authorized ? 'authenticated' : 'unauthenticated' }),
            logoutWarning: () => false,
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => (authorized ? 'aaa.bbb.ccc' : null) },
        {
          provide: HttpAccessControlMutationsApi,
          useValue: {
            grantPermission: grantSpy.mockResolvedValue({ kind: 'verified', value: {} }),
            revokePermission: vi.fn().mockResolvedValue({ kind: 'verified', value: {} }),
          },
        },
      ],
    });
    return TestBed.createComponent(RolesComponent).componentInstance;
  }

  it('denies permission grants without admin.grant.issue authority', async () => {
    const grantSpy = vi.fn();
    const cmp = setup(false, grantSpy);
    const res = await cmp.grantPermission({
      requestKey: REQ_KEY,
      targetSubject: SUBJECT_ID,
      permission: 'users.standing.read',
      moduleScope: 'hobbies',
    });
    expect(res.kind).toBe('denied');
    expect(cmp.mutationStatus()).toBe('denied');
    expect(grantSpy).not.toHaveBeenCalled();
  });

  it('delegates permission grants when authorized', async () => {
    const grantSpy = vi.fn();
    const cmp = setup(true, grantSpy);
    const res = await cmp.grantPermission({
      requestKey: REQ_KEY,
      targetSubject: SUBJECT_ID,
      permission: 'users.standing.read',
      moduleScope: 'hobbies',
    });
    expect(res.kind).toBe('verified');
    expect(cmp.mutationStatus()).toBe('verified');
    expect(grantSpy).toHaveBeenCalledTimes(1);
  });
});
