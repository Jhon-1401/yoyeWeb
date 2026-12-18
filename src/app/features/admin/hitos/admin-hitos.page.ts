import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BooksService } from '../../../core/services/books.service';
import {
  HitoAdminItem,
  HitoMetrica,
  PodiosAdminService,
  SaveHitoPayload,
  TemporadaTipo,
} from '../../../core/services/podios-admin.service';
import {
  HitoIconPickerComponent,
  HitoIconSvgComponent,
  getHitoIconLabel,
} from './hito-icon-picker.component';

@Component({
  selector: 'app-admin-hitos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, HitoIconPickerComponent, HitoIconSvgComponent],
  template: `
    <div class="hitos-admin-shell">
      <header class="admin-topbar">
        <div>
          <a routerLink="/cuentos" class="back-link">← Volver al catálogo</a>
          <h1>Hitos</h1>
          <p class="subtitle">Configura metas de lectura y escritura para desbloquear logros.</p>
        </div>
        <button type="button" class="btn-primary" (click)="openNewModal()">
          + Nuevo hito
        </button>
      </header>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Total hitos</span>
          <strong class="kpi-value">{{ hitos().length }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Activos</span>
          <strong class="kpi-value">{{ activeCount() }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Completados por usuarios</span>
          <strong class="kpi-value accent-gold">{{ totalCompletados() }}</strong>
        </div>
      </section>

      <div class="filters-bar">
        <button
          type="button"
          class="filter-pill"
          [class.active]="filterTipo() === 'TODOS'"
          (click)="filterTipo.set('TODOS')"
        >
          Todos
        </button>
        <button
          type="button"
          class="filter-pill"
          [class.active]="filterTipo() === 'LECTURA'"
          (click)="filterTipo.set('LECTURA')"
        >
          Lectura
        </button>
        <button
          type="button"
          class="filter-pill"
          [class.active]="filterTipo() === 'ESCRITURA'"
          (click)="filterTipo.set('ESCRITURA')"
        >
          Escritura
        </button>
      </div>

      <section class="hitos-grid">
        @for (item of filteredHitos(); track item.id) {
          <article class="hito-card" [class.inactive]="!isEnabled(item)">
            <div class="hito-head">
              <div class="head-badges">
                <span class="badge-type" [class.writing]="item.tipo === 'ESCRITURA'">
                  {{ item.tipo === 'ESCRITURA' ? 'Escritura' : 'Lectura' }}
                </span>
                <span class="status-pill" [attr.data-active]="isEnabled(item)">
                  {{ isEnabled(item) ? 'Activo' : 'Inactivo' }}
                </span>
                @if (item.categoria_nombre) {
                  <span class="badge-cat">{{ item.categoria_nombre }}</span>
                }
              </div>
              <span class="order-tag">#{{ item.orden }}</span>
            </div>

            <div class="hito-title-row">
              <span class="hito-card-icon" [title]="getIconLabel(item.icono)">
                <app-hito-icon-svg [icon]="item.icono" />
              </span>
              <h3>{{ item.titulo }}</h3>
            </div>
            @if (item.descripcion) {
              <p class="hito-desc">{{ item.descripcion }}</p>
            }

            <div class="hito-meta-row">
              <span class="meta-chip">
                Meta: <strong>{{ formatMeta(item) }}</strong>
              </span>
              <span class="meta-chip">
                Completados: <strong>{{ item.total_completados ?? 0 }}</strong>
              </span>
            </div>

            <div class="hito-actions">
              <button type="button" class="btn-secondary" (click)="openEditModal(item)">
                Editar
              </button>
              <button type="button" class="btn-toggle" (click)="toggleEstado(item)">
                {{ isEnabled(item) ? 'Desactivar' : 'Activar' }}
              </button>
            </div>
          </article>
        } @empty {
          <p class="empty-state">No hay hitos registrados para este filtro.</p>
        }
      </section>

      @if (showModal()) {
        <div class="modal-backdrop" (click)="closeModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <h2>{{ form.id ? 'Editar hito' : 'Nuevo hito' }}</h2>

            <div class="label-with-help">
              <span>Tipo de hito</span>
              <button type="button" class="help-tip" aria-label="Ayuda sobre tipo de hito">
                ?
                <span class="help-bubble">Lectura: mide cuentos leídos o días seguidos. Escritura: mide cuentos escritos y aprobados.</span>
              </button>
            </div>
            <div class="segmented-control">
              <button
                type="button"
                class="seg-btn"
                [class.active]="form.tipo === 'LECTURA'"
                (click)="setTipo('LECTURA')"
              >
                Lectura
              </button>
              <button
                type="button"
                class="seg-btn"
                [class.active]="form.tipo === 'ESCRITURA'"
                (click)="setTipo('ESCRITURA')"
              >
                Escritura
              </button>
            </div>

            <form (ngSubmit)="submitHito()" class="hito-form">
              <label class="form-row">
                <span class="label-with-help">
                  <span>Título *</span>
                  <button type="button" class="help-tip" aria-label="Ayuda sobre título">
                    ?
                    <span class="help-bubble">Nombre corto del logro que verá el usuario en su perfil y podios.</span>
                  </button>
                </span>
                <input type="text" [(ngModel)]="form.titulo" name="titulo" required />
              </label>

              <label class="form-row">
                <span class="label-with-help">
                  <span>Descripción</span>
                  <button type="button" class="help-tip" aria-label="Ayuda sobre descripción">
                    ?
                    <span class="help-bubble">Explica en una frase qué debe hacer el usuario para completar este hito.</span>
                  </button>
                </span>
                <textarea [(ngModel)]="form.descripcion" name="descripcion" rows="2"></textarea>
              </label>

              <div class="form-grid-2">
                @if (form.tipo === 'LECTURA') {
                  <label class="form-row">
                    <span class="label-with-help">
                      <span>Métrica</span>
                      <button type="button" class="help-tip" aria-label="Ayuda sobre métrica">
                        ?
                        <span class="help-bubble">Cuentos leídos cuenta historias terminadas; Días de lectura cuenta días activos.</span>
                      </button>
                    </span>
                    <select [(ngModel)]="form.metrica" name="metrica">
                      <option value="CUENTOS">Cuentos leídos</option>
                      <option value="DIAS">Días de lectura</option>
                    </select>
                  </label>
                } @else {
                  <label class="form-row">
                    <span class="label-with-help">
                      <span>Métrica</span>
                      <button type="button" class="help-tip" aria-label="Ayuda sobre métrica">
                        ?
                        <span class="help-bubble">En escritura siempre se cuentan cuentos publicados.</span>
                      </button>
                    </span>
                    <input type="text" value="Cuentos escritos" disabled />
                  </label>
                }

                <label class="form-row">
                  <span class="label-with-help">
                    <span>Meta *</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre meta">
                      ?
                      <span class="help-bubble">Número objetivo (ej. 5 cuentos o 7 días) para completar el hito.</span>
                    </button>
                  </span>
                  <input type="number" min="1" [(ngModel)]="form.meta_cantidad" name="meta_cantidad" required />
                </label>
              </div>

              <div class="form-grid-2">
                <label class="form-row">
                  <span class="label-with-help">
                    <span>Categoría</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre categoría">
                      ?
                      <span class="help-bubble">Limita el hito a un género específico o déjalo en Todas las categorías.</span>
                    </button>
                  </span>
                  <select [(ngModel)]="form.categoria_id" name="categoria_id">
                    <option [ngValue]="null">Todas las categorías</option>
                    @for (cat of categories(); track cat.id) {
                      <option [ngValue]="cat.id">{{ cat.nombre }}</option>
                    }
                  </select>
                </label>

                <div class="form-row">
                  <span class="label-with-help">
                    <span>Ícono</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre ícono">
                      ?
                      <span class="help-bubble">Ícono visual que acompaña la tarjeta del hito en la app móvil.</span>
                    </button>
                  </span>
                  <app-hito-icon-picker
                    [value]="form.icono || 'book-outline'"
                    (valueChange)="form.icono = $event"
                  />
                </div>
              </div>

              <div class="form-grid-2">
                <label class="form-row">
                  <span class="label-with-help">
                    <span>Orden</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre orden">
                      ?
                      <span class="help-bubble">Posición en la lista (números más pequeños aparecen primero).</span>
                    </button>
                  </span>
                  <input type="number" min="0" [(ngModel)]="form.orden" name="orden" />
                </label>

                <label class="toggle-row">
                  <input type="checkbox" [(ngModel)]="enabledToggle" name="indicadorHabilitado" />
                  <span>Hito habilitado</span>
                  <button type="button" class="help-tip" aria-label="Ayuda sobre estado habilitado" (click)="$event.preventDefault(); $event.stopPropagation()">
                    ?
                    <span class="help-bubble">Si está desactivado, el hito no se muestra ni suma progreso a los usuarios.</span>
                  </button>
                </label>
              </div>

              <div class="modal-actions">
                <button type="button" class="btn-secondary" (click)="closeModal()">Cancelar</button>
                <button type="submit" class="btn-primary" [disabled]="saving() || !form.titulo.trim()">
                  {{ saving() ? 'Guardando...' : 'Guardar hito' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background: linear-gradient(180deg, #0e1021 0%, #14172e 100%);
      color: #fff4e0;
      font-family: 'Nunito', 'Segoe UI', sans-serif;
    }
    .hitos-admin-shell { max-width: 1200px; margin: 0 auto; padding: 30px 24px; }
    .admin-topbar { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .back-link { color: #ffc24b; text-decoration: none; font-size: 13px; font-weight: 700; display: inline-block; margin-bottom: 6px; }
    .admin-topbar h1 { margin: 0; font-size: 28px; font-weight: 800; color: #fff4e0; }
    .subtitle { margin: 4px 0 0; color: #c8cbe6; font-size: 14px; }

    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-bottom: 22px; }
    .kpi-card {
      background: #1e2244;
      border: 1px solid rgba(255, 244, 224, 0.12);
      border-radius: 18px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      box-shadow: 0 10px 26px rgba(6, 8, 22, 0.35);
    }
    .kpi-label { font-size: 12px; color: #c8cbe6; font-weight: 700; }
    .kpi-value { font-size: 28px; font-weight: 800; color: #fff4e0; }
    .kpi-value.accent-gold { color: #ffc24b; }

    .filters-bar { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 18px; }
    .filter-pill {
      border: 1px solid rgba(255, 244, 224, 0.14);
      background: #1e2244;
      color: #c8cbe6;
      border-radius: 999px;
      padding: 7px 15px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
    }
    .filter-pill.active { background: #4169e1; border-color: #4169e1; color: #fff; }

    .hitos-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 16px; }
    .hito-card {
      background: #1e2244;
      border: 1px solid rgba(255, 244, 224, 0.12);
      border-radius: 20px;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      box-shadow: 0 12px 28px rgba(6, 8, 22, 0.35);
    }
    .hito-card.inactive { opacity: 0.72; }
    .hito-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
    .head-badges { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .badge-type { font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: rgba(65, 105, 225, 0.25); color: #93b4ff; }
    .badge-type.writing { background: rgba(255, 194, 75, 0.2); color: #ffc24b; }
    .status-pill { font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: rgba(148, 163, 184, 0.2); color: #c8cbe6; }
    .status-pill[data-active="true"] { background: rgba(34, 197, 94, 0.2); color: #4ade80; }
    .badge-cat { font-size: 11px; font-weight: 700; padding: 3px 8px; border-radius: 999px; background: rgba(255, 244, 224, 0.1); color: #fff4e0; }
    .order-tag { font-size: 12px; color: #c8cbe6; font-weight: 700; }
    .hito-title-row { display: flex; align-items: center; gap: 10px; }
    .hito-card-icon {
      width: 34px; height: 34px; border-radius: 10px;
      background: rgba(65, 105, 225, 0.2); border: 1px solid rgba(143, 166, 255, 0.28);
      color: #ffc24b; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0;
    }
    .hito-card h3 { margin: 0; font-size: 18px; font-weight: 800; color: #fff4e0; }
    .hito-desc { margin: 0; font-size: 13px; color: #c8cbe6; }

    .hito-meta-row { display: flex; gap: 10px; flex-wrap: wrap; }
    .meta-chip { font-size: 12px; color: #c8cbe6; background: rgba(14, 16, 33, 0.5); padding: 5px 10px; border-radius: 10px; }
    .meta-chip strong { color: #ffc24b; }

    .hito-actions { display: flex; gap: 10px; margin-top: auto; padding-top: 4px; }
    .btn-primary, .btn-secondary, .btn-toggle {
      border: none; border-radius: 12px; padding: 9px 15px; font-weight: 800; font-size: 13px; cursor: pointer;
    }
    .btn-primary { background: linear-gradient(135deg, #4b74f0, #4169e1); color: #fff; }
    .btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-secondary { background: rgba(255, 244, 224, 0.1); color: #fff4e0; border: 1px solid rgba(255, 244, 224, 0.14); }
    .btn-toggle { background: rgba(255, 194, 75, 0.16); color: #ffc24b; border: 1px solid rgba(255, 194, 75, 0.28); }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(6, 8, 22, 0.78); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 100; }
    .modal-card { width: 100%; max-width: 520px; background: #1e2244; border: 1px solid rgba(255, 244, 224, 0.16); border-radius: 22px; padding: 24px; display: flex; flex-direction: column; gap: 14px; color: #fff4e0; }
    .modal-card h2 { margin: 0; font-size: 20px; font-weight: 800; }
    .segmented-control { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; background: #14172e; padding: 4px; border-radius: 12px; }
    .seg-btn { border: none; border-radius: 9px; padding: 9px; background: transparent; color: #c8cbe6; font-weight: 700; cursor: pointer; }
    .seg-btn.active { background: #4169e1; color: #fff; }
    .hito-form { display: flex; flex-direction: column; gap: 12px; }
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .form-row { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: #c8cbe6; }
    .form-row input, .form-row select, .form-row textarea { background: #14172e; border: 1px solid rgba(255, 244, 224, 0.16); border-radius: 10px; padding: 9px 11px; color: #fff4e0; }
    .toggle-row { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #fff4e0; align-self: end; padding-bottom: 8px; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px; }
    .empty-state { color: #c8cbe6; font-size: 13px; grid-column: 1 / -1; text-align: center; padding: 24px; }
    .label-with-help { display: inline-flex; align-items: center; gap: 6px; font-size: 13px; color: #c8cbe6; font-weight: 700; }
    .help-tip {
      position: relative;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 17px;
      height: 17px;
      border-radius: 50%;
      border: 1px solid rgba(255, 194, 75, 0.45);
      background: rgba(255, 194, 75, 0.14);
      color: #ffc24b;
      font-size: 11px;
      font-weight: 800;
      cursor: help;
      padding: 0;
    }
    .help-bubble {
      position: absolute;
      bottom: calc(100% + 8px);
      left: 50%;
      transform: translateX(-50%);
      width: 220px;
      padding: 8px 10px;
      border-radius: 10px;
      background: #0b0d1b;
      border: 1px solid rgba(255, 244, 224, 0.22);
      color: #fff4e0;
      font-size: 11px;
      font-weight: 600;
      line-height: 1.35;
      text-align: left;
      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.45);
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.15s ease;
      z-index: 120;
    }
    .help-tip:hover .help-bubble,
    .help-tip:focus .help-bubble,
    .help-tip:focus-within .help-bubble {
      opacity: 1;
    }
  `],
})
export class AdminHitosPage implements OnInit {
  private readonly podiosAdmin = inject(PodiosAdminService);
  private readonly booksService = inject(BooksService);

