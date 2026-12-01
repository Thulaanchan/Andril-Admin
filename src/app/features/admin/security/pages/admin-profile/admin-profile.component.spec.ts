import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { SessionBoundary } from '../../../../../core/state/session/session-boundary';
import { projectProfileReview } from '../../services/profile-review-policy';
import { AdminProfileComponent } from './admin-profile.component';

function unsafeProfile(): ReviewView {
  return {
    status: 'ready',
    data: {
      screen: 'AD28',
      authorizedModules: ['learning', 'hobbies', 'social'],
      fields: {
        name: { value: 'Demo Admin' },
        mfa: { value: 'Active' },
        session: { value: '3 devices' },
      },
      rows: [{ id: 'session-id', variant: 1, fields: { ip: { value: '192.0.2.1' } } }],
    },
  };
}

describe('AdminProfileComponent (AD28)', () => {
  let fixture: ComponentFixture<AdminProfileComponent>;
  let component: AdminProfileComponent;
  let session: SessionBoundary;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AdminProfileComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(AdminProfileComponent);
    component = fixture.componentInstance;
    session = TestBed.inject(SessionBoundary);
    fixture.detectChanges();
  });

  it('renders unavailable profile, role, MFA and session values without prototype identity', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Admin Profile & Security Console');
    expect(text).toContain('Assigned role');
    expect(fixture.nativeElement.querySelectorAll('.kpi-card').length).toBe(4);
    expect(text).not.toContain('Demo Admin');
    expect(text).not.toContain('Super Admin');
    expect(text).not.toContain('MFA Active');
    expect(fixture.nativeElement.querySelector('input[type="password"]')).toBeNull();
  });

  it('discards identity, MFA and session details from an unverified ready payload', () => {
    const projected = projectProfileReview(unsafeProfile());
    expect(projected).toEqual({ status: 'unavailable' });
    expect(JSON.stringify(projected)).not.toContain('Demo Admin');
    expect(JSON.stringify(projected)).not.toContain('session-id');
  });

  it('rejects password, MFA and remote-session actions at the handler boundary', () => {
    expect(component.requestPasswordChange()).toBe(false);
    expect(component.requestMfaChange()).toBe(false);
    expect(component.revokeSession('session-id')).toBe(false);
    expect(component.revokeOtherSessions()).toBe(false);
    const button = fixture.nativeElement.querySelector(
      '.header-actions .button-primary',
    ) as HTMLButtonElement;
    button.disabled = false;
    button.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('input[type="password"]')).toBeNull();
    expect(component.view().status).toBe('unavailable');
  });

  it('uses only the existing local logout cleanup', () => {
    component.signOutLocally();
    expect(session.state().status).toBe('unavailable');
  });

  it('opens an accessible session explanation without exposing session identifiers', () => {
    component.openSessionDetails();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog[open]') as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.textContent).toContain('Remote revocation cannot be claimed');
    expect(dialog.textContent).not.toContain('session-id');
    component.closeSessionDetails();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeNull();
  });
});
