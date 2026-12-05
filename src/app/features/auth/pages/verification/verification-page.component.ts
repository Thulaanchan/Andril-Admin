import {
  Component,
  ElementRef,
  QueryList,
  ViewChildren,
  input,
  output,
  signal,
} from '@angular/core';
import { VerificationChallenge } from '../../../../core/models/auth/auth-state';
export type VerificationView = 'challenge' | 'invalid' | 'expired' | 'loading' | 'unavailable';
// Presentation only. This component cannot establish a session or grant permissions.
@Component({
  selector: 'app-verification-page',
  standalone: true,
  templateUrl: './verification-page.component.html',
})
export class VerificationPageComponent {
  readonly challenge = input<VerificationChallenge | null>(null);
  readonly view = input<VerificationView>('unavailable');
  readonly remaining = input('Unavailable');
  readonly resendAvailable = input(false);
  readonly verifyRequested = output<string>();
  readonly resendRequested = output<void>();
  readonly factorSelected = output<string>();
  readonly cancelled = output<void>();
  readonly values = signal<string[]>([]);
  readonly inputError = signal(false);
  @ViewChildren('codeInput') private inputs!: QueryList<ElementRef<HTMLInputElement>>;
  slots(): number[] {
    return Array.from({ length: this.challenge()?.length ?? 6 }, (_, index) => index);
  }
  disabled(): boolean {
    return !this.challenge() || ['expired', 'loading', 'unavailable'].includes(this.view());
  }
  onInput(event: Event, index: number): void {
    const element = event.target as HTMLInputElement;
    if (this.disabled()) {
      element.value = '';
      return;
    }
    const expression = this.challenge()?.alphabet === 'numeric' ? /[^0-9]/g : /[^a-zA-Z0-9]/g;
    const value = element.value.replace(expression, '').slice(-1);
    element.value = value;
    this.values.update((old) => {
      const values = [...old];
      values[index] = value;
      return values;
    });
    this.inputError.set(false);
    if (value) this.inputs.get(index + 1)?.nativeElement.focus();
  }
  onKey(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.values()[index])
      this.inputs.get(index - 1)?.nativeElement.focus();
  }
  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    if (this.disabled()) return;
    const expression = this.challenge()?.alphabet === 'numeric' ? /[^0-9]/g : /[^a-zA-Z0-9]/g;
    const values = (event.clipboardData?.getData('text') ?? '')
      .replace(expression, '')
      .slice(0, this.challenge()!.length)
      .split('');
    this.values.set(values);
    this.inputError.set(false);
    this.inputs.get(Math.min(values.length, this.challenge()!.length - 1))?.nativeElement.focus();
  }
  submit(event: Event): void {
    event.preventDefault();
    if (this.disabled()) return;
    const code = this.values().join('');
    if (code.length !== this.challenge()!.length) {
      this.inputError.set(true);
      return;
    }
    this.values.set([]);
    this.verifyRequested.emit(code);
  }
  resend(): void {
    if (!this.disabled() && this.resendAvailable()) {
      this.values.set([]);
      this.resendRequested.emit();
    }
  }
  cancel(): void {
    this.values.set([]);
    this.cancelled.emit();
  }
}
