import { Routes } from '@angular/router';
import { adminGuard, authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    redirectTo: 'cuentos',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login/login.page').then((m) => m.LoginPage),
    title: 'Iniciar sesión — YEYE Lee Estudio',
  },
  {
    path: 'cuentos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/books/books-list/books-list.page').then((m) => m.BooksListPage),
    title: 'Catálogo de cuentos — YEYE Lee Estudio',
  },
  {
    path: 'cuentos/nuevo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/books/book-editor/book-editor.page').then((m) => m.BookEditorPage),
    title: 'Nuevo cuento — YEYE Lee Estudio',
  },
  {
    path: 'cuentos/:id/editar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/books/book-editor/book-editor.page').then((m) => m.BookEditorPage),
    title: 'Editar cuento — YEYE Lee Estudio',
  },
  {
    path: 'admin/usuarios',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/users/admin-users.page').then((m) => m.AdminUsersPage),
    title: 'Usuarios — Administración YEYE Lee',
  },
  {
    path: 'admin/categorias',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/categories/admin-categories.page').then(
        (m) => m.AdminCategoriesPage,
      ),
    title: 'Categorías — Administración YEYE Lee',
  },
  {
    path: 'admin/podios',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/podiums/admin-podiums.page').then((m) => m.AdminPodiumsPage),
    title: 'Podios y Retos — Administración YEYE Lee',
  },
  {
    path: 'admin/hitos',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/hitos/admin-hitos.page').then((m) => m.AdminHitosPage),
    title: 'Hitos — Administración YEYE Lee',
  },
  {
    path: '**',
    redirectTo: 'cuentos',
  },
];
