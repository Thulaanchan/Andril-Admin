import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import {
  DashboardBoundary,
  DASHBOARD_PROVIDER,
  DASHBOARD_REQUIREMENT,
  DashboardProvider,
} from './dashboard-boundary';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { DASHBOARD_FIXTURE } from '../../../../../../tests/fixtures/dashboard.fixture';
import { DashboardView } from '../models/dashboard-view';
describe('Dashboard data authorization and lifecycle', () => {
  let auth: ReturnType<typeof signal<any>>;
  let allow: boolean;
  let provider: DashboardProvider;
  let boundary: DashboardBoundary;
  beforeEach(() => {
    auth = signal({ status: 'authenticated' });
    allow = true;
    provider = { available: true, load: vi.fn(async () => DASHBOARD_FIXTURE) };
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SessionBoundary,
          useValue: {
            state: auth.asReadonly(),
            hasSession: () => auth().status === 'authenticated',
            allows: () => allow,
          },
        },
        { provide: DASHBOARD_PROVIDER, useValue: provider },
        { provide: DASHBOARD_REQUIREMENT, useValue: { permission: 'test.dashboard.read' } },
      ],
    });
    boundary = TestBed.inject(DashboardBoundary);
    TestBed.tick();
  });
  it('production defaults are unavailable and have no dashboard permission vocabulary', () => {
    TestBed.resetTestingModule();
    expect(TestBed.inject(DASHBOARD_PROVIDER).available).toBe(false);
    expect(TestBed.inject(DASHBOARD_REQUIREMENT)).toBeNull();
  });
  it('does not call the data provider without verified session and permission', async () => {
    allow = false;
    await boundary.load();
    expect(provider.load).not.toHaveBeenCalled();
    expect(boundary.state()).toEqual({ status: 'denied' });
    allow = true;
    auth.set({ status: 'unauthenticated' });
    TestBed.tick();
    await boundary.load();
    expect(provider.load).not.toHaveBeenCalled();
  });
  it('copies and freezes provider data against subsequent mutation', async () => {
    const payload = structuredClone(DASHBOARD_FIXTURE);
    vi.mocked(provider.load).mockResolvedValue(payload);
    await boundary.load();
    expect(boundary.state().status).toBe('ready');
    (payload.data!.stats[0] as any).value = 'changed';
    expect(boundary.state().data?.stats[0].value).toBe('248,320');
    expect(Object.isFrozen(boundary.state().data?.modules)).toBe(true);
  });
  it('clears completed data when the session is invalidated', async () => {
    await boundary.load();
    auth.set({ status: 'unauthenticated' });
    expect(boundary.state()).toEqual({ status: 'unavailable' });
    TestBed.tick();
    expect(boundary.state()).toEqual({ status: 'unavailable' });
  });
  it('rejects a stale response after session invalidation', async () => {
    let finish!: (v: DashboardView) => void;
    vi.mocked(provider.load).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = boundary.load();
    auth.set({ status: 'expired' });
    TestBed.tick();
    finish(DASHBOARD_FIXTURE);
    await pending;
    expect(boundary.state().data).toBeUndefined();
  });
  it('rejects a response if permission disappeared while loading', async () => {
    let finish!: (v: DashboardView) => void;
    vi.mocked(provider.load).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = boundary.load();
    allow = false;
    finish(DASHBOARD_FIXTURE);
    await pending;
    expect(boundary.state().data).toBeUndefined();
  });
  it('the latest request owns the result', async () => {
    let finish!: (v: DashboardView) => void;
    vi.mocked(provider.load)
      .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
      .mockResolvedValueOnce({ status: 'empty' });
    const pending = boundary.load();
    await boundary.load();
    finish(DASHBOARD_FIXTURE);
    await pending;
    expect(boundary.state()).toEqual({ status: 'empty' });
  });
  it('clears pending results explicitly on local logout', async () => {
    let finish!: (v: DashboardView) => void;
    vi.mocked(provider.load).mockReturnValue(new Promise((resolve) => (finish = resolve)));
    const pending = boundary.load();
    boundary.clear();
    finish(DASHBOARD_FIXTURE);
    await pending;
    expect(boundary.state().data).toBeUndefined();
  });
  it('sanitizes provider exceptions to unavailable without internal details', async () => {
    vi.mocked(provider.load).mockRejectedValue(new Error('private connection detail'));
    await boundary.load();
    expect(boundary.state()).toEqual({ status: 'unavailable' });
  });
  it('limits module-scoped data to that module and drops unscoped totals and audit records', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        {
          provide: SessionBoundary,
          useValue: { state: auth.asReadonly(), hasSession: () => true, allows: () => true },
        },
        { provide: DASHBOARD_PROVIDER, useValue: provider },
        {
          provide: DASHBOARD_REQUIREMENT,
          useValue: { permission: 'test.dashboard.read', module: 'learning' },
        },
      ],
    });
    boundary = TestBed.inject(DashboardBoundary);
    TestBed.tick();
    await boundary.load();
    expect(boundary.state().data?.modules.map((item) => item.module)).toEqual(['learning']);
    expect(boundary.state().data?.series.map((item) => item.module)).toEqual(['learning']);
    expect(boundary.state().data?.reviews.every((item) => item.module === 'learning')).toBe(true);
    expect(boundary.state().data?.stats).toEqual([]);
    expect(boundary.state().data?.audit).toEqual([]);
  });

  const ready: DashboardView = {
    status: 'ready',
    readiness: { checkedAtUtc: '2026-12-08T08:00:00Z', modules: ['social'] },
  };

  it('clears readiness synchronously on session replacement while allowing the new lookup', async () => {
    vi.mocked(provider.load).mockResolvedValue(ready);
    await boundary.load();
    auth.set({ status: 'authenticated' });
    expect(boundary.state().readiness).toBeUndefined();
    const lookup = boundary.load();
    TestBed.tick();
    await lookup;
    expect(boundary.state()).toEqual(ready);
  });

  it('blocks a duplicate refresh and removes stale readiness when the current refresh fails', async () => {
    vi.mocked(provider.load).mockResolvedValueOnce(ready);
    await boundary.load();
    let finish!: (view: DashboardView) => void;
    vi.mocked(provider.load).mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    const refresh = boundary.refresh();
    expect(boundary.state()).toEqual({ status: 'loading' });
    expect(boundary.canRefresh()).toBe(false);
    await boundary.refresh();
    expect(provider.load).toHaveBeenCalledTimes(2);
    finish({ status: 'unavailable' });
    await refresh;
    expect(boundary.state()).toEqual({ status: 'unavailable' });
  });

  it('blocks an expired refresh and clears the timestamp before effects run', async () => {
    vi.mocked(provider.load).mockResolvedValue(ready);
    await boundary.load();
    auth.set({ status: 'expired' });
    expect(boundary.state()).toEqual({ status: 'expired' });
    await boundary.refresh();
    expect(provider.load).toHaveBeenCalledTimes(1);
  });
});
