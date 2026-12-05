import { InjectionToken } from '@angular/core';
import { AuthResult, Credentials, SessionResult } from '../../models/auth/auth-state';
import { PermissionDefinition, PermissionGrant } from '../../models/permissions/permission';
export interface AuthProvider {
  readonly available: boolean;
  signIn(credentials: Credentials): Promise<AuthResult>;
  verify(code: string): Promise<AuthResult>;
  resend(): Promise<AuthResult>;
  readSession(): Promise<SessionResult>;
  readonly landingPath?: string;
  routePermission?(path: string): PermissionGrant | undefined;
  selectFactor?(factorId: string): Promise<AuthResult>;
  clear?(): void;
  logout?(): Promise<boolean>;
}
// No transport, endpoint, token, identity storage or grant issuer is registered.
class UnavailableAuthProvider implements AuthProvider {
  readonly available = false;
  async signIn(): Promise<AuthResult> {
    return { kind: 'unavailable' };
  }
  async verify(): Promise<AuthResult> {
    return { kind: 'unavailable' };
  }
  async resend(): Promise<AuthResult> {
    return { kind: 'unavailable' };
  }
  async readSession(): Promise<SessionResult> {
    return { kind: 'unavailable' };
  }
}
export const AUTH_PROVIDER = new InjectionToken<AuthProvider>('Admin authentication provider', {
  providedIn: 'root',
  factory: () => new UnavailableAuthProvider(),
});
// Empty until the approved backend supplies the permission vocabulary.
export const PERMISSION_CATALOG = new InjectionToken<readonly PermissionDefinition[]>(
  'Admin permission catalog',
  {
    providedIn: 'root',
    factory: () => Object.freeze([]),
  },
);
