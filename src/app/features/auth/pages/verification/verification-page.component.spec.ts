import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { VerificationPageComponent } from './verification-page.component';
describe('AD02 isolated presentation (no authority)', () => {
  function setup(view = 'challenge', length = 6) {
    const f = TestBed.createComponent(VerificationPageComponent);
    f.componentRef.setInput('challenge', {
      label: 'Test-only challenge',
      destination: 'test@example.invalid',
      length,
      alphabet: 'numeric',
      expiresAt: Date.now() + 1000,
      resendAt: Date.now(),
    });
    f.componentRef.setInput('view', view);
    f.detectChanges();
    return f;
  }
  it('defaults unavailable with no active account or populated code', () => {
    const f = TestBed.createComponent(VerificationPageComponent);
    f.detectChanges();
    expect(f.componentInstance.disabled()).toBe(true);
    expect(f.nativeElement.textContent).toContain('No active account');
    expect(f.nativeElement.querySelector('[role=status]')).toBeTruthy();
  });
  it('renders labelled character boxes based on isolated challenge metadata', () => {
    const f = setup('challenge', 8);
    expect(f.nativeElement.querySelectorAll('.otp-box')).toHaveLength(8);
    expect(f.nativeElement.querySelector('.otp-box').getAttribute('aria-label')).toBe(
      'Character 1 of 8',
    );
  });
  it('shows the active authenticator and clears the previous code on an explicit change', () => {
    const f = setup();
    f.componentRef.setInput('challenge', {
      ...f.componentInstance.challenge(),
      factorId: 'second-factor',
      factors: [
        { id: 'first-factor', label: 'First authenticator' },
        { id: 'second-factor', label: 'Second authenticator' },
      ],
    });
    f.detectChanges();
    const select: HTMLSelectElement = f.nativeElement.querySelector('#admin-factor');
    const selected = vi.fn();
    const verify = vi.fn();
    f.componentInstance.factorSelected.subscribe(selected);
    f.componentInstance.verifyRequested.subscribe(verify);

    expect(select.value).toBe('second-factor');
    f.componentInstance.values.set('123456'.split(''));
    select.value = 'first-factor';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    expect(selected).toHaveBeenCalledExactlyOnceWith('first-factor');
    expect(f.componentInstance.values()).toEqual([]);
    expect(verify).not.toHaveBeenCalled();
  });
  it('advances focus after a valid character and supports backspace', () => {
    const f = setup();
    const inputs = f.nativeElement.querySelectorAll('input.otp-box');
    const focus = vi.spyOn(inputs[1], 'focus');
    inputs[0].value = '1';
    f.componentInstance.onInput({ target: inputs[0] } as unknown as Event, 0);
    expect(focus).toHaveBeenCalled();
    const previous = vi.spyOn(inputs[0], 'focus');
    f.componentInstance.onKey(new KeyboardEvent('keydown', { key: 'Backspace' }), 1);
    expect(previous).toHaveBeenCalled();
  });
  it('sanitizes paste without automatically submitting verification', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.verifyRequested.subscribe(spy);
    f.componentInstance.onPaste({
      preventDefault() {},
      clipboardData: { getData: () => '12x3456' },
    } as unknown as ClipboardEvent);
    expect(f.componentInstance.values().join('')).toBe('123456');
    expect(spy).not.toHaveBeenCalled();
  });
  it('invalid input announces error and never emits an incomplete code', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.verifyRequested.subscribe(spy);
    f.componentInstance.values.set(['1']);
    f.componentInstance.submit(new Event('submit'));
    f.detectChanges();
    expect(spy).not.toHaveBeenCalled();
    expect(f.nativeElement.querySelector('[role=alert]')).toBeTruthy();
  });
  it('emits a valid code only as a presentation event and clears it', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.verifyRequested.subscribe(spy);
    f.componentInstance.values.set('123456'.split(''));
    f.componentInstance.submit(new Event('submit'));
    expect(spy).toHaveBeenCalledWith('123456');
    expect(f.componentInstance.values()).toEqual([]);
  });
  it('expired state disables verification and announces expiry', () => {
    const f = setup('expired');
    expect(f.componentInstance.disabled()).toBe(true);
    expect(f.nativeElement.querySelector('[role=alert]').textContent).toContain('expired');
  });
  it('loading state prevents verification and announces busy state', () => {
    const f = setup('loading');
    expect(f.componentInstance.disabled()).toBe(true);
    expect(f.nativeElement.querySelector('form').getAttribute('aria-busy')).toBe('true');
  });
  it('resend is available only when explicitly permitted', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.resendRequested.subscribe(spy);
    f.componentInstance.resend();
    expect(spy).not.toHaveBeenCalled();
    f.componentRef.setInput('resendAvailable', true);
    f.detectChanges();
    f.componentInstance.resend();
    expect(spy).toHaveBeenCalledOnce();
  });
  it('cancellation clears input and emits no verified identity', () => {
    const f = setup();
    const spy = vi.fn();
    f.componentInstance.cancelled.subscribe(spy);
    f.componentInstance.values.set(['1']);
    f.componentInstance.cancel();
    expect(spy).toHaveBeenCalledOnce();
    expect(f.componentInstance.values()).toEqual([]);
  });
});