  public readonly hitos = signal<HitoAdminItem[]>([]);
  public readonly categories = signal<{ id: number; nombre: string }[]>([]);
  public readonly filterTipo = signal<'TODOS' | TemporadaTipo>('TODOS');
  public readonly showModal = signal(false);
  public readonly saving = signal(false);

  public enabledToggle = true;
  public form: SaveHitoPayload = this.defaultForm();

  public readonly activeCount = computed(
    () => this.hitos().filter((h) => this.isEnabled(h)).length,
  );

  public readonly totalCompletados = computed(() =>
    this.hitos().reduce((acc, h) => acc + (h.total_completados ?? 0), 0),
  );

  public readonly filteredHitos = computed(() => {
    const f = this.filterTipo();
    return f === 'TODOS' ? this.hitos() : this.hitos().filter((h) => h.tipo === f);
  });

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadHitos(), this.loadCategories()]);
  }

  private defaultForm(): SaveHitoPayload {
    return {
      titulo: '',
      descripcion: '',
      tipo: 'LECTURA',
      metrica: 'CUENTOS',
      meta_cantidad: 1,
      categoria_id: null,
      icono: 'book-outline',
      orden: 0,
      indicadorHabilitado: 1,
    };
  }

  isEnabled(item: HitoAdminItem): boolean {
    return item.indicadorHabilitado === 1 || item.indicadorHabilitado === true;
  }

  formatMeta(item: HitoAdminItem): string {
    const unit = item.metrica === 'DIAS' ? 'días' : 'cuentos';
    return `${item.meta_cantidad} ${unit}`;
  }

  getIconLabel(icon: string | null | undefined): string {
    return getHitoIconLabel(icon);
  }

  async loadHitos(): Promise<void> {
    try {
      const list = await this.podiosAdmin.getAdminHitos();
      this.hitos.set(list);
    } catch (err) {
      console.warn('Error cargando hitos:', err);
    }
  }

  async loadCategories(): Promise<void> {
    try {
      const cats = await this.booksService.getCategories();
      this.categories.set(cats);
    } catch {
      this.categories.set([]);
    }
  }

  setTipo(tipo: TemporadaTipo): void {
    this.form.tipo = tipo;
    if (tipo === 'ESCRITURA') {
      this.form.metrica = 'CUENTOS';
    }
  }

  openNewModal(): void {
    this.form = this.defaultForm();
    this.enabledToggle = true;
    this.showModal.set(true);
  }

  openEditModal(item: HitoAdminItem): void {
    this.form = {
      id: item.id,
      codigo: item.codigo ?? undefined,
      titulo: item.titulo,
      descripcion: item.descripcion ?? '',
      tipo: item.tipo,
      metrica: item.tipo === 'ESCRITURA' ? 'CUENTOS' : (item.metrica ?? 'CUENTOS'),
      meta_cantidad: item.meta_cantidad,
      categoria_id: item.categoria_id ?? null,
      icono: item.icono || 'book-outline',
      orden: item.orden ?? 0,
      indicadorHabilitado: this.isEnabled(item) ? 1 : 0,
    };
    this.enabledToggle = this.isEnabled(item);
    this.showModal.set(true);
  }

  closeModal(): void {
    this.showModal.set(false);
  }

  async submitHito(): Promise<void> {
    if (!this.form.titulo.trim()) return;
    this.saving.set(true);
    try {
      const payload: SaveHitoPayload = {
        ...this.form,
        titulo: this.form.titulo.trim(),
        metrica: this.form.tipo === 'ESCRITURA' ? 'CUENTOS' : (this.form.metrica ?? 'CUENTOS'),
        indicadorHabilitado: this.enabledToggle ? 1 : 0,
      };
      await this.podiosAdmin.saveHito(payload);
      this.showModal.set(false);
      await this.loadHitos();
    } finally {
      this.saving.set(false);
    }
  }

  async toggleEstado(item: HitoAdminItem): Promise<void> {
    const nextState: 0 | 1 = this.isEnabled(item) ? 0 : 1;
    await this.podiosAdmin.toggleHitoEstado(item.id, nextState);
    await this.loadHitos();
  }
}
