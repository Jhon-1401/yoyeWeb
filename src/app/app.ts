import { CommonModule } from '@angular/common';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AnunciosAdminService } from './core/services/anuncios-admin.service';
import { AuthService } from './core/services/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    @if (authService.isAuthenticated()) {
      <div class="yoye-web-layout">
        <header class="mobile-bar">
          <button type="button" class="menu-toggle" (click)="mobileMenuOpen.set(!mobileMenuOpen())">
            ☰
          </button>
          <img src="branding/yeyito-login-256.png" alt="Yeyito" class="mobile-brand-logo" />
          <span class="brand-title">Yeyito</span>
        </header>

        @if (mobileMenuOpen()) {
          <div class="sidebar-backdrop" (click)="mobileMenuOpen.set(false)"></div>
        }

        <aside class="yoye-sidebar" [class.open]="mobileMenuOpen()">
          <div class="sidebar-brand">
            <img src="branding/yeyito-login-256.png" alt="Yeyito" class="brand-logo-img" />
            <span class="brand-name">Yeyito</span>
          </div>

          <nav class="sidebar-nav">
            <a
              routerLink="/cuentos"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: false }"
              (click)="mobileMenuOpen.set(false)"
            >
              Cuentos
            </a>

            @if (authService.isAdmin()) {
              <a
                routerLink="/admin/categorias"
                routerLinkActive="active"
                (click)="mobileMenuOpen.set(false)"
              >
                Categorías
              </a>
              <a
                routerLink="/admin/podios"
                routerLinkActive="active"
                (click)="mobileMenuOpen.set(false)"
              >
                Podios y Retos
              </a>
              <a
                routerLink="/admin/hitos"
                routerLinkActive="active"
                (click)="mobileMenuOpen.set(false)"
              >
                Hitos
              </a>
              <a
                routerLink="/admin/usuarios"
                routerLinkActive="active"
                (click)="mobileMenuOpen.set(false)"
              >
                Usuarios
              </a>
            }

            <a
              routerLink="/admin/anuncios"
              routerLinkActive="active"
              class="nav-link-with-badge"
              (click)="mobileMenuOpen.set(false)"
            >
              <span>Anuncios</span>
              @if (anunciosService.habilitadosCount() > 0) {
                <span class="nav-count-badge">{{ anunciosService.habilitadosCount() }}</span>
              }
            </a>
          </nav>

          <div class="sidebar-user">
            <div class="user-avatar">{{ userInitial() }}</div>
            <div class="user-meta">
              <strong>{{ authService.currentUser()?.nombre_usuario || 'Editor' }}</strong>
              <span>{{ authService.isAdmin() ? 'ADMIN' : 'EDITOR' }}</span>
            </div>
            <button type="button" class="logout-btn" title="Cerrar sesión" (click)="logout()">
              Salir
            </button>
          </div>
        </aside>

        <main class="yoye-main-content">
          <router-outlet />
        </main>
      </div>
    } @else {
      <router-outlet />
    }
  `,
  styles: [`
    .yoye-web-layout {
      display: flex;
      min-height: 100vh;
      width: 100%;
      overflow-x: hidden;
    }
    .mobile-bar {
      display: none;
    }
    .yoye-sidebar {
      width: 236px;
      flex-shrink: 0;
      background: linear-gradient(180deg, #0b0d1b 0%, #101326 100%);
      border-right: 1px solid rgba(255, 244, 224, 0.1);
      padding: 22px 14px;
      display: flex;
      flex-direction: column;
      gap: 22px;
      position: sticky;
      top: 0;
      height: 100vh;
      box-sizing: border-box;
    }
    .sidebar-brand {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 4px 8px;
      color: #fff4e0;
      font-weight: 800;
      font-size: 18px;
    }
    .brand-logo-img {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      object-fit: cover;
      flex-shrink: 0;
      box-shadow: 0 4px 12px rgba(65, 105, 225, 0.35);
    }
    .mobile-brand-logo {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      object-fit: cover;
      flex-shrink: 0;
    }
    .sidebar-nav {
      display: flex;
      flex-direction: column;
      gap: 6px;
      flex: 1;
    }
    .sidebar-nav a {
      text-decoration: none;
      color: #c8cbe6;
      padding: 10px 12px;
      border-radius: 11px;
      font-size: 14px;
      font-weight: 700;
      transition: background 0.15s ease, color 0.15s ease;
    }
    .sidebar-nav a:hover {
      background: rgba(255, 244, 224, 0.06);
      color: #fff4e0;
    }
    .sidebar-nav a.active {
      background: #4169e1;
      color: #ffffff;
    }
    .nav-link-with-badge {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .nav-count-badge {
      min-width: 22px;
      height: 22px;
      padding: 0 7px;
      border-radius: 999px;
      background: #ffc24b;
      color: #14172e;
      font-size: 11px;
      font-weight: 900;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }
    .sidebar-user {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px;
      border-radius: 14px;
      background: rgba(255, 244, 224, 0.05);
      border: 1px solid rgba(255, 244, 224, 0.1);
    }
    .user-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: #4169e1;
      color: #fff;
      font-weight: 800;
      font-size: 14px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .user-meta {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .user-meta strong {
      font-size: 12px;
      color: #fff4e0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .user-meta span {
      font-size: 10px;
      color: #ffc24b;
      font-weight: 700;
    }
    .logout-btn {
      border: 1px solid rgba(255, 244, 224, 0.16);
      background: transparent;
      color: #c8cbe6;
      border-radius: 8px;
      padding: 5px 8px;
      font-size: 11px;
      font-weight: 700;
      cursor: pointer;
    }
    .yoye-main-content {
      flex: 1;
      min-width: 0;
    }
    .sidebar-backdrop {
      display: none;
    }
    @media (max-width: 860px) {
      .yoye-web-layout {
        flex-direction: column;
      }
      .mobile-bar {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 16px;
        background: #0b0d1b;
        border-bottom: 1px solid rgba(255, 244, 224, 0.1);
        color: #fff4e0;
        font-weight: 800;
      }
      .menu-toggle {
        border: 1px solid rgba(255, 244, 224, 0.18);
        background: #14172e;
        color: #fff4e0;
        border-radius: 8px;
        padding: 6px 10px;
        font-size: 16px;
      }
      .yoye-sidebar {
        position: fixed;
        left: -260px;
        top: 0;
        z-index: 120;
        transition: left 0.2s ease;
      }
      .yoye-sidebar.open {
        left: 0;
      }
      .sidebar-backdrop {
        display: block;
        position: fixed;
        inset: 0;
        background: rgba(6, 8, 22, 0.65);
        z-index: 110;
      }
    }
  `],
})
export class App {
  public readonly authService = inject(AuthService);
  public readonly anunciosService = inject(AnunciosAdminService);
  private readonly router = inject(Router);
  public readonly mobileMenuOpen = signal(false);

  constructor() {
    effect(() => {
      if (this.authService.isAuthenticated()) {
        void this.anunciosService.refreshSidebarBadge();
      }
    });
  }

  public readonly userInitial = computed(() => {
    const name = this.authService.currentUser()?.nombre_usuario?.trim() || 'Y';
    return name.charAt(0).toUpperCase();
  });

  logout(): void {
    this.mobileMenuOpen.set(false);
    this.authService.logout();
    void this.router.navigate(['/login']);
  }
}
