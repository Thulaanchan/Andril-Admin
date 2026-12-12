import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { BackendEndpoint } from '../backend-endpoint';
import { AdminAuthApi } from './admin-auth-api';
import { AUTH_PROVIDER, PERMISSION_CATALOG } from '../../services/auth/auth-provider';
import { PermissionGrant } from '../../models/permissions/permission';
import {
  ADMIN_REVIEW_PROVIDER,
  ADMIN_REVIEW_REQUIREMENTS,
  AdminReviewBoundary,
} from './admin-review-boundary';
import { SessionBoundary } from '../../state/session/session-boundary';
import { ADMIN_ACCESS_TOKEN, HttpAdminReviewProvider } from './http-admin-review-provider';

describe('HttpAdminReviewProvider', () => {
  const originalFetch = globalThis.fetch;

  const readSession = vi.fn();

  async function signIn(
    grants: readonly PermissionGrant[],
    sessionId = '22222222-2222-4222-8222-222222222222',
  ) {
    readSession.mockResolvedValue({
      kind: 'verified',
      session: {
        subject: '11111111-1111-4111-8111-111111111111',
        sessionId,
        expiresAt: Date.now() + 60_000,
        grants,
      },
    });
    await TestBed.inject(SessionBoundary).signIn({
      email: 'qa@example.invalid',
      password: 'dummy',
    });
  }

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  function setup(apiBaseUrl: string | null, token: string | null, healthVerified = true) {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpAdminReviewProvider,
        AdminReviewBoundary,
        { provide: ADMIN_REVIEW_PROVIDER, useExisting: HttpAdminReviewProvider },
        SessionBoundary,
        {
          provide: BackendEndpoint,
          useValue: {
            apiBaseUrl,
            healthVerified,
            adminBrowserConfig: { aiSafetyReviewEnabled: true },
          },
        },
        {
          provide: AUTH_PROVIDER,
          useValue: {
            available: true,
            signIn: async () => ({ kind: 'session-check-required' }),
            readSession,
          },
        },
        {
          provide: PERMISSION_CATALOG,
          useValue: [
            { permission: 'users.standing.read', moduleScoped: false },
            { permission: 'moderation.case.read', moduleScoped: true },
            { permission: 'safety.ai.review', moduleScoped: true },
          ],
        },
        {
          provide: ADMIN_REVIEW_REQUIREMENTS,
          useValue: {
            AD05: { permission: 'users.standing.read' },
            AD14: { permission: 'moderation.case.read', module: 'social' },
            AD15: { permission: 'safety.ai.review', module: 'social' },
            AD16: { permission: 'safety.ai.review', module: 'social' },
          },
        },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => token },
      ],
    });
    return TestBed.inject(HttpAdminReviewProvider);
  }

  it('keeps health and grant audit requests out of the generic review provider', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    for (const screen of ['AD26', 'AD27', 'AD34'])
      expect((await provider.load({ screen })).status).toBe('unavailable');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('returns denied on 403 or missing token and not-found on 404', async () => {
    const noTokenProvider = setup('https://api.example.invalid', null);
    expect((await noTokenProvider.load({ screen: 'AD34' })).status).toBe('denied');

    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(new Response('', { status: 403 })) as unknown as typeof fetch;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'users.standing.read' }]);
    expect(
      (
        await provider.load({
          screen: 'AD05',
          resourceId: '11111111-1111-4111-8111-111111111111',
        })
      ).status,
    ).toBe('denied');

    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(new Response('', { status: 404 })) as unknown as typeof fetch;
    expect(
      (
        await provider.load({
          screen: 'AD05',
          resourceId: '11111111-1111-4111-8111-111111111111',
        })
      ).status,
    ).toBe('not-found');
  });

  it('fails closed as unavailable for unverified screens', async () => {
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    expect((await provider.load({ screen: 'AD99' })).status).toBe('unavailable');
  });

  it('uses the configured AI review scope and discards unscoped or foreign flag records', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        flags: [
          {
            flagId: id,
            moduleScope: 'social',
            decisionStatus: 'PendingHumanReview',
            contentDigest: 'discard',
          },
          {
            flagId: '22222222-2222-4222-8222-222222222222',
            moduleScope: 'hobbies',
            decisionStatus: 'PendingHumanReview',
          },
          { flagId: '33333333-3333-4333-8333-333333333333', decisionStatus: 'PendingHumanReview' },
          {
            flagId: '44444444-4444-4444-8444-444444444444',
            moduleScope: 'social',
            decisionStatus: 'private-status',
          },
          { flagId: '00000000-0000-0000-0000-000000000000', moduleScope: 'social', decisionStatus: 'PendingHumanReview' },
        ],
      }),
    );
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([
      { permission: 'safety.ai.review', module: 'hobbies' },
      { permission: 'safety.ai.review', module: 'social' },
    ]);

    const view = await provider.load({ screen: 'AD15' });
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      'https://api.example.invalid/api/v1/admin/ai-safety/flags?moduleScope=social',
    );
    expect(view.data?.authorizedModules).toEqual(['social']);
    expect(view.data?.rows).toEqual([
      {
        id,
        variant: 0,
        module: 'social',
        fields: {
          f59: { value: id, module: 'social' },
          status: { value: 'PendingHumanReview', module: 'social' },
        },
      },
    ]);
  });

  it('loads only exact scoped AI flag details and rejects substituted or malformed data', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const detail = {
      flagId: id,
      moduleScope: 'social',
      stage: 'UserInput',
      contentDigest: 'must-not-be-projected',
      evidenceRevision: 4,
      revision: 7,
      decisionStatus: 'PendingHumanReview',
      decisionId: null,
      decidedAtUtc: null,
      createdAtUtc: '2026-12-09T08:00:00Z',
      actorAccountId: 'must-not-be-projected',
      conversationId: 'must-not-be-projected',
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json(detail))
      .mockResolvedValueOnce(Response.json({ ...detail, moduleScope: 'learning' }))
      .mockResolvedValueOnce(Response.json({ ...detail, revision: 0 }))
      .mockResolvedValueOnce(Response.json({ ...detail, evidenceRevision: undefined }))
      .mockResolvedValueOnce(Response.json({ ...detail, decisionStatus: ['PendingHumanReview'] }));
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'safety.ai.review', module: 'social' }]);
    const view = await provider.load({ screen: 'AD16', resourceId: id });
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `https://api.example.invalid/api/v1/admin/ai-safety/flags/${id}?moduleScope=social`,
    );
    expect(view.data?.resourceId).toBe(id);
    expect(view.data?.fields).toEqual({
      decisionStatus: { value: 'PendingHumanReview', module: 'social' },
      stage: { value: 'UserInput', module: 'social' },
      revision: { value: '7', module: 'social' },
      evidenceRevision: { value: '4', module: 'social' },
      createdAtUtc: { value: '2026-12-09T08:00:00Z', module: 'social' },
    });
    expect(JSON.stringify(view)).not.toContain('must-not-be-projected');
    expect(await provider.load({ screen: 'AD16', resourceId: id })).toEqual({
      status: 'not-found',
    });
    expect(await provider.load({ screen: 'AD16', resourceId: id })).toEqual({
      status: 'invalid-response',
    });
    expect(await provider.load({ screen: 'AD16', resourceId: id })).toEqual({ status: 'invalid-response' });
    expect(await provider.load({ screen: 'AD16', resourceId: id })).toEqual({ status: 'not-found' });
  });

  it('keeps scoped flag reads unavailable before health verification', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc', false);
    await signIn([{ permission: 'safety.ai.review', module: 'social' }]);
    expect(await provider.load({ screen: 'AD15' })).toEqual({ status: 'unavailable' });
    expect(await provider.load({ screen: 'AD16', resourceId: '11111111-1111-4111-8111-111111111111' }))
      .toEqual({ status: 'unavailable' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps both AI Safety reads unavailable without the deployment opt-in', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        HttpAdminReviewProvider,
        {
          provide: BackendEndpoint,
          useValue: {
            apiBaseUrl: 'https://api.example.invalid',
            adminBrowserConfig: { aiSafetyReviewEnabled: false },
          },
        },
        { provide: AdminAuthApi, useValue: { reviewGet: vi.fn() } },
        { provide: SessionBoundary, useValue: { state: () => ({}), allows: () => true } },
        { provide: ADMIN_ACCESS_TOKEN, useValue: () => 'aaa.bbb.ccc' },
        {
          provide: ADMIN_REVIEW_REQUIREMENTS,
          useValue: {
            AD15: { permission: 'safety.ai.review', module: 'social' },
            AD16: { permission: 'safety.ai.review', module: 'social' },
          },
        },
      ],
    });
    const provider = TestBed.inject(HttpAdminReviewProvider);
    expect((await provider.load({ screen: 'AD15' })).status).toBe('unavailable');
    expect(
      (await provider.load({ screen: 'AD16', resourceId: '11111111-1111-4111-8111-111111111111' }))
        .status,
    ).toBe('unavailable');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not request either review without the exact permission and scope', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    const id = '11111111-1111-4111-8111-111111111111';
    expect(await provider.load({ screen: 'AD15' })).toEqual({ status: 'denied' });
    await signIn([
      { permission: 'safety.ai.review', module: 'hobbies' },
      { permission: 'moderation.case.read', module: 'learning' },
    ]);
    expect(await provider.load({ screen: 'AD15' })).toEqual({ status: 'denied' });
    expect(await provider.load({ screen: 'AD14', resourceId: id })).toEqual({ status: 'denied' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requests the exact case and scope and rejects substituted responses', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const body = { caseId: id, moduleScope: 'social', state: 'Assigned', evidence: 'discard' };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(Response.json(body))
      .mockResolvedValueOnce(Response.json({ ...body, moduleScope: 'hobbies' }))
      .mockResolvedValueOnce(Response.json({ ...body, caseId: undefined }));
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'moderation.case.read', module: 'social' }]);

    const request = { screen: 'AD14', resourceId: id };
    const view = await provider.load(request);
    expect(String(fetchMock.mock.calls[0][0])).toBe(
      `https://api.example.invalid/api/v1/moderation/cases/${id}?moduleScope=social`,
    );
    expect(view.data?.resourceModule).toBe('social');
    expect(view.data?.fields).toEqual({
      caseId: { value: id, module: 'social' },
      status: { value: 'Assigned', module: 'social' },
      historyState: { value: 'unavailable', module: 'social' },
    });
    expect(await provider.load(request)).toEqual({ status: 'denied' });
    expect(await provider.load(request)).toEqual({ status: 'not-found' });
  });

  it.each(['learning', 'hobbies'] as const)(
    'loads a known %s case only under that explicit module permission',
    async (moduleScope) => {
      const id = '33333333-3333-4333-8333-333333333333';
      const fetchMock = vi
        .fn()
        .mockResolvedValue(Response.json({ caseId: id, moduleScope, state: 'Open' }));
      globalThis.fetch = fetchMock;
      const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
      await signIn([{ permission: 'moderation.case.read', module: moduleScope }]);

      const view = await provider.load({ screen: 'AD14', resourceId: id, moduleScope });

      expect(String(fetchMock.mock.calls[0][0])).toBe(
        `https://api.example.invalid/api/v1/moderation/cases/${id}?moduleScope=${moduleScope}`,
      );
      expect(view.data?.resourceModule).toBe(moduleScope);
      expect(view.data?.authorizedModules).toEqual([moduleScope]);
    },
  );

  it('rejects a scope override on another screen before making a request', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'safety.ai.review', module: 'social' }]);

    expect(await provider.load({ screen: 'AD15', moduleScope: 'learning' })).toEqual({
      status: 'denied',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('discards a scoped response received after logout', async () => {
    let complete!: (response: Response) => void;
    globalThis.fetch = vi.fn().mockReturnValue(
      new Promise<Response>((resolve) => {
        complete = resolve;
      }),
    );
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'safety.ai.review', module: 'social' }]);
    const pending = provider.load({ screen: 'AD15' });

    TestBed.inject(SessionBoundary).logout();
    complete(Response.json({ flags: [] }));
    expect(await pending).toEqual({ status: 'denied' });
  });

  it('projects only assignment status from authorized case metadata', async () => {
    const id = '11111111-1111-4111-8111-111111111111';
    const reviewer = '22222222-2222-4222-8222-222222222222';
    globalThis.fetch = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          caseId: id,
          moduleScope: 'social',
          state: 'Assigned',
          assignedReviewerAccountId: reviewer,
          sourceReportId: id,
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ caseId: id, moduleScope: 'social', state: 'private-value' }),
      )
      .mockResolvedValueOnce(Response.json({ caseId: id, state: 'Assigned' }));
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'moderation.case.read', module: 'social' }]);
    const request = { screen: 'AD14', resourceId: id };
    const authorized = await provider.load(request);
    expect(authorized.data?.fields['reviewerStatus']?.value).toBe('Assigned');
    expect(authorized.data?.fields['sourceReportId']?.value).toBe(id);
    expect(JSON.stringify(authorized)).not.toContain(reviewer);
    expect(await provider.load(request)).toEqual({ status: 'unavailable' });
    expect(await provider.load(request)).toEqual({ status: 'denied' });
  });

  const historicalId = '11111111-1111-4111-8111-111111111111';
  const laterId = '33333333-3333-4333-8333-333333333333';
  const decisionTime = '2026-12-01T08:30:00.1234567+00:00';
  const historical = {
    caseId: historicalId,
    moduleScope: 'social',
    state: 'Closed',
    decisionKind: 'NoViolation',
    decidedAtUtc: decisionTime,
    caseRevision: 9,
    assignmentRevision: 5,
    evidenceRevision: 2,
  };

  it('projects only a recognized decision and valid UTC timestamp from the exact authorized case', async () => {
    globalThis.fetch = vi.fn().mockResolvedValue(
      Response.json({
        ...historical,
        reason: 'private reason',
        evidence: 'private conversation',
        decisionActorAccountId: 'private reviewer',
        bearer: 'private token',
      }),
    );
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'moderation.case.read', module: 'social' }]);
    const view = await provider.load({ screen: 'AD14', resourceId: historicalId });
    expect(view.data?.fields).toMatchObject({
      historyState: { value: 'recorded', module: 'social' },
      decisionKind: { value: 'NoViolation', module: 'social' },
      decidedAtUtc: { value: decisionTime, module: 'social' },
      status: { value: 'Closed', module: 'social' },
    });
    expect(view.data?.fields['reviewerStatus']).toBeUndefined();
    expect(JSON.stringify(view)).not.toContain('private');
  });

  it.each([
    { kind: null, time: null, state: 'Assigned', status: 'none' },
    { kind: undefined, time: undefined, state: 'Closed', status: 'unavailable' },
    { kind: null, time: null, state: 'Decided', status: 'invalid' },
    { kind: 'NoViolation', time: undefined, state: 'Decided', status: 'invalid' },
    { kind: 'private status', time: decisionTime, state: 'Closed', status: 'invalid' },
    { kind: 'Escalated', time: '2026-02-30T10:00:00Z', state: 'Decided', status: 'invalid' },
    { kind: 'Escalated', time: '2026-12-01T08:30:00+01:00', state: 'Decided', status: 'invalid' },
  ])(
    'classifies a $state historical response as $status',
    async ({ kind, time, state, status }) => {
      globalThis.fetch = vi.fn().mockResolvedValue(
        Response.json({
          ...historical,
          state,
          decisionKind: kind,
          decidedAtUtc: time,
        }),
      );
      const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
      await signIn([{ permission: 'moderation.case.read', module: 'social' }]);
      const view = await provider.load({ screen: 'AD14', resourceId: historicalId });
      expect(view.data?.fields['historyState']?.value).toBe(status);
      expect(view.data?.fields['decisionKind']).toBeUndefined();
      expect(view.data?.fields['decidedAtUtc']).toBeUndefined();
    },
  );

  it('rejects a contradictory historical decision on an Assigned payload', async () => {
    globalThis.fetch = vi
      .fn()
      .mockResolvedValue(Response.json({ ...historical, state: 'Assigned' }));
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'moderation.case.read', module: 'social' }]);
    expect(await provider.load({ screen: 'AD14', resourceId: historicalId })).toEqual({
      status: 'unavailable',
    });
  });

  it('drops the old historical decision when selected cases change while loading', async () => {
    let respond!: (response: Response) => void;
    globalThis.fetch = vi
      .fn()
      .mockReturnValueOnce(
        new Promise<Response>((resolve) => {
          respond = resolve;
        }),
      )
      .mockResolvedValueOnce(
        Response.json({ ...historical, caseId: laterId, decisionKind: 'Escalated' }),
      );
    setup('https://api.example.invalid', 'aaa.bbb.ccc');
    const boundary = TestBed.inject(AdminReviewBoundary);
    await signIn([{ permission: 'moderation.case.read', module: 'social' }]);
    const first = boundary.load({ screen: 'AD14', resourceId: historicalId });
    await boundary.load({ screen: 'AD14', resourceId: laterId });
    respond(Response.json(historical));
    await first;
    expect(boundary.state().data?.resourceId).toBe(laterId);
    expect(boundary.state().data?.fields['decisionKind']?.value).toBe('Escalated');
  });

  it('drops a late historical decision after the authenticated session changes', async () => {
    let respond!: (response: Response) => void;
    globalThis.fetch = vi.fn().mockReturnValue(
      new Promise<Response>((resolve) => {
        respond = resolve;
      }),
    );
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn([{ permission: 'moderation.case.read', module: 'social' }]);
    const pending = provider.load({ screen: 'AD14', resourceId: historicalId });
    TestBed.inject(SessionBoundary).logout();
    respond(Response.json(historical));
    expect(await pending).toEqual({ status: 'denied' });
  });

  const accountId = 'abcd1234-1111-4111-8111-111111111111';
  const otherAccountId = 'cccc2222-2222-4222-8222-222222222222';
  const standingGrant = [{ permission: 'users.standing.read' }];
  const account = {
    accountId,
    ownerState: 'Suspended',
    ownerRevision: 3,
    changedAtUtc: '2026-11-29T21:10:05.456789+00:00',
  };
  const requestStanding = { screen: 'AD05', resourceId: accountId };

  it('loads an exact authorized account and projects only account-wide standing fields', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      Response.json({
        ...account,
        modules: [{ module: 'social', state: 'private-module' }],
        privateProfile: 'private-profile',
        bearer: 'private-token',
      }),
    );
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn(standingGrant);
    const suppliedId = accountId.toUpperCase();
    const result = await provider.load({ ...requestStanding, resourceId: suppliedId });
    expect(fetchMock.mock.calls[0][0]).toBe(
      `https://api.example.invalid/api/v1/admin/users/${accountId}/standing`,
    );
    expect(fetchMock.mock.calls[0][1].method).toBe('GET');
    expect(new Headers(fetchMock.mock.calls[0][1].headers).get('Authorization')).toBe(
      'Bearer aaa.bbb.ccc',
    );
    expect(result).toEqual({
      status: 'ready',
      data: {
        screen: 'AD05',
        resourceId: suppliedId,
        resourceModule: undefined,
        authorizedModules: [],
        rows: [],
        fields: {
          accountId: { value: accountId },
          ownerState: { value: 'Suspended' },
          ownerRevision: { value: '3' },
          changedAtUtc: { value: account.changedAtUtc },
        },
      },
    });
    expect(JSON.stringify(result)).not.toContain('private');
  });

  it.each([null, undefined])(
    'accepts Active revision zero with an absent change date (%s)',
    async (changedAtUtc) => {
      globalThis.fetch = vi.fn().mockResolvedValue(
        Response.json({
          accountId,
          ownerState: 'Active',
          ownerRevision: 0,
          changedAtUtc,
        }),
      );
      const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
      await signIn(standingGrant);
      const result = await provider.load(requestStanding);
      expect(result.status).toBe('ready');
      expect(result.data?.fields['changedAtUtc']).toBeUndefined();
    },
  );

  it.each(['Active', 'Deactivated', 'Deleted'])(
    'accepts a valid persisted %s standing',
    async (ownerState) => {
      globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ ...account, ownerState }));
      const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
      await signIn(standingGrant);
      expect((await provider.load(requestStanding)).data?.fields['ownerState']).toEqual({
        value: ownerState,
      });
    },
  );

  it.each([
    { accountId: otherAccountId },
    { accountId: undefined },
    { accountId: 7 },
    { ownerState: 'Unknown' },
    { ownerState: undefined },
    { ownerState: 7 },
    { ownerRevision: '3' },
    { ownerRevision: undefined },
    { ownerRevision: Number.MAX_SAFE_INTEGER + 1 },
    { ownerRevision: 1.2 },
    { ownerRevision: -1 },
    { ownerRevision: 0 },
    { ownerRevision: 0, ownerState: 'Deleted', changedAtUtc: null },
    { ownerRevision: 0, ownerState: 'Active' },
    { changedAtUtc: null },
    { changedAtUtc: '2026-02-30T12:00:00Z' },
    { changedAtUtc: '2026-11-29T12:00:00+01:00' },
  ])('withholds the account for an invalid response %j', async (override) => {
    globalThis.fetch = vi.fn().mockResolvedValue(Response.json({ ...account, ...override }));
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn(standingGrant);
    expect(await provider.load(requestStanding)).toEqual({ status: 'invalid-response' });
  });

  it('does not send malformed inputs or a lookup without the exact account-wide grant', async () => {
    const fetchMock = vi.fn();
    globalThis.fetch = fetchMock;
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    expect(await provider.load(requestStanding)).toEqual({ status: 'denied' });
    await signIn([{ permission: 'moderation.case.read', module: 'social' }]);
    expect(await provider.load(requestStanding)).toEqual({ status: 'denied' });
    await signIn(standingGrant);
    for (const resourceId of [
      'unknown-account',
      '00000000-0000-0000-0000-000000000000',
      undefined,
    ]) {
      expect(await provider.load({ screen: 'AD05', resourceId })).toEqual({
        status: 'invalid-input',
      });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    { response: () => new Response('private detail', { status: 403 }), expected: 'denied' },
    { response: () => new Response('private detail', { status: 404 }), expected: 'not-found' },
    { response: () => new Response('private detail', { status: 503 }), expected: 'unavailable' },
    { response: () => new Response('private malformed JSON'), expected: 'invalid-response' },
    { response: () => Response.json(null), expected: 'invalid-response' },
    { response: () => new Response(null, { status: 204 }), expected: 'invalid-response' },
  ])('reports a safe $expected response without details', async ({ response, expected }) => {
    globalThis.fetch = vi.fn().mockResolvedValue(response());
    const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
    await signIn(standingGrant);
    expect(await provider.load(requestStanding)).toEqual({ status: expected });
  });

  it('rejects an expired standing session before sending a request', async () => {
    vi.useFakeTimers();
    try {
      const fetchMock = vi.fn();
      globalThis.fetch = fetchMock;
      const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
      await signIn(standingGrant);
      vi.setSystemTime(Date.now() + 60_001);
      expect(await provider.load(requestStanding)).toEqual({ status: 'denied' });
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it.each(['logout', 'replace', 'revoke'] as const)(
    'discards a late account after session %s',
    async (action) => {
      let respond!: (response: Response) => void;
      globalThis.fetch = vi.fn().mockReturnValue(
        new Promise<Response>((resolve) => {
          respond = resolve;
        }),
      );
      const provider = setup('https://api.example.invalid', 'aaa.bbb.ccc');
      await signIn(standingGrant);
      const pending = provider.load(requestStanding);
      const session = TestBed.inject(SessionBoundary);
      if (action === 'logout') session.logout();
      if (action === 'replace') await signIn(standingGrant, otherAccountId);
      if (action === 'revoke') {
        readSession.mockResolvedValue({
          kind: 'verified',
          session: { ...session.state().session, grants: [] },
        });
        await session.revalidate();
      }
      respond(Response.json(account));
      expect(await pending).toEqual({ status: 'denied' });
    },
  );

  it('keeps only the latest account and masks it immediately on logout', async () => {
    let respond!: (response: Response) => void;
    globalThis.fetch = vi
      .fn()
      .mockReturnValueOnce(
        new Promise<Response>((resolve) => {
          respond = resolve;
        }),
      )
      .mockResolvedValueOnce(Response.json({ ...account, accountId: otherAccountId }));
    setup('https://api.example.invalid', 'aaa.bbb.ccc');
    const boundary = TestBed.inject(AdminReviewBoundary);
    await signIn(standingGrant);
    const first = boundary.load(requestStanding);
    await boundary.load({ ...requestStanding, resourceId: otherAccountId });
    respond(Response.json(account));
    await first;
    expect(boundary.state().data?.fields['accountId']?.value).toBe(otherAccountId);
    TestBed.inject(SessionBoundary).logout();
    expect(boundary.state().data).toBeUndefined();
  });
});
