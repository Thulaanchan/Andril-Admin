import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectSettingsReview } from '../../services/settings-review-policy';
import { SystemHealthComponent } from './system-health.component';

function unverifiedSettings(): ReviewView {
  return {
    status: 'ready',
    data: {
      screen: 'AD26',
      authorizedModules: ['learning', 'hobbies', 'social'],
      fields: {
        healthy: { value: 'true' },
        maintenance: { value: 'enabled' },
        retention: { value: '30 days' },
      },
      rows: [{ id: 'setting-id', variant: 1, fields: { value: { value: 'secret config' } } }],
    },
  };
}

describe('SystemHealthComponent (AD26)', () => {
  let fixture: ComponentFixture<SystemHealthComponent>;
  let component: SystemHealthComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SystemHealthComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(SystemHealthComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('keeps monitoring and configuration separate and labels values unavailable', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Platform monitoring');
    expect(text).toContain('System configuration');
    expect(text).toContain('Health signals');
    expect(fixture.nativeElement.querySelectorAll('.kpi-card').length).toBe(4);
    expect(text).not.toContain('Operational');
    expect(text).not.toContain('Healthy');
    expect(text).not.toContain('30 minutes');
    expect(
      Array.from(
        (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input'),
      ).every((input) => input.disabled),
    ).toBe(true);
  });

  it('discards ready health and configuration values before presentation', () => {
    const projected = projectSettingsReview(unverifiedSettings());
    expect(projected).toEqual({ status: 'unavailable' });
    expect(JSON.stringify(projected)).not.toContain('secret config');
    expect(JSON.stringify(projected)).not.toContain('enabled');
  });

  it('rejects direct configuration and monitoring actions at the handler boundary', () => {
    expect(component.saveConfiguration()).toBe(false);
    expect(component.publishConfiguration()).toBe(false);
    expect(component.setMaintenanceMode(true)).toBe(false);
    expect(component.changeFeatureFlag('anything', true)).toBe(false);
    expect(component.runHealthProbe()).toBe(false);
    const button = fixture.nativeElement.querySelector(
      '.settings-actions .button-primary',
    ) as HTMLButtonElement;
    button.disabled = false;
    button.click();
    fixture.detectChanges();
    expect(component.view().status).toBe('unavailable');
    expect(fixture.nativeElement.textContent).toContain('Maintenance modeUnavailable');
  });

  it('opens a safe configuration-source drawer without changing settings', () => {
    component.openConfigurationReview();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog[open]') as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(dialog.textContent).toContain('has not changed or published');
    expect(component.publishConfiguration()).toBe(false);
    component.closeConfigurationReview();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeNull();
  });
});
