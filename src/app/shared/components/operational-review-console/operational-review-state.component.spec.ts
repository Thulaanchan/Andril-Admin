import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { OperationalReviewStateComponent } from './operational-review-state.component';

describe('OperationalReviewStateComponent', () => {
  let fixture: ComponentFixture<OperationalReviewStateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OperationalReviewStateComponent],
    }).compileComponents();
    fixture = TestBed.createComponent(OperationalReviewStateComponent);
    fixture.detectChanges();
  });

  it.each([
    ['loading', 'Checking authorized availability'],
    ['empty', 'No records are available to display'],
    ['unavailable', 'Operational data unavailable'],
    ['denied', 'Access denied'],
    ['error', 'Unable to load review data'],
    ['not-found', 'Requested record unavailable'],
  ] as const)('presents the %s state without payload details', (status, heading) => {
    fixture.componentRef.setInput('view', {
      status,
      data: { screen: 'AD34', fields: { secret: { value: 'PRIVATE-STATE-MARKER' } } },
    });
    fixture.detectChanges();
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain(heading);
    expect(text).not.toContain('PRIVATE-STATE-MARKER');
    expect(fixture.nativeElement.querySelector('[role="status"]')).not.toBeNull();
  });

  it('projects unexpected ready data to unavailable', () => {
    fixture.componentRef.setInput('view', {
      status: 'ready',
      data: { screen: 'AD34', fields: { token: { value: 'PRIVATE-READY-MARKER' } } },
    });
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain(
      'Operational data unavailable',
    );
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain(
      'PRIVATE-READY-MARKER',
    );
  });
});
