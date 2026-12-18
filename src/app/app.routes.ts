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
    title: 'Iniciar sesión — Yeyito Estudio',
  },
  {
    path: 'cuentos',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/books/books-list/books-list.page').then((m) => m.BooksListPage),
    title: 'Catálogo de cuentos — Yeyito Estudio',
  },
  {
    path: 'cuentos/nuevo',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/books/book-editor/book-editor.page').then((m) => m.BookEditorPage),
    title: 'Nuevo cuento — Yeyito Estudio',
  },
  {
    path: 'cuentos/:id/editar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/books/book-editor/book-editor.page').then((m) => m.BookEditorPage),
    title: 'Editar cuento — Yeyito Estudio',
  },
  {
    path: 'admin/usuarios',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/users/admin-users.page').then((m) => m.AdminUsersPage),
    title: 'Usuarios — Administración Yeyito',
  },
  {
    path: 'admin/categorias',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/categories/admin-categories.page').then(
        (m) => m.AdminCategoriesPage,
      ),
    title: 'Categorías — Administración Yeyito',
  },
  {
    path: 'admin/podios',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/podiums/admin-podiums.page').then((m) => m.AdminPodiumsPage),
    title: 'Podios y Retos — Administración Yeyito',
  },
  {
    path: 'admin/hitos',
    canActivate: [authGuard, adminGuard],
    loadComponent: () =>
      import('./features/admin/hitos/admin-hitos.page').then((m) => m.AdminHitosPage),
    title: 'Hitos — Administración Yeyito',
  },
  {
    path: 'admin/anuncios',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/admin/anuncios/admin-anuncios.page').then((m) => m.AdminAnunciosPage),
    title: 'Anuncios — Administración Yeyito',
  },
  {
    path: '**',
    redirectTo: 'cuentos',
  },
];
