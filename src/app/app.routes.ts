import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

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
    path: '**',
    redirectTo: 'cuentos',
  },
];
