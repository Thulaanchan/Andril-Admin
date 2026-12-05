import { Component, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Credentials } from '../../../../core/models/auth/auth-state';
@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './login-form.component.html',
})
export class LoginFormComponent {
  readonly logoutWarning = input(false);
  readonly providerFailure = input(false);
  readonly available = input(false);
  readonly busy = input(false);
  readonly invalidCredentials = input(false);
  readonly submitted = output<Credentials>();
  readonly showPassword = signal(false);
  readonly form = new FormGroup({
    email: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.email],
    }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
  });
  togglePassword(): void {
    if (this.available() && !this.busy()) this.showPassword.update((value) => !value);
  }
  submit(event: Event): void {
    event.preventDefault();
    if (!this.available() || this.busy()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const credentials = this.form.getRawValue();
    this.form.controls.password.reset();
    this.showPassword.set(false);
    this.submitted.emit(credentials);
  }
}
