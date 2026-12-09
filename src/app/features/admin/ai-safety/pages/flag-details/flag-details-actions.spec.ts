import { TestBed } from '@angular/core/testing';
import { FlagDetailsComponent } from './flag-details.component';
import { AD16_FIXTURE } from '../../../../../../../tests/fixtures/ad16.fixture';

describe('AI Safety revision gate', () => {
  it('keeps the canonical human review display and has no actionable flag submission', () => {
    const fixture = TestBed.createComponent(FlagDetailsComponent);
    fixture.componentRef.setInput('view', AD16_FIXTURE);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Flag decisions are unavailable');
    expect(
      fixture.nativeElement.querySelector('[data-testid="ai-safety-operator-actions"]'),
    ).toBeNull();
    const confirm = [...fixture.nativeElement.querySelectorAll('button')].find(
      (button) => (button as HTMLButtonElement).textContent?.trim() === 'Confirm unavailable',
    ) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
  });
});
