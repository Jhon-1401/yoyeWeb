import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, ElementRef, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AnuncioAdminItem,
  AnuncioAdminKpis,
  AnuncioTipo,
  AnunciosAdminService,
  SaveAnuncioPayload,
  YEYITO_EMBLEM_ASSET,
  resolveAnuncioImageUrl,
} from '../../../core/services/anuncios-admin.service';
import { AnuncioPreviewComponent } from './anuncio-preview.component';

interface AnuncioTipoOption {
  value: AnuncioTipo;
  label: string;
}

const ANUNCIO_TIPO_OPTIONS: AnuncioTipoOption[] = [
  { value: 'RETO', label: '★ Reto del mes' },
  { value: 'NOVEDAD', label: 'Novedad' },
  { value: 'EVENTO', label: 'Evento' },
  { value: 'MANTENIMIENTO', label: 'Mantenimiento' },
];

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp']);

@Component({
  selector: 'app-admin-anuncios',
  standalone: true,
  imports: [CommonModule, FormsModule, AnuncioPreviewComponent],
  template: `
    <div class="anuncios-admin-shell">
      <header class="admin-topbar">
        <div>
          <h1>Anuncios de la app</h1>
          <p class="subtitle">
            Configura las modales que aparecen una sola vez en el Dashboard de Yeyito cuando están habilitadas.
          </p>
        </div>
        <button type="button" class="btn-primary" (click)="startNewAnuncio()">
          + Nuevo anuncio
        </button>
      </header>

      <section class="kpi-grid" aria-label="Indicadores de anuncios">
        <div class="kpi-card">
          <span class="kpi-label">Habilitados ahora</span>
          <strong class="kpi-value accent-green">{{ kpis().habilitados }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Deshabilitados / Borrador</span>
          <strong class="kpi-value accent-blue">{{ kpis().deshabilitados }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Lectores que los vieron</span>
          <strong class="kpi-value accent-gold">{{ kpis().lectores_unicos | number }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Regla de aparición</span>
          <strong class="kpi-rule">1 vez por usuario</strong>
        </div>
      </section>

      @if (feedback(); as msg) {
        <div class="feedback-banner" [class.error]="msg.type === 'error'" role="status">
          <span>{{ msg.text }}</span>
          <button type="button" class="feedback-close" (click)="feedback.set(null)">×</button>
        </div>
      }

      <section class="table-card">
        <div class="card-header-row">
          <h2>Lista de anuncios</h2>
          <span class="header-hint">
            El switch activa o detiene al instante la aparición en la app móvil
          </span>
        </div>

        @if (loading()) {
          <div class="state-box">Cargando anuncios...</div>
        } @else {
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>TÍTULO Y TIPO</th>
                  <th>ESTADO</th>
                  <th>FORMATO</th>
                  <th>VISTAS</th>
                  <th>ACTUALIZADO</th>
                  <th class="th-actions">ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                @for (item of anuncios(); track item.id) {
                  <tr [class.row-editing]="editingId() === item.id">
                    <td>
                      <div class="title-cell">
                        <strong class="row-title">{{ item.titulo }}</strong>
                        <span class="type-pill" [attr.data-type]="item.etiqueta_tipo">
                          {{ getTipoLabel(item.etiqueta_tipo) }}
                        </span>
                      </div>
                    </td>
                    <td>
                      <div class="state-switch-cell">
                        <button
                          type="button"
                          role="switch"
                          class="switch-btn"
                          [class.on]="isEnabled(item)"
                          [attr.aria-checked]="isEnabled(item)"
                          [disabled]="togglingId() === item.id"
                          (click)="onToggleEstado(item)"
                        >
                          <span class="switch-knob"></span>
                        </button>
                        <span class="state-text" [class.on]="isEnabled(item)">
                          {{ isEnabled(item) ? 'Habilitado' : 'Deshabilitado' }}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span class="format-text">
                        {{ item.imagen_url ? 'Con imagen' : 'Solo texto e ícono' }}
                      </span>
                    </td>
                    <td>
                      <span class="views-num">{{ item.total_vistos ?? 0 | number }}</span>
                    </td>
                    <td>
                      <span class="date-text">{{ formatDate(item.fecha_actualizacion || item.fecha_creacion) }}</span>
                    </td>
                    <td>
                      <div class="row-actions">
                        <button
                          type="button"
                          class="btn-row"
                          [class.active]="editingId() === item.id"
                          (click)="editAnuncio(item)"
                        >
                          {{ editingId() === item.id ? 'Editando' : 'Editar' }}
                        </button>
                        <button
                          type="button"
                          class="btn-row danger"
                          (click)="confirmDeleteTarget.set(item)"
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="6" class="empty-table-cell">
                      No hay anuncios creados todavía. Crea el primero con el botón "+ Nuevo anuncio".
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </section>

      <section class="workspace-grid">
        <div class="editor-card" #editorCard>
          <div class="card-header-row">
            <h2>{{ editingId() ? 'Editar anuncio' : 'Crear anuncio' }}</h2>
            <span class="header-hint">Cambios reflejados al instante en la vista previa móvil</span>
          </div>

          <form class="editor-form" (ngSubmit)="saveAnuncio()">
            <div class="field-group">
              <div class="field-label-row">
                <label for="anuncio-titulo">Título</label>
                <span class="char-counter" [class.limit]="formTitulo().length >= 60">
                  {{ formTitulo().length }} / 60
                </span>
              </div>
              <input
                id="anuncio-titulo"
                type="text"
                name="titulo"
                maxlength="60"
                required
                placeholder="Ej. ¡Llegó el reto de diciembre en Yeyito!"
                [ngModel]="formTitulo()"
                (ngModelChange)="formTitulo.set($event)"
              />
            </div>

            <div class="field-group">
              <div class="field-label-row">
                <label for="anuncio-mensaje">Mensaje</label>
                <span class="char-counter" [class.limit]="formMensaje().length >= 220">
                  {{ formMensaje().length }} / 220
                </span>
              </div>
              <textarea
                id="anuncio-mensaje"
                name="mensaje"
                rows="3"
                maxlength="220"
                required
                placeholder="Escribe un mensaje breve, cálido y fácil de leer para los niños y familias."
                [ngModel]="formMensaje()"
                (ngModelChange)="formMensaje.set($event)"
              ></textarea>
            </div>

            <div class="fields-row-3">
              <div class="field-group">
                <label for="anuncio-tipo">Etiqueta / Tipo</label>
                <select
                  id="anuncio-tipo"
                  name="etiqueta_tipo"
                  [ngModel]="formEtiquetaTipo()"
                  (ngModelChange)="formEtiquetaTipo.set($event)"
                >
                  @for (opt of tipoOptions; track opt.value) {
                    <option [value]="opt.value">{{ opt.label }}</option>
                  }
                </select>
              </div>

              <div class="field-group">
                <div class="field-label-row">
                  <label for="anuncio-boton">Texto del botón</label>
                  <span class="field-note">(opcional · final: ¡Entendido!)</span>
                </div>
                <input
                  id="anuncio-boton"
                  type="text"
                  name="texto_boton"
                  maxlength="40"
                  placeholder="Siguiente o ¡Entendido!"
                  [ngModel]="formTextoBoton()"
                  (ngModelChange)="formTextoBoton.set($event)"
                />
              </div>

              <div class="field-group field-order">
                <label for="anuncio-orden">Orden</label>
                <input
                  id="anuncio-orden"
                  type="number"
                  name="orden"
                  min="0"
                  max="999"
                  [ngModel]="formOrden()"
                  (ngModelChange)="onOrdenChange($event)"
                />
              </div>
            </div>

            <div class="field-group">
              <div class="field-label-row">
                <label>Imagen opcional</label>
                <span class="field-note">PNG, JPG o WebP · máx 2 MB</span>
              </div>

              <input
                #fileInput
                type="file"
                accept="image/png,image/jpeg,image/webp"
                class="hidden-file-input"
                (change)="onFileSelected($event)"
              />

              <div class="image-drop-box">
                @if (previewImageSrc(); as imgSrc) {
                  <div class="image-preview-thumb">
                    <img [src]="imgSrc" alt="Imagen del anuncio" />
                  </div>
                  <div class="image-meta">
                    <strong>{{ getImageDisplayName() }}</strong>
                    <span>{{ getImageSubtitle() }}</span>
                  </div>
                } @else {
                  <div class="image-empty-icon" aria-hidden="true">📣</div>
                  <div class="image-meta">
                    <strong>Modo solo texto e ícono</strong>
                    <span>Tarjeta compacta sin banner superior</span>
                  </div>
                }

                <div class="image-actions">
                  <button
                    type="button"
                    class="btn-inline"
                    [disabled]="uploadingImage()"
                    (click)="fileInput.click()"
                  >
                    {{ uploadingImage() ? 'Subiendo...' : (previewImageSrc() ? 'Cambiar' : 'Subir imagen') }}
                  </button>
                  <button
                    type="button"
                    class="btn-inline emblem-btn"
                    [disabled]="uploadingImage()"
                    (click)="useYeyitoEmblem()"
                  >
                    Usar emblema Yeyito
                  </button>
                  @if (previewImageSrc()) {
                    <button
                      type="button"
                      class="btn-inline danger"
                      [disabled]="uploadingImage()"
                      (click)="removeImage()"
                    >
                      Quitar imagen
                    </button>
                  }
                </div>
              </div>
            </div>

            <div class="enable-box">
              <div class="enable-copy">
                <strong>Habilitado en Yeyito</strong>
                <span>Si está activo, se mostrará una sola vez a cada usuario que no lo haya visto.</span>
              </div>
              <div class="enable-switch-wrap">
                <button
                  type="button"
                  role="switch"
                  class="switch-btn"
                  [class.on]="formHabilitado()"
                  [attr.aria-checked]="formHabilitado()"
                  (click)="formHabilitado.set(!formHabilitado())"
                >
                  <span class="switch-knob"></span>
                </button>
                <span class="enable-flag">{{ formHabilitado() ? 'Sí' : 'No' }}</span>
              </div>
            </div>

            <div class="form-footer">
              <button type="button" class="btn-secondary" (click)="resetForm()">
                Cancelar
              </button>
              <button
                type="submit"
                class="btn-primary"
                [disabled]="saving() || uploadingImage() || !canSubmit()"
              >
                {{ saving() ? 'Guardando...' : 'Guardar anuncio' }}
              </button>
            </div>
          </form>
        </div>

        <app-anuncio-preview
          [titulo]="formTitulo()"
          [mensaje]="formMensaje()"
          [tipo]="formEtiquetaTipo()"
          [buttonText]="previewButtonText()"
          [imageSrc]="previewImageSrc()"
          [(mode)]="previewMode"
        />
      </section>

      @if (confirmDeleteTarget(); as target) {
        <div class="modal-backdrop" (click)="confirmDeleteTarget.set(null)">
          <div class="confirm-modal" (click)="$event.stopPropagation()">
            <h3>Eliminar anuncio</h3>
            <p>
              ¿Seguro que deseas eliminar <strong>{{ target.titulo }}</strong>? Esta acción no se puede deshacer.
            </p>
            <div class="confirm-actions">
              <button type="button" class="btn-secondary" (click)="confirmDeleteTarget.set(null)">
                Cancelar
              </button>
              <button
                type="button"
                class="btn-danger-solid"
                [disabled]="deleting()"
                (click)="executeDelete()"
              >
                {{ deleting() ? 'Eliminando...' : 'Sí, eliminar' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-height: 100vh;
      background: linear-gradient(180deg, #0b0e1e 0%, #12162d 100%);
      color: #fff4e0;
      font-family: 'Nunito', 'Inter', 'Segoe UI', sans-serif;
    }

    .anuncios-admin-shell {
      max-width: 1260px;
      margin: 0 auto;
      padding: 28px 24px 44px;
    }

    .admin-topbar {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      gap: 16px;
      margin-bottom: 22px;
      flex-wrap: wrap;
    }

    .admin-topbar h1 {
      margin: 0;
      font-size: 28px;
      font-weight: 800;
      color: #fff4e0;
    }

    .subtitle {
      margin: 5px 0 0;
      color: #b9bfdc;
      font-size: 14px;
    }

    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 14px;
      margin-bottom: 22px;
    }

    .kpi-card {
      background: #1a1f3d;
      border: 1px solid rgba(255, 244, 224, 0.1);
      border-radius: 16px;
      padding: 16px 18px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      box-shadow: 0 10px 24px rgba(5, 7, 18, 0.3);
    }

    .kpi-label {
      font-size: 12px;
      font-weight: 700;
      color: #b8bedc;
    }

    .kpi-value {
      font-size: 28px;
      font-weight: 900;
      line-height: 1.1;
      color: #fff4e0;
    }

    .kpi-value.accent-green { color: #34d399; }
    .kpi-value.accent-blue { color: #7fa2ff; }
    .kpi-value.accent-gold { color: #ffc24b; }

    .kpi-rule {
      font-size: 17px;
      font-weight: 800;
      color: #fff4e0;
      margin-top: 4px;
    }

    .feedback-banner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      border-radius: 12px;
      margin-bottom: 18px;
      background: rgba(34, 197, 94, 0.16);
      border: 1px solid rgba(74, 222, 128, 0.4);
      color: #bbf7d0;
      font-size: 13px;
      font-weight: 700;
    }

    .feedback-banner.error {
      background: rgba(239, 68, 68, 0.16);
      border-color: rgba(248, 113, 113, 0.45);
      color: #fecaca;
    }

    .feedback-close {
      background: transparent;
      border: none;
      color: inherit;
      font-size: 18px;
      cursor: pointer;
      line-height: 1;
    }

    .table-card,
    .editor-card {
      background: #171b36;
      border: 1px solid rgba(255, 244, 224, 0.1);
      border-radius: 20px;
      padding: 20px;
      box-shadow: 0 14px 32px rgba(5, 7, 18, 0.35);
    }

    .table-card {
      margin-bottom: 22px;
    }

    .card-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      margin-bottom: 14px;
      flex-wrap: wrap;
    }

    .card-header-row h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      color: #fff4e0;
    }

    .header-hint {
      font-size: 12px;
      color: #9da6cc;
    }

    .state-box {
      padding: 26px;
      text-align: center;
      color: #b8bedc;
      font-size: 14px;
    }

    .table-wrap {
      overflow-x: auto;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 720px;
    }

    th {
      text-align: left;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.05em;
      color: #8f98c2;
      padding: 10px 12px;
      border-bottom: 1px solid rgba(255, 244, 224, 0.1);
    }

    .th-actions {
      text-align: right;
    }

    td {
      padding: 14px 12px;
      border-bottom: 1px solid rgba(255, 244, 224, 0.06);
      vertical-align: middle;
      font-size: 13px;
    }

    tr.row-editing {
      background: rgba(65, 105, 225, 0.12);
    }

    .title-cell {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 6px;
    }

    .row-title {
      color: #fff4e0;
      font-size: 14px;
      font-weight: 800;
    }

    .type-pill {
      display: inline-flex;
      align-items: center;
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 11px;
      font-weight: 800;
      background: rgba(65, 105, 225, 0.24);
      color: #a9c0ff;
    }

    .type-pill[data-type='RETO'] {
      background: rgba(255, 194, 75, 0.2);
      color: #ffc24b;
    }

    .type-pill[data-type='NOVEDAD'] {
      background: rgba(52, 211, 153, 0.18);
      color: #6ee7b7;
    }

    .type-pill[data-type='EVENTO'] {
      background: rgba(167, 139, 250, 0.2);
      color: #c4b5fd;
    }

    .type-pill[data-type='MANTENIMIENTO'] {
      background: rgba(148, 163, 184, 0.2);
      color: #cbd5e1;
    }

    .state-switch-cell {
      display: inline-flex;
      align-items: center;
      gap: 9px;
    }

    .switch-btn {
      width: 44px;
      height: 24px;
      border-radius: 999px;
      border: 1px solid rgba(255, 244, 224, 0.2);
      background: rgba(255, 255, 255, 0.12);
      padding: 2px;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      transition: background 0.18s ease, border-color 0.18s ease;
    }

    .switch-btn.on {
      background: #10b981;
      border-color: #34d399;
    }

    .switch-knob {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      background: #ffffff;
      transform: translateX(0);
      transition: transform 0.18s ease;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3);
    }

    .switch-btn.on .switch-knob {
      transform: translateX(20px);
    }

    .state-text {
      font-size: 12px;
      font-weight: 700;
      color: #9da6cc;
    }

    .state-text.on {
      color: #34d399;
    }

    .format-text,
    .date-text {
      color: #c8cbe6;
    }

    .views-num {
      font-weight: 800;
      color: #fff4e0;
    }

    .row-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .btn-row {
      border: 1px solid rgba(255, 244, 224, 0.16);
      background: rgba(255, 255, 255, 0.05);
      color: #fff4e0;
      border-radius: 9px;
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-row.active {
      background: rgba(65, 105, 225, 0.3);
      border-color: #6b8cff;
    }

    .btn-row.danger {
      border-color: rgba(248, 113, 113, 0.35);
      background: rgba(239, 68, 68, 0.12);
      color: #fca5a5;
    }

    .empty-table-cell {
      text-align: center;
      padding: 28px;
      color: #9da6cc;
    }

    .workspace-grid {
      display: grid;
      grid-template-columns: minmax(0, 1.35fr) minmax(320px, 380px);
      gap: 20px;
      align-items: start;
    }

    .editor-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .field-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .field-label-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
    }

    .field-group label {
      font-size: 12px;
      font-weight: 800;
      color: #d6daf2;
    }

    .char-counter,
    .field-note {
      font-size: 11px;
      color: #9da6cc;
      font-weight: 700;
    }

    .char-counter.limit {
      color: #ffc24b;
    }

    .editor-form input[type='text'],
    .editor-form input[type='number'],
    .editor-form textarea,
    .editor-form select {
      width: 100%;
      background: #0f1328;
      border: 1px solid rgba(143, 166, 255, 0.24);
      border-radius: 12px;
      padding: 11px 13px;
      color: #fff4e0;
      font-size: 14px;
      outline: none;
      box-sizing: border-box;
    }

    .editor-form input:focus,
    .editor-form textarea:focus,
    .editor-form select:focus {
      border-color: #5a7ff0;
      box-shadow: 0 0 0 3px rgba(65, 105, 225, 0.22);
    }

    .fields-row-3 {
      display: grid;
      grid-template-columns: 1fr 1fr 92px;
      gap: 12px;
    }

    .hidden-file-input {
      display: none;
    }

    .image-drop-box {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 12px 14px;
      border-radius: 14px;
      border: 1px dashed rgba(143, 166, 255, 0.3);
      background: rgba(15, 19, 40, 0.72);
      flex-wrap: wrap;
    }

    .image-preview-thumb,
    .image-empty-icon {
      width: 54px;
      height: 54px;
      border-radius: 12px;
      overflow: hidden;
      flex-shrink: 0;
      background: #232a52;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 24px;
    }

    .image-preview-thumb img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .image-meta {
      flex: 1;
      min-width: 150px;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .image-meta strong {
      font-size: 13px;
      color: #fff4e0;
      word-break: break-word;
    }

    .image-meta span {
      font-size: 11px;
      color: #9da6cc;
    }

    .image-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }

    .btn-inline {
      border: 1px solid rgba(255, 244, 224, 0.18);
      background: rgba(255, 255, 255, 0.06);
      color: #fff4e0;
      border-radius: 9px;
      padding: 7px 11px;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }

    .btn-inline.emblem-btn {
      border-color: rgba(255, 194, 75, 0.35);
      color: #ffd67f;
      background: rgba(255, 194, 75, 0.1);
    }

    .btn-inline.danger {
      border-color: rgba(248, 113, 113, 0.35);
      color: #fca5a5;
      background: rgba(239, 68, 68, 0.12);
    }

    .enable-box {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      padding: 13px 15px;
      border-radius: 14px;
      background: rgba(16, 185, 129, 0.08);
      border: 1px solid rgba(52, 211, 153, 0.25);
    }

    .enable-copy {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }

    .enable-copy strong {
      font-size: 13px;
      color: #fff4e0;
    }

    .enable-copy span {
      font-size: 11px;
      color: #b8bedc;
    }

    .enable-switch-wrap {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .enable-flag {
      font-size: 12px;
      font-weight: 800;
      color: #fff4e0;
      min-width: 18px;
    }

    .form-footer {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 4px;
    }

    .btn-primary,
    .btn-secondary,
    .btn-danger-solid {
      border: none;
      border-radius: 11px;
      padding: 10px 18px;
      font-size: 13px;
      font-weight: 800;
      cursor: pointer;
    }

    .btn-primary {
      background: linear-gradient(135deg, #4169e1, #5a7ff0);
      color: #ffffff;
      box-shadow: 0 8px 20px rgba(65, 105, 225, 0.35);
    }

    .btn-primary:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .btn-secondary {
      background: rgba(255, 255, 255, 0.08);
      border: 1px solid rgba(255, 244, 224, 0.16);
      color: #d6daf2;
    }

    .btn-danger-solid {
      background: #dc2626;
      color: #ffffff;
    }

    /* Confirm modal */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(6, 8, 22, 0.72);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
      z-index: 200;
    }

    .confirm-modal {
      width: 100%;
      max-width: 420px;
      background: #1a1f3d;
      border: 1px solid rgba(255, 244, 224, 0.16);
      border-radius: 20px;
      padding: 22px;
    }

    .confirm-modal h3 {
      margin: 0 0 8px;
      font-size: 18px;
      color: #fff4e0;
    }

    .confirm-modal p {
      margin: 0 0 18px;
      font-size: 13px;
      line-height: 1.5;
      color: #c8cbe6;
    }

    .confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
    }

    @media (max-width: 1040px) {
      .workspace-grid {
        grid-template-columns: 1fr;
      }
      .fields-row-3 {
        grid-template-columns: 1fr;
      }
    }
  `],
})
export class AdminAnunciosPage implements OnInit {
  private readonly anunciosService = inject(AnunciosAdminService);

