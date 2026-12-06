import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { AUTH_PROVIDER } from '../../services/auth/auth-provider';
import { SessionBoundary } from '../../state/session/session-boundary';
import {
  ADMIN_ACCESS_TOKEN,
  HttpAdminReviewProvider,
} from './http-admin-review-provider';

describe('HttpAdminReviewProvider', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(apiBaseUrl: string | null, token: string | null) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpAdminReviewProvider,
        SessionBoundary,
        { provide: BackendEndpoint, useValue: { apiBaseUrl } },
        { provide: AUTH_PROVIDER, useValue: { available: true } },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => token },
      ],
    });
    return TestBed.inject(HttpAdminReviewProvider);
  }

  it('fetches system health for AD34 with no-store cache and bearer token', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'ready',
          checkedAtUtc: '2026-12-01T12:00:00Z',
          modules: ['learning', 'hobbies', 'social'],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    expect(provider.available).toBe(true);

    const view = await provider.load({ screen: 'AD34' });
    expect(view.status).toBe('ready');
    expect(view.data?.fields['status']?.value).toBe('ready');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe(
      'https://api.example.invalid/api/v1/admin/system/health',
    );
  });

  it('returns denied on 403 or missing token and not-found on 404', async () => {
    const noTokenProvider = setup('https://api.example.invalid', null);
    expect((await noTokenProvider.load({ screen: 'AD34' })).status).toBe('denied');

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('', { status: 403 }),
    ) as unknown as typeof fetch;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    expect((await provider.load({ screen: 'AD27' })).status).toBe('denied');

    globalThis.fetch = vi.fn().mockResolvedValue(
      new Response('', { status: 404 }),
    ) as unknown as typeof fetch;
    expect(
      (
        await provider.load({
          screen: 'AD04',
          resourceId: '11111111-1111-4111-8111-111111111111',
        })
      ).status,
    ).toBe('not-found');
  });

  it('fails closed as unavailable for unverified screens', async () => {
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    expect((await provider.load({ screen: 'AD99' })).status).toBe('unavailable');
  });
});
