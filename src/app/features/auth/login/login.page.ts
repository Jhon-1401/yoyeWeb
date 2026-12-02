import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  private readonly fb = inject(FormBuilder);
  public readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  public readonly showPassword = signal<boolean>(false);
  public readonly errorMessage = signal<string | null>(null);

  public readonly loginForm = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    contrasena: ['', [Validators.required, Validators.minLength(6)]],
  });

  public togglePassword(): void {
    this.showPassword.update((v) => !v);
  }

  public async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage.set('Completa un correo válido y una contraseña de al menos 6 caracteres.');
      return;
    }

    this.errorMessage.set(null);
    const { correo, contrasena } = this.loginForm.getRawValue();
    const res = await this.authService.login({ correo, contrasena });

    if (res.success) {
      await this.router.navigate(['/cuentos']);
    } else {
      this.errorMessage.set(res.message || 'No fue posible iniciar sesión.');
    }
  }
}
