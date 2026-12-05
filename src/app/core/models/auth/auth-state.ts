import { PermissionGrant } from '../permissions/permission';
// Internal frontend models; these are not backend DTOs or a token contract.
export interface Credentials {
  readonly email: string;
  readonly password: string;
}
export interface VerificationFactor {
  readonly id: string;
  readonly label: string;
}
export interface VerificationChallenge {
  readonly label: string;
  readonly destination: string;
  readonly length: number;
  readonly alphabet: 'numeric' | 'alphanumeric';
  readonly expiresAt: number;
  readonly resendAt: number;
  readonly factors?: readonly VerificationFactor[];
  readonly factorId?: string;
  readonly enrollmentSecret?: string;
  readonly invalidCode?: boolean;
}
export interface VerifiedSession {
  readonly subject: string;
  readonly sessionId: string;
  readonly expiresAt: number;
  readonly grants: readonly PermissionGrant[];
}
export type AuthStatus =
  | 'unauthenticated'
  | 'unavailable'
  | 'authenticating'
  | 'verification-required'
  | 'authenticated'
  | 'expired'
  | 'denied';
export interface AuthState {
  readonly status: AuthStatus;
  readonly session?: VerifiedSession;
  readonly challenge?: VerificationChallenge;
}
export type AuthResult =
  | { readonly kind: 'unavailable' | 'denied' | 'session-check-required' }
  | { readonly kind: 'challenge'; readonly challenge: VerificationChallenge };
export type SessionResult =
  | { readonly kind: 'unavailable' | 'denied' }
  | { readonly kind: 'verified'; readonly session: VerifiedSession };
