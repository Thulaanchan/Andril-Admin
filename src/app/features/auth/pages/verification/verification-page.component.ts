import {
  Component,
  ElementRef,
  QueryList,
  ViewChildren,
  effect,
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
  private readonly codeChallenge = signal<VerificationChallenge | null>(null);
  @ViewChildren('codeInput') private inputs!: QueryList<ElementRef<HTMLInputElement>>;

  constructor() {
    effect(() => {
      const challenge = this.challenge();
      this.clearCode();
      this.codeChallenge.set(challenge);
    });
  }

  slots(): number[] {
    return Array.from({ length: this.challenge()?.length ?? 6 }, (_, index) => index);
  }
  disabled(): boolean {
    const challenge = this.challenge();
    return !challenge || this.codeChallenge() !== challenge || this.expired() ||
      this.view() === 'loading' || this.view() === 'unavailable';
  }
  expired(): boolean {
    const challenge = this.challenge();
    return this.view() === 'expired' || (!!challenge &&
      (!Number.isFinite(challenge.expiresAt) || challenge.expiresAt <= Date.now()));
  }
  codeInvalid(): boolean {
    return !this.expired() &&
      (this.view() === 'invalid' || !!this.challenge()?.invalidCode || this.inputError());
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
    const challenge = this.challenge();
    if (!challenge || this.disabled()) return;
    const values = this.values();
    const alphabet = challenge.alphabet === 'numeric' ? /^[0-9]$/ : /^[a-zA-Z0-9]$/;
    if (values.length !== challenge.length || this.slots().some((index) => !alphabet.test(values[index] ?? ''))) {
      this.inputError.set(true);
      return;
    }
    this.clearCode();
    this.verifyRequested.emit(values.join(''));
  }
  chooseFactor(factorId: string): void {
    const challenge = this.challenge();
    if (
      this.disabled() ||
      !challenge ||
      challenge.factorId === factorId ||
      !challenge.factors?.some((factor) => factor.id === factorId)
    ) return;
    this.clearCode();
    this.factorSelected.emit(factorId);
  }
  resend(): void {
    if (!this.disabled() && this.resendAvailable()) {
      this.clearCode();
      this.resendRequested.emit();
    }
  }
  cancel(): void {
    this.clearCode();
    this.cancelled.emit();
  }

  private clearCode(): void {
    this.values.set([]);
    this.inputError.set(false);
  }
}
