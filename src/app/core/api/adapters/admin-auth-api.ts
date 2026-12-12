import { inject, Injectable } from '@angular/core';
import { ModuleScope } from '../../models/module-scope/module-scope';
import { AdminRead, adminReads } from '../../services/auth/admin-reads';
import { AdminReadResult, projectAdminRead } from './admin-read-result';
import { BackendEndpoint } from '../backend-endpoint';

type Result<T> = { kind: 'verified'; value: T } | { kind: 'denied'; status?: 401 | 403 } | { kind: 'unavailable'; status?: 409 | 422; malformed?: true };
type ReviewResult<T> = Result<T> | { kind: 'not-found' };

interface CurrentSession {
  sessionId: string;
  validUntil: number | null;
  revision: number;
}

const uuid = /^[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
const bearer = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const denied = { kind: 'denied' } as const;
const unavailable = { kind: 'unavailable' } as const;

@Injectable({ providedIn: 'root' })
export class AdminAuthApi {
  private readonly endpoint = inject(BackendEndpoint);

  async synchronizeSession(token: string): Promise<Result<number>> {
    const result = await this.request('/api/v1/account/sessions/synchronize', token, { emptyPost: true });
    if (result.kind !== 'verified') return result;
    const revision = result.value['revision'];
    if (typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) return unavailable;
    return { kind: 'verified', value: revision };
  }

  async currentSession(token: string, sessionId: string): Promise<Result<CurrentSession>> {
    if (!uuid.test(sessionId)) return denied;
    const result = await this.request('/api/v1/account/sessions/current', token);
    if (result.kind !== 'verified') return result;
    const body = result.value;
    if (body['valid'] !== true || body['sessionId'] !== sessionId) return denied;
    const expiry = body['validUntilUtc'];
    const validUntil = expiry === null ? null : typeof expiry === 'string' ? Date.parse(expiry) : NaN;
    if (validUntil !== null && (!Number.isFinite(validUntil) || validUntil <= Date.now())) return denied;
    const revision = body['revision'];
    const checkpoint = body['checkpoint'];
    if (typeof checkpoint !== 'string' || !checkpoint.trim() ||
        typeof revision !== 'number' || !Number.isSafeInteger(revision) || revision < 1) return unavailable;
    return { kind: 'verified', value: { sessionId, validUntil, revision } };
  }

  async permission(token: string, permission: string, scope?: ModuleScope): Promise<Result<boolean>> {
    const query = new URLSearchParams({ permission });
    if (scope !== undefined) query.set('moduleScope', scope);
    const result = await this.request('/api/v1/admin/access-control/me/permissions?' + query, token);
    if (result.kind !== 'verified') return result;
    const body = result.value;
    if (body['permission'] !== permission || body['moduleScope'] !== (scope ?? null) ||
        typeof body['allowed'] !== 'boolean') return unavailable;
    return { kind: 'verified', value: body['allowed'] };
  }

  async revoke(token: string, session: CurrentSession, requestId: string): Promise<Result<true>> {
    if (!uuid.test(requestId) || !uuid.test(session.sessionId) ||
        !Number.isSafeInteger(session.revision) || session.revision < 1) return denied;
    const result = await this.request('/api/v1/account/sessions/revoke', token, {
      revision: session.revision,
      requestId,
    });
    if (result.kind !== 'verified') return result;
    const body = result.value;
    const revision = body['revision'];
    if (body['sessionId'] !== session.sessionId || body['operation'] !== 'revoke' ||
        typeof revision !== 'number' || !Number.isSafeInteger(revision) ||
        revision <= session.revision) return unavailable;
    return { kind: 'verified', value: true };
  }

  async reviewGet(
    path: string,
    token: string,
  ): Promise<ReviewResult<Record<string, unknown>>> {
    if (!path.startsWith('/api/v1/')) return unavailable;
    return this.request(path, token, true) as Promise<ReviewResult<Record<string, unknown>>>;
  }

  async reviewPost(
    path: string,
    token: string,
    body: Record<string, unknown>,
    idempotencyKey?: string,
  ): Promise<ReviewResult<Record<string, unknown>>> {
    if (!path.startsWith('/api/v1/')) return unavailable;
    return this.request(path, token, { postBody: body, idempotencyKey, mapNotFound: true }) as Promise<
      ReviewResult<Record<string, unknown>>
    >;
  }

  async read(token: string, read: AdminRead, signal: AbortSignal): Promise<AdminReadResult> {
    const result = await this.request(adminReads[read].endpoint, token, undefined, signal);
    if (result.kind === 'verified') return projectAdminRead(read, result.value);
    if (result.status === 401) return { kind: 'unauthorized' };
    if (result.status === 403) return { kind: 'forbidden' };
    if (result.kind === 'unavailable' && result.malformed)
      return { kind: 'invalid-response' };
    return unavailable;
  }

  private async request(
    path: string,
    token: string,
    options?:
      | { revision: number; requestId: string }
      | boolean
      | { postBody: Record<string, unknown>; idempotencyKey?: string; mapNotFound?: boolean }
      | { emptyPost: true },
    readSignal?: AbortSignal,
  ): Promise<Result<Record<string, unknown>>> {
    const revocation =
      typeof options === 'object' && options !== null && 'revision' in options ? options : undefined;
    const post =
      typeof options === 'object' && options !== null && 'postBody' in options ? options : undefined;
    const emptyPost =
      typeof options === 'object' && options !== null && 'emptyPost' in options && options.emptyPost;
    const mapNotFound = options === true || post?.mapNotFound === true;
    const origin = this.endpoint.apiBaseUrl;
    if (!origin || !bearer.test(token) || readSignal?.aborted) return unavailable;
    const headers = new Headers({ Accept: 'application/json', Authorization: 'Bearer ' + token });
    if (revocation || post) {
      headers.set('Content-Type', 'application/json');
      if (revocation) headers.set('Idempotency-Key', revocation.requestId);
      if (post?.idempotencyKey) headers.set('Idempotency-Key', post.idempotencyKey);
    }
    try {
      const response = await fetch(origin + path, {
        method: revocation || post || emptyPost ? 'POST' : 'GET',
        headers,
        body: revocation
          ? JSON.stringify({ expectedRevision: revocation.revision, operation: 'revoke' })
          : post
            ? JSON.stringify(post.postBody)
            : undefined,
        credentials: 'omit',
        redirect: 'error',
        cache: 'no-store',
        signal: readSignal
          ? AbortSignal.any([readSignal, AbortSignal.timeout(8000)])
          : AbortSignal.timeout(8000),
      });
      if (readSignal && (response.status === 401 || response.status === 403))
        return { kind: 'denied', status: response.status };
      if ([400, 401, 403].includes(response.status)) return denied;
      if (mapNotFound && response.status === 404) {
        throw new Error('__not_found__');
      }
      if (post && (response.status === 409 || response.status === 422))
        return { kind: 'unavailable', status: response.status };
      if (response.status === 204) return { kind: 'verified', value: {} };
      if (response.status !== 200) return unavailable;
      const malformed = (options === true || readSignal) ? { kind: 'unavailable', malformed: true } as const : unavailable;
      let body: unknown;
      try {
        body = await response.json();
      } catch (error) {
        return error instanceof SyntaxError ? malformed : unavailable;
      }
      if (!body || typeof body !== 'object' || Array.isArray(body)) return malformed;
      return { kind: 'verified', value: body as Record<string, unknown> };
    } catch (err) {
      if (err instanceof Error && err.message === '__not_found__') {
        return { kind: 'not-found' } as unknown as Result<Record<string, unknown>>;
      }
      return unavailable;
    }
  }
}
