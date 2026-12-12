import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectRolesReview } from '../../services/roles-review-policy';
import { RolesComponent } from './roles.component';

function privateRoleView(): ReviewView {
  return {
    status: 'ready',
    data: {
      screen: 'AD25',
      resourceId: 'private-role-id',
      authorizedModules: ['learning', 'hobbies', 'social'],
      fields: { roleName: { value: 'Synthetic Super Admin' }, staff: { value: 'Lucina' } },
      rows: [{ id: 'role-id', variant: 1, fields: { permission: { value: '*' } } }],
    },
  };
}

describe('RolesComponent (AD25)', () => {
  let fixture: ComponentFixture<RolesComponent>;
  let component: RolesComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RolesComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(RolesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the canonical role matrix with unavailable values and no synthetic identities', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('AD25');
    expect(text).toContain('System role capabilities matrix');
    expect(fixture.nativeElement.querySelectorAll('.kpi-card').length).toBe(4);
    expect(text.match(/Unavailable/g)?.length).toBeGreaterThanOrEqual(4);
    expect(text).not.toContain('Super Admin');
    expect(text).not.toContain('Lucina');
  });

  it('keeps product scopes isolated and finance access independent', () => {
    const headers = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('thead th'),
    ).map((cell) => cell.textContent?.trim());
    expect(headers).toContain('Learning');
    expect(headers).toContain('Hobbies');
    expect(headers).toContain('Social');
    expect(headers).toContain('Finance / economy');
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Module scope is evaluated independently.');
    expect(text).toContain('Finance access is not inherited.');
    expect(text).not.toContain('Dating');
    expect(text).not.toContain('Admin module');
  });

  it('drops ready role data, wildcard grants and identity fields before presentation', () => {
    const projected = projectRolesReview(privateRoleView());
    expect(projected).toEqual({ status: 'unavailable' });
    expect(JSON.stringify(projected)).not.toContain('private-role-id');
    expect(JSON.stringify(projected)).not.toContain('Synthetic Super Admin');
  });

  it('rejects direct permission-change invocation at the handler boundary', () => {
    expect(component.requestPermissionChange()).toBe(false);
    expect(
      component.requestPermissionChange({ selfElevation: true, financeGrant: true, wildcard: true }),
    ).toBe(false);
    const button = fixture.nativeElement.querySelector(
      'button.button-primary',
    ) as HTMLButtonElement;
    button.disabled = false;
    button.click();
    fixture.detectChanges();
    expect(component.view().status).toBe('unavailable');
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('successfully');
  });

  it('opens the accessible role-catalog drawer without exposing a role record', () => {
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('.header-actions button[aria-haspopup="dialog"]')!.click();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog[open]') as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.textContent).toContain('No exact, independently authorized role resource');
    dialog.querySelector<HTMLButtonElement>('.button-secondary')!.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeNull();
  });
});