  @ViewChild('editorCard') private editorCardRef?: ElementRef<HTMLElement>;

  public readonly tipoOptions = ANUNCIO_TIPO_OPTIONS;

  public readonly anuncios = signal<AnuncioAdminItem[]>([]);
  public readonly kpis = signal<AnuncioAdminKpis>({
    habilitados: 0,
    deshabilitados: 0,
    lectores_unicos: 0,
    total_vistas: 0,
  });

  public readonly loading = signal<boolean>(false);
  public readonly saving = signal<boolean>(false);
  public readonly deleting = signal<boolean>(false);
  public readonly uploadingImage = signal<boolean>(false);
  public readonly togglingId = signal<number | null>(null);
  public readonly feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);
  public readonly confirmDeleteTarget = signal<AnuncioAdminItem | null>(null);

  // Estado del formulario
  public readonly editingId = signal<number | null>(null);
  public readonly formTitulo = signal<string>('');
  public readonly formMensaje = signal<string>('');
  public readonly formEtiquetaTipo = signal<AnuncioTipo>('RETO');
  public readonly formTextoBoton = signal<string>('');
  public readonly formImagenUrl = signal<string>('');
  public readonly formOrden = signal<number>(1);
  public readonly formHabilitado = signal<boolean>(true);
  public readonly previewMode = signal<'night' | 'day'>('night');

  public readonly previewImageSrc = computed<string | null>(() =>
    resolveAnuncioImageUrl(this.formImagenUrl()),
  );

  public readonly canSubmit = computed<boolean>(
    () => this.formTitulo().trim().length > 0 && this.formMensaje().trim().length > 0,
  );

  public readonly previewButtonText = computed<string>(() => {
    const custom = this.formTextoBoton().trim();
    if (custom) {
      return custom;
    }
    return this.formEtiquetaTipo() === 'RETO' ? 'Siguiente ›' : '¡Entendido!';
  });

  public async ngOnInit(): Promise<void> {
    await this.loadAnuncios();
  }

  public async loadAnuncios(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await this.anunciosService.getAdminAnuncios();
      this.anuncios.set(res.anuncios);
      this.kpis.set(res.kpis);
      if (!this.editingId()) {
        this.formOrden.set(this.getNextOrder(res.anuncios));
      }
    } catch (error) {
      this.setError(this.extractErrorMessage(error, 'No se pudieron cargar los anuncios.'));
    } finally {
      this.loading.set(false);
    }
  }

  public isEnabled(item: AnuncioAdminItem): boolean {
    return item.indicadorHabilitado === 1 || item.indicadorHabilitado === true;
  }

  public getTipoLabel(tipo: AnuncioTipo): string {
    return this.tipoOptions.find((o) => o.value === tipo)?.label ?? tipo;
  }

  public formatDate(raw: string | undefined): string {
    if (!raw) {
      return '—';
    }
    const parsed = new Date(raw);
    if (Number.isNaN(parsed.getTime())) {
      return raw;
    }
    return parsed.toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  public startNewAnuncio(): void {
    this.resetForm();
    this.scrollToEditor();
  }

  public editAnuncio(item: AnuncioAdminItem): void {
    this.editingId.set(item.id);
    this.formTitulo.set(item.titulo ?? '');
    this.formMensaje.set(item.mensaje ?? '');
    this.formEtiquetaTipo.set(item.etiqueta_tipo || 'NOVEDAD');
    this.formTextoBoton.set(item.texto_boton ?? '');
    this.formImagenUrl.set(item.imagen_url ?? '');
    this.formOrden.set(Number(item.orden ?? 1));
    this.formHabilitado.set(this.isEnabled(item));
    this.scrollToEditor();
  }

  public resetForm(): void {
    this.editingId.set(null);
    this.formTitulo.set('');
    this.formMensaje.set('');
    this.formEtiquetaTipo.set('RETO');
    this.formTextoBoton.set('');
    this.formImagenUrl.set('');
    this.formOrden.set(this.getNextOrder(this.anuncios()));
    this.formHabilitado.set(true);
  }

  public onOrdenChange(value: number | string): void {
    const parsed = Number(value);
    this.formOrden.set(Number.isFinite(parsed) && parsed >= 0 ? Math.floor(parsed) : 0);
  }

  public useYeyitoEmblem(): void {
    this.formImagenUrl.set(YEYITO_EMBLEM_ASSET);
  }

  public removeImage(): void {
    this.formImagenUrl.set('');
  }

  public getImageDisplayName(): string {
    const val = this.formImagenUrl().trim();
    if (!val) {
      return '';
    }
    if (val === YEYITO_EMBLEM_ASSET) {
      return 'yeyito-emblema-natural-512.png';
    }
    const clean = val.split('?')[0];
    return clean.split('/').pop() || clean;
  }

  public getImageSubtitle(): string {
    return this.formImagenUrl().trim() === YEYITO_EMBLEM_ASSET
      ? 'Emblema local de Yeyito · Oso de anteojos'
      : 'Imagen cargada para el anuncio';
  }

  public async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      this.setError('La imagen debe estar en formato PNG, JPG o WebP.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      this.setError('La imagen supera el máximo permitido de 2 MB.');
      return;
    }

    this.uploadingImage.set(true);
    this.feedback.set(null);
    try {
      const res = await this.anunciosService.uploadImagen(file);
      if (res?.imagen_url) {
        this.formImagenUrl.set(res.imagen_url);
        this.setSuccess('Imagen subida correctamente.');
      }
    } catch (error) {
      this.setError(this.extractErrorMessage(error, 'No se pudo subir la imagen del anuncio.'));
    } finally {
      this.uploadingImage.set(false);
    }
  }

  public async onToggleEstado(item: AnuncioAdminItem): Promise<void> {
    const nextState: 0 | 1 = this.isEnabled(item) ? 0 : 1;
    this.togglingId.set(item.id);
    this.feedback.set(null);
    try {
      await this.anunciosService.toggleEstado(item.id, nextState);
      if (this.editingId() === item.id) {
        this.formHabilitado.set(nextState === 1);
      }
      await this.loadAnuncios();
      this.setSuccess(nextState === 1 ? 'Anuncio habilitado en Yeyito.' : 'Anuncio deshabilitado.');
    } catch (error) {
      this.setError(this.extractErrorMessage(error, 'No se pudo actualizar el estado del anuncio.'));
    } finally {
      this.togglingId.set(null);
    }
  }

  public async saveAnuncio(): Promise<void> {
    if (!this.canSubmit() || this.saving()) {
      return;
    }
    this.saving.set(true);
    this.feedback.set(null);

    const payload: SaveAnuncioPayload = {
      titulo: this.formTitulo().trim().slice(0, 60),
      mensaje: this.formMensaje().trim().slice(0, 220),
      etiqueta_tipo: this.formEtiquetaTipo(),
      texto_boton: this.formTextoBoton().trim() || null,
      imagen_url: this.formImagenUrl().trim() || null,
      orden: this.formOrden(),
      indicadorHabilitado: this.formHabilitado() ? 1 : 0,
    };

    try {
      const id = this.editingId();
      if (id) {
        await this.anunciosService.updateAnuncio(id, payload);
        this.setSuccess('Anuncio actualizado correctamente.');
      } else {
        await this.anunciosService.createAnuncio(payload);
        this.setSuccess('Anuncio creado correctamente.');
      }
      this.resetForm();
      await this.loadAnuncios();
    } catch (error) {
      this.setError(this.extractErrorMessage(error, 'No se pudo guardar el anuncio.'));
    } finally {
      this.saving.set(false);
    }
  }

  public async executeDelete(): Promise<void> {
    const target = this.confirmDeleteTarget();
    if (!target || this.deleting()) {
      return;
    }
    this.deleting.set(true);
    this.feedback.set(null);
    try {
      await this.anunciosService.deleteAnuncio(target.id);
      if (this.editingId() === target.id) {
        this.resetForm();
      }
      this.confirmDeleteTarget.set(null);
      await this.loadAnuncios();
      this.setSuccess('Anuncio eliminado.');
    } catch (error) {
      this.setError(this.extractErrorMessage(error, 'No se pudo eliminar el anuncio.'));
    } finally {
      this.deleting.set(false);
    }
  }

  private getNextOrder(list: AnuncioAdminItem[]): number {
    if (!list.length) {
      return 1;
    }
    return Math.max(...list.map((a) => Number(a.orden ?? 0))) + 1;
  }

  private scrollToEditor(): void {
    this.editorCardRef?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private setSuccess(text: string): void {
    this.feedback.set({ type: 'success', text });
  }

  private setError(text: string): void {
    this.feedback.set({ type: 'error', text });
  }

  private extractErrorMessage(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string; error?: string } | string | null;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body === 'object') {
        return body.message || body.error || fallback;
      }
    }
    return error instanceof Error && error.message ? error.message : fallback;
  }
}
