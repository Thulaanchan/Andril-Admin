import {
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
let nextDialogId = 0;
@Component({
  selector: 'app-modal',
  standalone: true,
  template: `<dialog
    #dialog
    [class.drawer]="layout() === 'drawer'"
    [attr.aria-labelledby]="titleId"
    (cancel)="dismiss($event)"
    (keydown)="onKey($event)"
  >
    <div class="modal-header">
      <h2 [id]="titleId">{{ heading() }}</h2>
      <button #close type="button" aria-label="Close dialog" (click)="closed.emit()">×</button>
    </div>
    <div class="modal-body"><ng-content /></div>
  </dialog>`,
  styles: [
    `
      dialog {
        position: fixed;
        inset: 0;
        margin: auto;
        width: min(var(--andril-dialog-width, 680px), calc(100vw - 40px));
        max-height: calc(100dvh - 48px);
        padding: 40px;
        border: 1.5px solid #d9e9e8;
        border-radius: 28px;
        color: #163238;
        background: #fff;
        box-shadow: 0 30px 70px -15px #075e6333;
      }
      dialog.drawer {
        inset: var(--andril-drawer-top, 70px) 0 0 auto;
        margin: 0;
        width: min(var(--andril-dialog-width, 540px), calc(100vw - 24px));
        height: calc(100dvh - var(--andril-drawer-top, 70px));
        max-height: none;
        border-radius: 0;
        padding: 28px;
      }
      dialog::backdrop {
        background: #16323899;
        backdrop-filter: blur(10px);
      }
      .modal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 20px;
        margin-bottom: 20px;
      }
      h2 {
        font-size: 24px;
      }
      button {
        width: 36px;
        height: 36px;
        border: 1px solid #d9e9e8;
        border-radius: 8px;
        background: #f8fafc;
        color: #163238;
        font-size: 24px;
        cursor: pointer;
      }
      button:focus-visible {
        outline: 3px solid #006d77;
        outline-offset: 3px;
      }
      .modal-body {
        font-size: 15px;
        line-height: 1.6;
      }
    `,
  ],
})
export class ModalComponent {
  readonly layout = input<'dialog' | 'drawer'>('dialog');
  readonly open = input(false);
  readonly heading = input.required<string>();
  readonly closed = output<void>();
  readonly titleId = `andril-dialog-${++nextDialogId}`;
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly close = viewChild<ElementRef<HTMLButtonElement>>('close');
  private previous: HTMLElement | null = null;
  constructor() {
    effect(() => {
      const element = this.dialog()?.nativeElement;
      if (!element) return;
      if (this.open()) {
        if (!element.open) {
          this.previous = document.activeElement as HTMLElement;
          if (typeof element.showModal === 'function') element.showModal();
          else element.setAttribute('open', '');
          this.close()?.nativeElement.focus();
        }
      } else if (element.open) {
        this.closeAndRestore(element);
      }
    });
    inject(DestroyRef).onDestroy(() => {
      const element = this.dialog()?.nativeElement;
      if (element?.open) this.closeAndRestore(element);
    });
  }

  private closeAndRestore(element: HTMLDialogElement): void {
    if (typeof element.close === 'function') element.close();
    element.removeAttribute('open');
    if (this.previous?.isConnected) this.previous.focus();
    this.previous = null;
  }
  dismiss(event: Event): void {
    event.preventDefault();
    this.closed.emit();
  }
  onKey(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.dismiss(event);
      return;
    }
    if (event.key !== 'Tab') return;
    const elements = Array.from(
      this.dialog()!.nativeElement.querySelectorAll<HTMLElement>(
        'button,a[href],input:not([type="hidden"]),select,textarea,summary,[tabindex]',
      ),
    ).filter((element) => element.tabIndex >= 0 && !element.matches(':disabled') &&
      !element.closest('[hidden],[inert]') &&
      (typeof element.checkVisibility !== 'function' || element.checkVisibility({ visibilityProperty: true })));
    const first = elements[0],
      last = elements.at(-1);
    if (!first) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }
}
