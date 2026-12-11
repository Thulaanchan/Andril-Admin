import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { LoginFormComponent } from './login-form.component';
describe('AD01 safe form presentation', () => {
  function setup(available = false) {
    const fixture = TestBed.createComponent(LoginFormComponent);
    fixture.componentRef.setInput('available', available);
    fixture.detectChanges();
    return fixture;
  }
  it('has empty credentials and disables entry when unavailable', () => {
    const f = setup();
    expect(f.componentInstance.form.getRawValue()).toEqual({ email: '', password: '' });
    expect(f.nativeElement.querySelector('fieldset').disabled).toBe(true);
    expect(f.nativeElement.querySelector('[role=status]').textContent).toContain('unavailable');
  });
  it('uses associated labels and semantic heading', () => {
    const f = setup();
    for (const id of ['admin-email', 'admin-password'])
      expect(f.nativeElement.querySelector(`label[for="${id}"]`)).toBeTruthy();
    expect(f.nativeElement.querySelector('h2').textContent).toBe('Admin Login');
  });
  it('validates required email, email format and required password without inventing domain rules', () => {
    const f = setup(true);
    const c = f.componentInstance;
    expect(c.form.valid).toBe(false);
    c.form.setValue({ email: 'invalid', password: 'value' });
    expect(c.form.valid).toBe(false);
    c.form.controls.email.setValue('test@example.invalid');
    expect(c.form.valid).toBe(true);
  });
  it('associates visible required and format errors with the corresponding fields', () => {
    const f = setup(true);
    const page: HTMLElement = f.nativeElement;
    const email = page.querySelector<HTMLInputElement>('#admin-email')!;
    const password = page.querySelector<HTMLInputElement>('#admin-password')!;
    const form = page.querySelector('form')!;
    const submitted = vi.fn();
    f.componentInstance.submitted.subscribe(submitted);

    expect(email.getAttribute('aria-required')).toBe('true');
    expect(password.getAttribute('aria-required')).toBe('true');

    expect(email.getAttribute('aria-describedby')).toBeNull();
    expect(password.getAttribute('aria-describedby')).toBeNull();
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    f.detectChanges();
    expect(email.getAttribute('aria-describedby')).toBe('email-error');
    expect(page.querySelector('#email-error')?.textContent).toContain('Enter your email address');
    expect(page.querySelector('#email-error')?.getAttribute('role')).toBe('alert');
    expect(password.getAttribute('aria-describedby')).toBe('password-error');
    expect(page.querySelector('#password-error')?.textContent).toContain('Enter your password');
    expect(page.querySelector('#password-error')?.getAttribute('role')).toBe('alert');

    email.value = 'invalid';
    email.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    expect(page.querySelector('#email-error')?.textContent).toContain('Enter a valid email address');
    email.value = 'test@example.invalid';
    email.dispatchEvent(new Event('input', { bubbles: true }));
    f.detectChanges();
    expect(email.getAttribute('aria-describedby')).toBeNull();
    expect(submitted).not.toHaveBeenCalled();
  });
  it('supports accessible password visibility only in enabled presentation', () => {
    const f = setup(true);
    const c = f.componentInstance;
    c.togglePassword();
    f.detectChanges();
    expect(f.nativeElement.querySelector('#admin-password').type).toBe('text');
    expect(f.nativeElement.querySelector('.visibility').getAttribute('aria-label')).toBe(
      'Hide password',
    );
    c.togglePassword();
    expect(c.showPassword()).toBe(false);
  });
  it('never emits credentials while unavailable, including programmatic submit', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.submitted.subscribe(spy);
    f.componentInstance.form.setValue({ email: 'test@example.invalid', password: 'isolated' });
    f.componentInstance.submit(new Event('submit'));
    expect(spy).not.toHaveBeenCalled();
  });
  it('clears password immediately on valid isolated submission', () => {
    const f = setup(true);
    const spy = vi.fn();
    f.componentInstance.submitted.subscribe(spy);
    f.componentInstance.form.setValue({ email: 'test@example.invalid', password: 'isolated' });
    f.componentInstance.submit(new Event('submit'));
    expect(spy).toHaveBeenCalledOnce();
    expect(f.componentInstance.form.controls.password.value).toBe('');
  });
  it('blocks duplicate submission during loading and announces denial safely', () => {
    const f = setup(true);
    f.componentRef.setInput('busy', true);
    f.componentRef.setInput('invalidCredentials', true);
    f.detectChanges();
    expect(f.nativeElement.querySelector('form').getAttribute('aria-busy')).toBe('true');
    expect(f.nativeElement.querySelector('button[type=submit]').disabled).toBe(true);
    expect(f.nativeElement.querySelector('[role=alert]').textContent).toContain('not accepted');
  });
});
