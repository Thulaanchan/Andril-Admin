import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ReviewView } from '../../../../../shared/components/review-presentation/review-view';
import { projectAuditReview } from '../../services/audit-review-policy';
import { AuditLogListComponent } from './audit-log-list.component';

function privateAuditEvidence(): ReviewView {
  return {
    status: 'ready',
    data: {
      screen: 'AD27',
      resourceId: 'event-123',
      authorizedModules: ['learning', 'hobbies', 'social'],
      fields: {
        actor: { value: 'hidden administrator' },
        body: { value: 'private conversation' },
        token: { value: 'secret-token', restricted: true },
      },
      rows: [
        {
          id: 'event-123',
          variant: 1,
          fields: { rawBody: { value: 'raw request body' }, ip: { value: '203.0.113.9' } },
        },
      ],
    },
  };
}

describe('AuditLogListComponent (AD27)', () => {
  let fixture: ComponentFixture<AuditLogListComponent>;
  let component: AuditLogListComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AuditLogListComponent],
      providers: [provideRouter([])],
    }).compileComponents();
    fixture = TestBed.createComponent(AuditLogListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('renders an empty authorized registry without fabricated event identities or timestamps', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('System Audit Log & Activity Journal');
    expect(text).toContain('Audit history unavailable');
    expect(fixture.nativeElement.querySelectorAll('.kpi-card').length).toBe(4);
    expect(text).not.toContain('LOG-');
    expect(text).not.toContain('UTC');
    expect(text).not.toContain('Lucina');
  });

  it('discards event identities, private evidence, tokens and client metadata', () => {
    const projected = projectAuditReview(privateAuditEvidence());
    expect(projected.status).toBe('ready');
    const serialized = JSON.stringify(projected);
    for (const secret of [
      'event-123',
      'private conversation',
      'secret-token',
      'raw request body',
      '203.0.113.9',
    ]) {
      expect(serialized).not.toContain(secret);
    }
  });

  it('keeps search and filters inoperable without an approved audit query contract', () => {
    const page: HTMLElement = fixture.nativeElement;
    const filters = [...page.querySelectorAll<HTMLInputElement | HTMLSelectElement>('.filter-control')];
    expect(filters).toHaveLength(6);
    expect(filters.every((field) => field.disabled)).toBe(true);
    expect(page.querySelector('button[download], a[download]')).toBeNull();
  });

  it('rejects direct export and record-deletion invocation', () => {
    expect(component.exportEvidence()).toBe(false);
    expect(component.deleteAuditRecord('event-123')).toBe(false);
    const button = fixture.nativeElement.querySelector(
      '.header-actions .button-primary',
    ) as HTMLButtonElement;
    button.disabled = false;
    button.click();
    fixture.detectChanges();
    expect(component.view().status).toBe('unavailable');
    expect(fixture.nativeElement.textContent).not.toContain('exported');
  });

  it('opens an accessible explanation drawer without creating export evidence', () => {
    const page: HTMLElement = fixture.nativeElement;
    page.querySelector<HTMLButtonElement>('.header-actions button[aria-haspopup="dialog"]')!.click();
    fixture.detectChanges();
    const dialog = fixture.nativeElement.querySelector('dialog[open]') as HTMLDialogElement;
    expect(dialog).toBeTruthy();
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();
    expect(dialog.textContent).toContain('No exact authorized audit resource');
    expect(component.exportEvidence()).toBe(false);
    dialog.querySelector<HTMLButtonElement>('.button-secondary')!.click();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('dialog[open]')).toBeNull();
  });
});
