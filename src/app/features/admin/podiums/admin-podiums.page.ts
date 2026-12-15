import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BooksService } from '../../../core/services/books.service';
import {
  HitoAdminItem,
  PodioGanador,
  PodiosAdminService,
  SaveTemporadaPayload,
  TemporadaAdminItem,
  TemporadaTipo,
} from '../../../core/services/podios-admin.service';

@Component({
  selector: 'app-admin-podiums',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="podiums-admin-shell">
      <header class="admin-topbar">
        <div>
          <a routerLink="/cuentos" class="back-link">← Volver al catálogo</a>
          <h1>Podios y Retos</h1>
          <p class="subtitle">Administra temporadas mensuales, medallas y retos de escritura.</p>
        </div>
        <button type="button" class="btn-primary" (click)="openNewSeasonModal()">
          + Nueva temporada
        </button>
      </header>

      <section class="kpi-grid">
        <div class="kpi-card">
          <span class="kpi-label">Temporadas activas</span>
          <strong class="kpi-value">{{ kpis().temporadas_activas }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Participantes del mes</span>
          <strong class="kpi-value">{{ kpis().participantes_mes }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Cuentos en reto</span>
          <strong class="kpi-value">{{ kpis().cuentos_en_reto }}</strong>
        </div>
        <div class="kpi-card">
          <span class="kpi-label">Días restantes</span>
          <strong class="kpi-value accent-gold">{{ kpis().dias_restantes }}</strong>
        </div>
      </section>

      <section class="active-seasons-section">
        <h2 class="section-title">Temporadas activas</h2>
        <div class="seasons-grid">
          @for (season of activeSeasons(); track season.id) {
            <article class="season-card">
              <div class="season-card-head">
                <div class="head-badges">
                  <span class="badge-type" [class.writing]="season.tipo === 'ESCRITURA'">
                    {{ season.tipo }}
                  </span>
                  <span class="badge-active">ACTIVA</span>
                  @if (season.hito_requerido_id) {
                    <span class="badge-req">Requiere hito #{{ season.hito_requerido_id }}</span>
                  }
                </div>
                <span class="badge-days">{{ season.dias_restantes ?? 0 }} días restantes</span>
              </div>

              <h3>{{ season.titulo }}</h3>
              @if (season.descripcion) {
                <p class="season-desc">{{ season.descripcion }}</p>
              }

              <div class="mini-podium-stage">
                @for (winner of getOrderedTop3(season); track winner.puesto) {
                  <div
                    class="podium-col"
                    [class.first]="winner.puesto === 1"
                    [class.second]="winner.puesto === 2"
                    [class.third]="winner.puesto === 3"
                  >
                    @if (winner.puesto === 1) {
                      <span class="crown-icon" aria-hidden="true">👑</span>
                    }
                    <div class="podium-avatar">{{ getInitial(winner.nombre_usuario) }}</div>
                    <span class="podium-name">{{ winner.nombre_usuario }}</span>
                    <span class="podium-pts">{{ winner.puntaje ?? winner.puntaje_final ?? 0 }} pts</span>
                    <div class="podium-step">
                      <strong>{{ winner.puesto }}º</strong>
                    </div>
                  </div>
                } @empty {
                  <p class="empty-mini">Sin participantes en el podio aún.</p>
                }
              </div>

              <div class="season-actions">
                <button type="button" class="btn-secondary" (click)="openRankingModal(season)">
                  Ver ranking completo
                </button>
                <button type="button" class="btn-gold" (click)="confirmCloseSeason(season)">
                  Cerrar mes y otorgar medallas
                </button>
              </div>
            </article>
          } @empty {
            <p class="empty-state">No hay temporadas activas en este momento.</p>
          }
        </div>
      </section>

      <section class="history-section">
        <h2 class="section-title">Temporadas programadas e historial</h2>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Título</th>
                <th>Tipo</th>
                <th>Estado</th>
                <th>Fechas</th>
                <th>Ganadores (Oro / Plata / Bronce)</th>
              </tr>
            </thead>
            <tbody>
              @for (item of temporadas(); track item.id) {
                <tr>
                  <td><strong>{{ item.titulo }}</strong></td>
                  <td>{{ item.tipo }}</td>
                  <td>
                    <span class="status-pill" [attr.data-status]="item.estado">{{ item.estado }}</span>
                  </td>
                  <td>{{ item.fecha_inicio | slice:0:10 }} → {{ item.fecha_fin | slice:0:10 }}</td>
                  <td>
                    @if (item.ganadores?.length) {
                      <div class="winners-row">
                        @for (g of item.ganadores; track g.puesto) {
                          <span class="winner-chip">
                            <span class="medal-dot" [class.gold]="g.puesto === 1" [class.silver]="g.puesto === 2" [class.bronze]="g.puesto === 3"></span>
                            {{ g.puesto }}º {{ g.nombre_usuario }}
                          </span>
                        }
                      </div>
                    } @else {
                      <span class="muted">—</span>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </section>

      @if (showSeasonModal()) {
        <div class="modal-backdrop" (click)="closeSeasonModal()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <h2>Nueva temporada mensual</h2>
            <form (ngSubmit)="submitSeason()" class="season-form">
              <div class="label-with-help">
                <span>Tipo de temporada</span>
                <button type="button" class="help-tip" aria-label="Ayuda sobre tipo de temporada">
                  ?
                  <span class="help-bubble">Lectura: premia a quienes leen más cuentos. Escritura: premia a quienes publican cuentos en el reto del mes.</span>
                </button>
              </div>
              <div class="segmented-control">
                <button
                  type="button"
                  class="seg-btn"
                  [class.active]="form.tipo === 'LECTURA'"
                  (click)="form.tipo = 'LECTURA'"
                >
                  Lectura
                </button>
                <button
                  type="button"
                  class="seg-btn"
                  [class.active]="form.tipo === 'ESCRITURA'"
                  (click)="form.tipo = 'ESCRITURA'"
                >
                  Escritura
                </button>
              </div>

              <div class="form-row">
                <label class="label-with-help">
                  <span>Título</span>
                  <button type="button" class="help-tip" aria-label="Ayuda sobre título">
                    ?
                    <span class="help-bubble">Nombre visible de la temporada para los usuarios en la app móvil.</span>
                  </button>
                </label>
                <input type="text" [(ngModel)]="form.titulo" name="titulo" required />
              </div>

              <div class="form-row">
                <label class="label-with-help">
                  <span>Descripción</span>
                  <button type="button" class="help-tip" aria-label="Ayuda sobre descripción">
                    ?
                    <span class="help-bubble">Explicación corta de la temática o reglas del reto del mes.</span>
                  </button>
                </label>
                <textarea [(ngModel)]="form.descripcion" name="descripcion" rows="2"></textarea>
              </div>

              <div class="form-grid-2">
                @if (form.tipo === 'ESCRITURA') {
                  <div class="form-row">
                    <label class="label-with-help">
                      <span>Etiqueta de reto (opcional)</span>
                      <button type="button" class="help-tip" aria-label="Ayuda sobre etiqueta de reto">
                        ?
                        <span class="help-bubble">Palabra clave corta (ej. HADAS) para identificar los cuentos inscritos en este reto.</span>
                      </button>
                    </label>
                    <input type="text" [(ngModel)]="form.etiqueta_reto" name="etiqueta_reto" placeholder="Ej. HADAS" />
                  </div>
                }
                <div class="form-row">
                  <label class="label-with-help">
                    <span>Categoría (opcional)</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre categoría">
                      ?
                      <span class="help-bubble">Si eliges una categoría, solo contarán los cuentos de ese género; si no, cuentan todos.</span>
                    </button>
                  </label>
                  <select [(ngModel)]="form.categoria_id" name="categoria_id">
                    <option [ngValue]="null">Todas las categorías</option>
                    @for (cat of categories(); track cat.id) {
                      <option [ngValue]="cat.id">{{ cat.nombre }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="form-grid-2">
                <div class="form-row">
                  <label class="label-with-help">
                    <span>Fecha inicio</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre fecha inicio">
                      ?
                      <span class="help-bubble">Día desde el cual empiezan a contar las lecturas o cuentos publicados.</span>
                    </button>
                  </label>
                  <input type="date" [(ngModel)]="form.fecha_inicio" name="fecha_inicio" required />
                </div>
                <div class="form-row">
                  <label class="label-with-help">
                    <span>Fecha fin</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre fecha fin">
                      ?
                      <span class="help-bubble">Último día de la temporada antes de cerrar el mes y otorgar medallas.</span>
                    </button>
                  </label>
                  <input type="date" [(ngModel)]="form.fecha_fin" name="fecha_fin" required />
                </div>
              </div>

              <div class="form-grid-2">
                <div class="form-row">
                  <label class="label-with-help">
                    <span>Regla de puntaje</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre regla de puntaje">
                      ?
                      <span class="help-bubble">Cantidad: suma 1 punto por cuento. Mixto: combina cantidad con calidad o interacción.</span>
                    </button>
                  </label>
                  <select [(ngModel)]="form.modo_puntaje" name="modo_puntaje">
                    <option value="CANTIDAD">Cantidad</option>
                    <option value="MIXTO">Mixto</option>
                  </select>
                </div>
                <div class="form-row">
                  <label class="label-with-help">
                    <span>Mínimo de cuentos</span>
                    <button type="button" class="help-tip" aria-label="Ayuda sobre mínimo de cuentos">
                      ?
                      <span class="help-bubble">Cantidad mínima de cuentos para poder entrar al podio de ganadores.</span>
                    </button>
                  </label>
                  <input type="number" min="1" [(ngModel)]="form.minimo_cuentos" name="minimo_cuentos" required />
                </div>
              </div>

              <label class="toggle-row">
                <input type="checkbox" [(ngModel)]="requireMilestone" name="requireMilestone" />
                <span>Exigir hito previo</span>
                <button type="button" class="help-tip" aria-label="Ayuda sobre hito previo" (click)="$event.preventDefault(); $event.stopPropagation()">
                  ?
                  <span class="help-bubble">Si se activa, solo pueden participar quienes ya hayan completado el hito seleccionado.</span>
                </button>
              </label>

              @if (requireMilestone) {
                <div class="form-row">
                  <label>Hito requerido</label>
                  <select [(ngModel)]="form.hito_requerido_id" name="hito_requerido_id">
                    <option [ngValue]="null">Selecciona un hito</option>
                    @for (hito of activeHitos(); track hito.id) {
                      <option [ngValue]="hito.id">{{ hito.titulo }} ({{ hito.tipo }})</option>
                    }
                  </select>
                </div>
              }

              <div class="modal-actions">
                <button type="button" class="btn-secondary" (click)="closeSeasonModal()">Cancelar</button>
                <button type="submit" class="btn-primary" [disabled]="saving()">
                  {{ saving() ? 'Guardando...' : 'Guardar temporada' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      @if (rankingModalSeason(); as rSeason) {
        <div class="modal-backdrop" (click)="rankingModalSeason.set(null)">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <h2>Ranking — {{ rSeason.titulo }}</h2>
            <div class="ranking-list">
              @for (row of rankingRows(); track row.puesto) {
                <div class="ranking-row">
                  <span class="medal-dot" [class.gold]="row.puesto === 1" [class.silver]="row.puesto === 2" [class.bronze]="row.puesto === 3"></span>
                  <strong>{{ row.puesto }}º</strong>
                  <span class="rank-name">{{ row.nombre_usuario }}</span>
                  <span class="rank-pts">{{ row.puntaje ?? row.puntaje_final ?? 0 }} pts</span>
                </div>
              } @empty {
                <p class="empty-mini">Sin participantes registrados todavía.</p>
              }
            </div>
            <div class="modal-actions">
              <button type="button" class="btn-primary" (click)="rankingModalSeason.set(null)">Cerrar</button>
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
      background: linear-gradient(180deg, #0e1021 0%, #14172e 100%);
      color: #fff4e0;
      font-family: 'Nunito', 'Segoe UI', sans-serif;
    }
    .podiums-admin-shell { max-width: 1200px; margin: 0 auto; padding: 30px 24px; }
    .admin-topbar { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 26px; flex-wrap: wrap; }
    .back-link { color: #ffc24b; text-decoration: none; font-size: 13px; font-weight: 700; display: inline-block; margin-bottom: 6px; }
    .admin-topbar h1 { margin: 0; font-size: 28px; font-weight: 800; color: #fff4e0; }
    .subtitle { margin: 4px 0 0; color: #c8cbe6; font-size: 14px; }
    .section-title { margin: 0 0 14px; font-size: 18px; font-weight: 800; color: #fff4e0; }

    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 14px; margin-bottom: 28px; }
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

    .seasons-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 18px; margin-bottom: 32px; }
    .season-card {
      background: #1e2244;
      border: 1px solid rgba(255, 244, 224, 0.12);
      border-radius: 22px;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      box-shadow: 0 14px 32px rgba(6, 8, 22, 0.38);
    }
    .season-card-head { display: flex; justify-content: space-between; align-items: center; gap: 8px; flex-wrap: wrap; }
    .head-badges { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .badge-type { font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: rgba(65, 105, 225, 0.25); color: #93b4ff; }
    .badge-type.writing { background: rgba(255, 194, 75, 0.2); color: #ffc24b; }
    .badge-active { font-size: 10px; font-weight: 800; padding: 3px 8px; border-radius: 999px; background: rgba(34, 197, 94, 0.2); color: #4ade80; }
    .badge-req { font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 999px; background: rgba(255, 244, 224, 0.1); color: #c8cbe6; }
    .badge-days { font-size: 12px; color: #ffc24b; font-weight: 700; }
    .season-card h3 { margin: 0; font-size: 19px; font-weight: 800; color: #fff4e0; }
    .season-desc { margin: 0; font-size: 13px; color: #c8cbe6; }

    .mini-podium-stage {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      align-items: end;
      gap: 10px;
      padding: 14px 8px 4px;
      background: rgba(14, 16, 33, 0.45);
      border-radius: 16px;
      border: 1px solid rgba(255, 244, 224, 0.08);
    }
    .podium-col { display: flex; flex-direction: column; align-items: center; gap: 4px; text-align: center; }
    .crown-icon { font-size: 16px; line-height: 1; }
    .podium-avatar {
      width: 38px; height: 38px; border-radius: 50%; background: #4169e1; color: #fff;
      font-weight: 800; font-size: 15px; display: flex; align-items: center; justify-content: center;
    }
    .podium-col.first .podium-avatar { background: linear-gradient(135deg, #ffc24b, #f59e0b); color: #14172e; width: 44px; height: 44px; }
    .podium-col.second .podium-avatar { background: #94a3b8; color: #14172e; }
    .podium-col.third .podium-avatar { background: #d97706; color: #fff; }
    .podium-name { font-size: 12px; font-weight: 700; color: #fff4e0; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .podium-pts { font-size: 11px; color: #c8cbe6; }
    .podium-step {
      width: 100%; border-radius: 10px 10px 4px 4px;
      background: rgba(255, 244, 224, 0.08);
      border: 1px solid rgba(255, 244, 224, 0.12);
      display: flex; align-items: center; justify-content: center; font-size: 14px; color: #fff4e0;
    }
    .podium-col.first .podium-step { height: 54px; background: linear-gradient(180deg, rgba(255, 194, 75, 0.28), rgba(255, 194, 75, 0.08)); border-color: rgba(255, 194, 75, 0.45); }
    .podium-col.second .podium-step { height: 40px; }
    .podium-col.third .podium-step { height: 30px; }

    .season-actions { display: flex; gap: 10px; flex-wrap: wrap; margin-top: auto; }
    .btn-primary, .btn-secondary, .btn-gold {
      border: none; border-radius: 12px; padding: 10px 16px; font-weight: 800; font-size: 13px; cursor: pointer;
    }
    .btn-primary { background: linear-gradient(135deg, #4b74f0, #4169e1); color: #fff; }
    .btn-secondary { background: rgba(255, 244, 224, 0.1); color: #fff4e0; border: 1px solid rgba(255, 244, 224, 0.14); }
    .btn-gold { background: linear-gradient(135deg, #ffc24b, #f59e0b); color: #14172e; }

    .table-wrap { overflow-x: auto; background: #1e2244; border: 1px solid rgba(255, 244, 224, 0.12); border-radius: 18px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th { color: #c8cbe6; font-weight: 700; padding: 14px; text-align: left; border-bottom: 1px solid rgba(255, 244, 224, 0.12); }
    td { padding: 13px 14px; border-bottom: 1px solid rgba(255, 244, 224, 0.07); color: #fff4e0; }
    .status-pill { font-size: 11px; font-weight: 800; padding: 3px 9px; border-radius: 999px; background: rgba(148, 163, 184, 0.2); color: #c8cbe6; }
    .status-pill[data-status="ACTIVA"] { background: rgba(34, 197, 94, 0.2); color: #4ade80; }
    .status-pill[data-status="PROGRAMADA"] { background: rgba(65, 105, 225, 0.22); color: #93b4ff; }
    .winners-row { display: flex; gap: 6px; flex-wrap: wrap; }
    .winner-chip { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border-radius: 999px; background: rgba(255, 244, 224, 0.08); font-size: 12px; }
    .medal-dot { width: 8px; height: 8px; border-radius: 50%; display: inline-block; background: #94a3b8; }
    .medal-dot.gold { background: #ffc24b; }
    .medal-dot.silver { background: #cbd5e1; }
    .medal-dot.bronze { background: #d97706; }

    .modal-backdrop { position: fixed; inset: 0; background: rgba(6, 8, 22, 0.78); backdrop-filter: blur(8px); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 100; }
    .modal-card { width: 100%; max-width: 520px; background: #1e2244; border: 1px solid rgba(255, 244, 224, 0.16); border-radius: 22px; padding: 24px; display: flex; flex-direction: column; gap: 14px; color: #fff4e0; }
    .modal-card h2 { margin: 0; font-size: 20px; font-weight: 800; }
    .segmented-control { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; background: #14172e; padding: 4px; border-radius: 12px; }
    .seg-btn { border: none; border-radius: 9px; padding: 9px; background: transparent; color: #c8cbe6; font-weight: 700; cursor: pointer; }
    .seg-btn.active { background: #4169e1; color: #fff; }
    .season-form { display: flex; flex-direction: column; gap: 12px; }
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .form-row { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: #c8cbe6; }
    .form-row input, .form-row select, .form-row textarea { background: #14172e; border: 1px solid rgba(255, 244, 224, 0.16); border-radius: 10px; padding: 9px 11px; color: #fff4e0; }
    .toggle-row { display: flex; align-items: center; gap: 8px; font-size: 13px; color: #fff4e0; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px; }
    .ranking-list { display: flex; flex-direction: column; gap: 8px; }
    .ranking-row { display: flex; align-items: center; gap: 10px; padding: 9px 12px; border-radius: 12px; background: #14172e; }
    .rank-name { flex: 1; }
    .rank-pts { color: #ffc24b; font-weight: 700; }
    .empty-mini, .empty-state, .muted { color: #c8cbe6; font-size: 13px; grid-column: 1 / -1; text-align: center; }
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
export class AdminPodiumsPage implements OnInit {
  private readonly podiosAdmin = inject(PodiosAdminService);
  private readonly booksService = inject(BooksService);

  public readonly temporadas = signal<TemporadaAdminItem[]>([]);
  public readonly kpis = signal({
    temporadas_activas: 0,
    participantes_mes: 0,
    cuentos_en_reto: 0,
    dias_restantes: 0,
  });
  public readonly activeSeasons = computed(() =>
    this.temporadas().filter((t) => t.estado === 'ACTIVA'),
  );

  public readonly showSeasonModal = signal(false);
  public readonly saving = signal(false);
  public readonly rankingModalSeason = signal<TemporadaAdminItem | null>(null);
  public readonly rankingRows = signal<PodioGanador[]>([]);
  public readonly activeHitos = signal<HitoAdminItem[]>([]);
  public readonly categories = signal<{ id: number; nombre: string }[]>([]);

  public requireMilestone = false;
  public form: SaveTemporadaPayload = this.defaultForm();

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadData(), this.loadActiveHitos(), this.loadCategories()]);
  }

  async loadCategories(): Promise<void> {
    try {
      const cats = await this.booksService.getCategories();
      this.categories.set(cats);
    } catch {
      this.categories.set([]);
    }
  }

  async loadActiveHitos(): Promise<void> {
    try {
      const list = await this.podiosAdmin.getAdminHitos();
      this.activeHitos.set(
        list.filter((h) => h.indicadorHabilitado === 1 || h.indicadorHabilitado === true),
      );
    } catch {
      this.activeHitos.set([]);
    }
  }

  private defaultForm(): SaveTemporadaPayload {
    return {
      titulo: '',
      descripcion: '',
      tipo: 'LECTURA' as TemporadaTipo,
      modo_puntaje: 'CANTIDAD',
      minimo_cuentos: 1,
      categoria_id: null,
      etiqueta_reto: '',
      hito_requerido_id: null,
      fecha_inicio: '',
      fecha_fin: '',
    };
  }

  getOrderedTop3(season: TemporadaAdminItem): PodioGanador[] {
    const top = season.top3 ?? [];
    const byRank = (p: number) => top.find((w) => w.puesto === p);
    return [byRank(2), byRank(1), byRank(3)].filter((x): x is PodioGanador => Boolean(x));
  }

  getInitial(name: string): string {
    return (name?.trim() || 'Y').charAt(0).toUpperCase();
  }

  async loadData(): Promise<void> {
    try {
      const res = await this.podiosAdmin.getAdminTemporadas();
      const rawList = Array.isArray(res) ? res : (res?.temporadas ?? []);
      const list = rawList.map((t) => ({
        ...t,
        dias_restantes:
          t.dias_restantes ??
          (t.fecha_fin
            ? Math.max(0, Math.ceil((new Date(t.fecha_fin).getTime() - Date.now()) / 86400000))
            : 0),
      }));
      this.temporadas.set(list);

      const actives = list.filter((t) => t.estado === 'ACTIVA');
      if (res?.kpis) {
        this.kpis.set(res.kpis);
      } else {
        this.kpis.set({
          temporadas_activas: actives.length,
          participantes_mes: actives.reduce((s, t) => s + (t.participantes_count ?? 0), 0),
          cuentos_en_reto: actives.reduce((s, t) => s + (t.cuentos_reto_count ?? 0), 0),
          dias_restantes: actives[0]?.dias_restantes ?? 0,
        });
      }

      if (actives.length > 0) {
        const rankings = await Promise.all(
          actives.map(async (season) => {
            try {
              const r = await this.podiosAdmin.getRanking(season.id);
              return { id: season.id, top3: r?.top3 ?? [] };
            } catch {
              return { id: season.id, top3: season.top3 ?? [] };
            }
          }),
        );
        const top3Map = new Map(rankings.map((r) => [r.id, r.top3]));
        this.temporadas.update((items) =>
          items.map((t) => (top3Map.has(t.id) ? { ...t, top3: top3Map.get(t.id) } : t)),
        );
      }
    } catch (err) {
      console.warn('Error cargando temporadas admin:', err);
    }
  }

  openNewSeasonModal(): void {
    this.form = this.defaultForm();
    this.requireMilestone = false;
    this.showSeasonModal.set(true);
  }

  closeSeasonModal(): void {
    this.showSeasonModal.set(false);
  }

  async submitSeason(): Promise<void> {
    this.saving.set(true);
    try {
      const payload: SaveTemporadaPayload = {
        ...this.form,
        etiqueta_reto:
          this.form.tipo === 'ESCRITURA' ? (this.form.etiqueta_reto?.trim() || null) : null,
        hito_requerido_id: this.requireMilestone ? this.form.hito_requerido_id : null,
      };
      await this.podiosAdmin.saveTemporada(payload);
      this.showSeasonModal.set(false);
      await this.loadData();
    } finally {
      this.saving.set(false);
    }
  }

  async openRankingModal(season: TemporadaAdminItem): Promise<void> {
    this.rankingModalSeason.set(season);
    try {
      const res = await this.podiosAdmin.getRanking(season.id);
      this.rankingRows.set(res?.top3 ?? season.top3 ?? []);
    } catch {
      this.rankingRows.set(season.top3 ?? []);
    }
  }

  async confirmCloseSeason(season: TemporadaAdminItem): Promise<void> {
    const ok = window.confirm(
      `¿Cerrar la temporada "${season.titulo}" y otorgar medallas Oro, Plata y Bronce?`,
    );
    if (!ok) return;
    await this.podiosAdmin.cerrarTemporada(season.id);
    await this.loadData();
  }
}
