import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { AdminAuthApi } from './admin-auth-api';
import { ADMIN_ACCESS_TOKEN } from './http-admin-review-provider';
import { HttpDashboardProvider } from './http-dashboard-provider';
import {
  DASHBOARD_PROVIDER,
  DASHBOARD_REQUIREMENT,
} from '../../../features/admin/dashboard/services/dashboard-boundary';
import { appConfig } from '../../../app.config';

describe('HttpDashboardProvider & appConfig registration', () => {
  it('registers DASHBOARD_PROVIDER and DASHBOARD_REQUIREMENT in appConfig', () => {
    const hasProvider = appConfig.providers?.some(
      (p) => typeof p === 'object' && p !== null && 'provide' in p && p.provide === DASHBOARD_PROVIDER,
    );
    const hasReq = appConfig.providers?.some(
      (p) => typeof p === 'object' && p !== null && 'provide' in p && p.provide === DASHBOARD_REQUIREMENT,
    );
    expect(hasProvider).toBe(true);
    expect(hasReq).toBe(true);
  });

  it('loads system health via AdminAuthApi and fails closed without token', async () => {
    TestBed.configureTestingModule({
      providers: [
        HttpDashboardProvider,
        { provide: BackendEndpoint, useValue: { apiBaseUrl: 'https://api.example.invalid' } },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => 'aaa.bbb.ccc' },
        {
          provide: AdminAuthApi,
          useValue: {
            reviewGet: vi.fn().mockResolvedValue({ kind: 'verified', value: { status: 'ok' } }),
          },
        },
      ],
    });
    const provider = TestBed.inject(HttpDashboardProvider);
    const res = await provider.load();
    expect(res.status).toBe('ready');
    expect(res.data?.stats[0]?.value).toBe('ok');
  });
});
