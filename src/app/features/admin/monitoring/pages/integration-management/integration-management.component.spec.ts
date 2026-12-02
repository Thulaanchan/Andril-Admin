import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';
import { IntegrationManagementComponent } from './integration-management.component';

describe('AD39 — Integration & API Management Console', () => {
  let fixture: ComponentFixture<IntegrationManagementComponent>;
  let component: IntegrationManagementComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [IntegrationManagementComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(IntegrationManagementComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders the canonical heading, four unavailable metrics, and four review panels', () => {
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('h1')?.textContent).toContain('Integration & API Management Console');
    expect(root.querySelector('[data-screen="AD39"]')).not.toBeNull();
    expect(root.querySelectorAll('.kpi-card').length).toBe(component.config.metrics.length);
    expect(root.querySelectorAll('.operational-panel').length).toBe(component.config.panels.length);
    expect(
      Array.from(root.querySelectorAll('.kpi-value')).every(
        (node) => node.textContent?.trim() === 'Unavailable',
      ),
    ).toBe(true);
  });

  it('discards unverified private payload before it reaches the page', () => {
    fixture.componentRef.setInput('resourceId', 'PRIVATE-RESOURCE-ID-MARKER');
    fixture.componentRef.setInput('view', {
      status: 'ready',
      data: {
        screen: 'AD39',
        resourceId: 'PRIVATE-INTEGRATION-MARKER',
        authorizedModules: ['learning'],
        fields: { privateValue: { value: 'PRIVATE-INTEGRATION-MARKER' } },
        rows: [
          {
            id: 'PRIVATE-INTEGRATION-MARKER',
            variant: 1,
            fields: { detail: { value: 'PRIVATE-INTEGRATION-MARKER' } },
          },
        ],
      },
    });
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Operational data unavailable');
    expect(text).not.toContain('PRIVATE-INTEGRATION-MARKER');
  });

  it('keeps the screen denied and blocks its unsupported operations', () => {
    expect(component.addIntegration()).toBe(false);
    expect(component.rotateApiKey()).toBe(false);
    expect(component.testWebhook()).toBe(false);
    expect(component.changeQuota()).toBe(false);
    expect(component.rejectAction('unrecognized-action')).toBe(false);
    const root = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('.operation-actions button'),
    );
    expect(buttons.length).toBeGreaterThan(0);
    expect(buttons.every((button) => button.disabled)).toBe(true);
    for (const button of buttons) {
      button.disabled = false;
      button.click();
    }
    fixture.detectChanges();
    expect(component.view().status).toBe('unavailable');
    expect(root.textContent).not.toContain('Completed');
  });

  it('opens and closes an accessible information drawer without loading record data', async () => {
    const root = fixture.nativeElement as HTMLElement;
    (root.querySelector('.header-actions button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    const dialog = Array.from(root.querySelectorAll('dialog')).find(
      (item) => item.querySelector('h2')?.textContent?.trim() === component.config.dialogHeading,
    ) as HTMLDialogElement;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.querySelector('.modal-header button')?.getAttribute('aria-label')).toBe(
      'Close dialog',
    );
    expect(dialog.textContent).not.toContain('PRIVATE-INTEGRATION-MARKER');
    (dialog.querySelector('.modal-header button') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(dialog.open || dialog.hasAttribute('open')).toBe(false);
  });
});
