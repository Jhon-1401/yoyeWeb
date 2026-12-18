import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-studio-topbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="topbar glass-panel">
      <div class="topbar-left">
        <a routerLink="/cuentos" class="brand">
          <img src="branding/yeyito-login-256.png" alt="Yeyito" class="brand-logo-img" />
          <span class="brand-logo">Yeyito</span>
          <span class="brand-sub">Estudio Web</span>
        </a>

        <nav class="main-nav" aria-label="Navegación principal">
          <a
            routerLink="/cuentos"
            routerLinkActive="active"
            [routerLinkActiveOptions]="{ exact: true }"
            class="nav-link"
          >
            Catálogo
          </a>

          <a routerLink="/admin/anuncios" routerLinkActive="active" class="nav-link">
            Anuncios
          </a>

          @if (authService.isAdmin()) {
            <a routerLink="/admin/usuarios" routerLinkActive="active" class="nav-link">
              Usuarios
            </a>
            <a routerLink="/admin/categorias" routerLinkActive="active" class="nav-link">
              Categorías
            </a>
          }
        </nav>
      </div>

      <div class="topbar-actions">
        <div class="user-chip">
          <span class="user-name">
            {{ authService.currentUser()?.nombre_usuario || authService.currentUser()?.correo }}
          </span>
          @if (primaryRole()) {
            <span class="role-badge" [class.role-admin]="primaryRole() === 'ADMIN'">
              {{ primaryRole() }}
            </span>
          }
        </div>
        <a routerLink="/cuentos/nuevo" class="btn btn-primary">+ Nuevo cuento</a>
        <button type="button" class="btn btn-secondary" (click)="onLogout()">Salir</button>
      </div>
    </header>
  `,
  styles: [
    `
      .topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0.9rem 1.35rem;
        flex-wrap: wrap;
      }

      .topbar-left {
        display: flex;
        align-items: center;
        gap: 1.5rem;
        flex-wrap: wrap;
      }

      .brand {
        display: inline-flex;
        align-items: center;
        gap: 0.6rem;

        .brand-logo-img {
          width: 32px;
          height: 32px;
          border-radius: 9px;
          object-fit: cover;
          flex-shrink: 0;
        }

        .brand-logo {
          font-size: 1.4rem;
          font-weight: 800;
          letter-spacing: -0.02em;

          .accent {
            color: var(--royal-blue);
          }
        }

        .brand-sub {
          color: var(--text-secondary);
          font-size: 0.86rem;
        }
      }

      .main-nav {
        display: flex;
        align-items: center;
        gap: 0.4rem;
        flex-wrap: wrap;
      }

      .nav-link {
        padding: 0.45rem 0.9rem;
        border-radius: 999px;
        font-size: 0.86rem;
        font-weight: 600;
        color: var(--text-secondary);
        border: 1px solid transparent;
        transition: all 0.18s ease;

        &:hover {
          color: var(--text-primary);
          background: rgba(255, 255, 255, 0.05);
        }

        &.active {
          color: #ffffff;
          background: rgba(65, 105, 225, 0.22);
          border-color: rgba(65, 105, 225, 0.45);
        }
      }

      .topbar-actions {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        flex-wrap: wrap;
      }

      .user-chip {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.38rem 0.75rem;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid var(--border-subtle);
        color: var(--text-secondary);
        font-size: 0.84rem;
      }

      .role-badge {
        padding: 0.12rem 0.5rem;
        border-radius: 999px;
        font-size: 0.7rem;
        font-weight: 800;
        letter-spacing: 0.04em;
        background: rgba(56, 189, 248, 0.16);
        color: #7dd3fc;

        &.role-admin {
          background: rgba(245, 158, 11, 0.18);
          color: #fcd34d;
        }
      }
    `,
  ],
})
export class StudioTopbarComponent {
  public readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  public readonly primaryRole = computed<string>(() => {
    if (this.authService.isAdmin()) return 'ADMIN';
    if (this.authService.isEditor()) return 'EDITOR';
    const first = this.authService.currentUser()?.roles?.[0];
    return first ? String(first).toUpperCase() : '';
  });

  public async onLogout(): Promise<void> {
    this.authService.logout();
    await this.router.navigate(['/login']);
  }
}
