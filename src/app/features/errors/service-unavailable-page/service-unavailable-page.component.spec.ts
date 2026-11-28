import { TestBed } from '@angular/core/testing';
import { describe, it, expect } from 'vitest';
import { ServiceUnavailablePageComponent } from './service-unavailable-page.component';
describe('Unavailable page', () => {
 it('provides a named main landmark and local branding without operational controls', async () => {
  const f = TestBed.createComponent(ServiceUnavailablePageComponent); await f.whenStable();
  const el: HTMLElement = f.nativeElement;
  expect(el.querySelector('main')?.getAttribute('aria-labelledby')).toBe('page-title');
  expect(el.querySelector('img')?.getAttribute('src')).toBe('brand/andril_logo_crop.png');
  expect(el.querySelector('img')?.getAttribute('alt')).toBe('Andril Admin Portal');
  expect(el.querySelector('input, form, button, a')).toBeNull();
 });
});
