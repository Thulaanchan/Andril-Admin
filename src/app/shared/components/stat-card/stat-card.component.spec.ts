import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { StatCardComponent } from './stat-card.component';
describe('Reusable stat presentation', () => {
  it('does not replace an absent metric with zero', () => {
    const f = TestBed.createComponent(StatCardComponent);
    f.componentRef.setInput('label', 'Accounts');
    f.detectChanges();
    expect(f.nativeElement.querySelector('h2').textContent).toBe('Accounts');
    expect(f.nativeElement.querySelector('.kpi-val').textContent).toBe('Unavailable');
    f.componentRef.setInput('value', '0');
    f.detectChanges();
    expect(f.nativeElement.querySelector('.kpi-val').textContent).toBe('0');
  });
  it('loading hides the metric and exposes only a decorative skeleton', () => {
    const f = TestBed.createComponent(StatCardComponent);
    f.componentRef.setInput('label', 'Accounts');
    f.componentRef.setInput('loading', true);
    f.componentRef.setInput('value', '12');
    f.detectChanges();
    expect(f.nativeElement.querySelector('.kpi-val')).toBeNull();
    expect(f.nativeElement.querySelector('[aria-hidden=true]')).toBeTruthy();
  });
});
