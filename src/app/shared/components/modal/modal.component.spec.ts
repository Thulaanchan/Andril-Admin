import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, afterEach, describe, it, expect } from 'vitest';
import { ModalComponent } from './modal.component';
@Component({
  standalone: true,
  imports: [ModalComponent],
  template: `<button class="opener" (click)="open.set(true)">Help</button
    ><app-modal [open]="open()" heading="Interface help" (closed)="open.set(false)"
      ><button class="first-action">First</button
      ><button class="last-action">Last</button>
      <div hidden><button>Hidden action</button></div>
      <button tabindex="-1">Programmatic focus only</button></app-modal
    >`,
})
class Host {
  readonly open = signal(false);
}
describe('Accessible dialog interaction', () => {
  let originalShow: PropertyDescriptor | undefined;
  let originalClose: PropertyDescriptor | undefined;
  beforeEach(() => {
    originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
    originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    if (originalShow) Object.defineProperty(HTMLDialogElement.prototype, 'showModal', originalShow);
    else delete (HTMLDialogElement.prototype as any).showModal;
    if (originalClose) Object.defineProperty(HTMLDialogElement.prototype, 'close', originalClose);
    else delete (HTMLDialogElement.prototype as any).close;
  });
  function setup() {
    const f = TestBed.createComponent(Host);
    f.detectChanges();
    const opener = f.nativeElement.querySelector('.opener');
    opener.focus();
    opener.click();
    f.detectChanges();
    return { f, opener, dialog: f.nativeElement.querySelector('dialog') as HTMLDialogElement };
  }
  it('uses a native named dialog and initially focuses its labelled close control', () => {
    const { dialog } = setup();
    expect(dialog.open).toBe(true);
    expect(document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe(
      'Interface help',
    );
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Close dialog');
  });
  it('contains Tab and Shift-Tab focus within the dialog', () => {
    const { dialog } = setup();
    const close = dialog.querySelector('button')!;
    const last = dialog.querySelector<HTMLButtonElement>('.last-action')!;
    last.focus();
    last.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(close);
    close.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }),
    );
    expect(document.activeElement).toBe(last);
  });
  it('Escape dismisses the dialog and restores the opener focus', () => {
    const { f, opener, dialog } = setup();
    dialog.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    f.detectChanges();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });
  it('the accessible close button restores focus', () => {
    const { f, opener, dialog } = setup();
    dialog.querySelector<HTMLButtonElement>('button')!.click();
    f.detectChanges();
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(opener);
  });
});
