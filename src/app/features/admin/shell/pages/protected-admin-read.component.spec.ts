import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { AuthState } from '../../../../core/models/auth/auth-state';
import { SupabaseAdminProvider } from '../../../../core/services/auth/supabase-admin-provider';
import { SessionBoundary } from '../../../../core/state/session/session-boundary';
import { ProtectedAdminReadComponent } from './protected-admin-read.component';

describe('Protected Admin read view', () => {
  it('renders only grant lifecycle metadata and clears existing rows on session revocation', async () => {
    const state = signal<AuthState>({
      status: 'authenticated',
      session: { subject: 'subject', sessionId: 'session', expiresAt: Date.now() + 60000, grants: [] },
    });
    const readReview = vi.fn().mockResolvedValue({
      kind: 'ready',
      entries: [{ permission: 'safety.ai.review', moduleScope: 'social', operation: 'Revoke',
        recordedAtUtc: '2026-12-07T03:10:00Z', intentHash: 'must never render' }],
    });
    TestBed.configureTestingModule({
      imports: [ProtectedAdminReadComponent],
      providers: [provideRouter([]), { provide: SessionBoundary, useValue: { state } },
        { provide: SupabaseAdminProvider, useValue: { readReview } }],
    });
    const fixture = TestBed.createComponent(ProtectedAdminReadComponent);
    fixture.componentRef.setInput('read', 'grantAudit');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Loading');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Admin Grant and Revocation History');
    expect(fixture.nativeElement.querySelector('td:nth-child(4)').textContent).toContain('social');
    expect(fixture.nativeElement.textContent).not.toContain('must never render');
    state.set({ status: 'denied' });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('table')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Sign in again');
  });
});
