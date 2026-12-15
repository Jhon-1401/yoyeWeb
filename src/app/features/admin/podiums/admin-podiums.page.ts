import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import {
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
          <strong class="kpi-value">{{ kpis().dias_restantes }}</strong>
        </div>
      </section>

      <section class="active-seasons-section">
        <h2>Temporadas activas</h2>
        <div class="seasons-grid">
          @for (season of activeSeasons(); track season.id) {
            <article class="season-card">
              <div class="season-card-head">
                <span class="badge-type" [class.writing]="season.tipo === 'ESCRITURA'">
                  {{ season.tipo }}
                </span>
                <span class="badge-days">{{ season.dias_restantes ?? 0 }} días restantes</span>
              </div>
              <h3>{{ season.titulo }}</h3>
              @if (season.descripcion) {
                <p class="season-desc">{{ season.descripcion }}</p>
              }

              <div class="mini-podium">
                @for (winner of (season.top3 ?? []).slice(0, 3); track winner.puesto) {
                  <div class="mini-winner">
                    <span class="rank-pill">{{ winner.puesto }}º</span>
                    <span class="winner-name">{{ winner.nombre_usuario }}</span>
                    <span class="winner-pts">{{ winner.puntaje ?? winner.puntaje_final ?? 0 }} pts</span>
                  </div>
                } @empty {
                  <p class="empty-mini">Sin participantes aún.</p>
                }
              </div>

              <div class="season-actions">
                <button type="button" class="btn-secondary" (click)="openRankingModal(season)">
                  Ver ranking completo
                </button>
                <button type="button" class="btn-danger" (click)="confirmCloseSeason(season)">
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
        <h2>Temporadas programadas e historial</h2>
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
                      @for (g of item.ganadores; track g.puesto) {
                        <span class="winner-chip">{{ g.puesto }}º {{ g.nombre_usuario }}</span>
                      }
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
              <div class="form-row">
                <label>Tipo</label>
                <select [(ngModel)]="form.tipo" name="tipo">
                  <option value="LECTURA">LECTURA</option>
                  <option value="ESCRITURA">ESCRITURA</option>
                </select>
              </div>

              <div class="form-row">
                <label>Título</label>
                <input type="text" [(ngModel)]="form.titulo" name="titulo" required />
              </div>

              <div class="form-row">
                <label>Descripción</label>
                <textarea [(ngModel)]="form.descripcion" name="descripcion" rows="2"></textarea>
              </div>

              <div class="form-grid-2">
                <div class="form-row">
                  <label>Etiqueta de reto (opcional)</label>
                  <input type="text" [(ngModel)]="form.etiqueta_reto" name="etiqueta_reto" placeholder="Ej. HADAS" />
                </div>
                <div class="form-row">
                  <label>ID Categoría (opcional)</label>
                  <input type="number" [(ngModel)]="form.categoria_id" name="categoria_id" />
                </div>
              </div>

              <div class="form-grid-2">
                <div class="form-row">
                  <label>Fecha inicio</label>
                  <input type="date" [(ngModel)]="form.fecha_inicio" name="fecha_inicio" required />
                </div>
                <div class="form-row">
                  <label>Fecha fin</label>
                  <input type="date" [(ngModel)]="form.fecha_fin" name="fecha_fin" required />
                </div>
              </div>

              <div class="form-grid-2">
                <div class="form-row">
                  <label>Regla de puntaje</label>
                  <select [(ngModel)]="form.modo_puntaje" name="modo_puntaje">
                    <option value="CANTIDAD">CANTIDAD</option>
                    <option value="MIXTO">MIXTO</option>
                  </select>
                </div>
                <div class="form-row">
                  <label>Mínimo de cuentos</label>
                  <input type="number" min="1" [(ngModel)]="form.minimo_cuentos" name="minimo_cuentos" required />
                </div>
              </div>

              <label class="checkbox-row">
                <input type="checkbox" [(ngModel)]="requireMilestone" name="requireMilestone" />
                <span>Exigir hito previo (ID de hito)</span>
              </label>

              @if (requireMilestone) {
                <div class="form-row">
                  <label>ID del hito requerido</label>
                  <input type="number" min="1" [(ngModel)]="form.hito_requerido_id" name="hito_requerido_id" />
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
                  <strong>{{ row.puesto }}º</strong>
                  <span>{{ row.nombre_usuario }}</span>
                  <span>{{ row.puntaje ?? row.puntaje_final ?? 0 }} pts</span>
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
    .podiums-admin-shell { max-width: 1180px; margin: 0 auto; padding: 28px 24px; color: #f8fafc; }
    .admin-topbar { display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; margin-bottom: 24px; flex-wrap: wrap; }
    .back-link { color: #93c5fd; text-decoration: none; font-size: 13px; font-weight: 600; display: inline-block; margin-bottom: 6px; }
    .admin-topbar h1 { margin: 0; font-size: 26px; }
    .subtitle { margin: 4px 0 0; color: #94a3b8; font-size: 14px; }
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px; margin-bottom: 28px; }
    .kpi-card { background: rgba(15, 23, 42, 0.78); border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 16px; padding: 16px; display: flex; flex-direction: column; gap: 6px; }
    .kpi-label { font-size: 12px; color: #94a3b8; }
    .kpi-value { font-size: 26px; font-weight: 800; }
    .seasons-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 16px; margin-bottom: 32px; }
    .season-card { background: rgba(15, 23, 42, 0.78); border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 18px; padding: 18px; display: flex; flex-direction: column; gap: 12px; }
    .season-card-head { display: flex; justify-content: space-between; align-items: center; }
    .badge-type { font-size: 11px; font-weight: 800; padding: 3px 10px; border-radius: 999px; background: rgba(65, 105, 225, 0.2); color: #93c5fd; }
    .badge-type.writing { background: rgba(245, 158, 11, 0.2); color: #fcd34d; }
    .badge-days { font-size: 12px; color: #94a3b8; }
    .season-card h3 { margin: 0; font-size: 18px; }
    .season-desc { margin: 0; font-size: 13px; color: #cbd5e1; }
    .mini-podium { display: flex; flex-direction: column; gap: 6px; }
    .mini-winner { display: flex; align-items: center; gap: 8px; padding: 6px 10px; border-radius: 10px; background: rgba(255, 255, 255, 0.04); font-size: 13px; }
    .rank-pill { font-weight: 800; color: #fbbf24; }
    .winner-name { flex: 1; }
    .season-actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: auto; }
    .btn-primary, .btn-secondary, .btn-danger { border: none; border-radius: 10px; padding: 9px 14px; font-weight: 700; font-size: 13px; cursor: pointer; }
    .btn-primary { background: #4169e1; color: #fff; }
    .btn-secondary { background: rgba(148, 163, 184, 0.18); color: #f8fafc; }
    .btn-danger { background: rgba(239, 68, 68, 0.2); color: #fca5a5; }
    .table-wrap { overflow-x: auto; background: rgba(15, 23, 42, 0.78); border: 1px solid rgba(148, 163, 184, 0.2); border-radius: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { padding: 12px 14px; text-align: left; border-bottom: 1px solid rgba(148, 163, 184, 0.12); }
    .winner-chip { display: inline-block; margin-right: 6px; padding: 2px 8px; border-radius: 999px; background: rgba(245, 158, 11, 0.16); color: #fcd34d; font-size: 12px; }
    .modal-backdrop { position: fixed; inset: 0; background: rgba(2, 6, 23, 0.75); display: flex; align-items: center; justify-content: center; padding: 16px; z-index: 100; }
    .modal-card { width: 100%; max-width: 520px; background: #0f172a; border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 20px; padding: 22px; display: flex; flex-direction: column; gap: 14px; }
    .season-form { display: flex; flex-direction: column; gap: 12px; }
    .form-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .form-row { display: flex; flex-direction: column; gap: 4px; font-size: 13px; }
    .form-row input, .form-row select, .form-row textarea { background: rgba(30, 41, 59, 0.9); border: 1px solid rgba(148, 163, 184, 0.25); border-radius: 10px; padding: 8px 10px; color: #f8fafc; }
    .checkbox-row { display: flex; align-items: center; gap: 8px; font-size: 13px; }
    .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 6px; }
    .ranking-list { display: flex; flex-direction: column; gap: 8px; }
    .ranking-row { display: flex; justify-content: space-between; padding: 8px 12px; border-radius: 10px; background: rgba(255, 255, 255, 0.05); }
    .empty-mini, .empty-state, .muted { color: #94a3b8; font-size: 13px; }
  `],
})
export class AdminPodiumsPage implements OnInit {
  private readonly podiosAdmin = inject(PodiosAdminService);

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

  public requireMilestone = false;
  public form: SaveTemporadaPayload = this.defaultForm();

  async ngOnInit(): Promise<void> {
    await this.loadData();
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

  async loadData(): Promise<void> {
    try {
      const res = await this.podiosAdmin.getAdminTemporadas();
      const list = Array.isArray(res?.temporadas) ? res.temporadas : [];
      this.temporadas.set(list);
      if (res?.kpis) {
        this.kpis.set(res.kpis);
      } else {
        const actives = list.filter((t) => t.estado === 'ACTIVA');
        this.kpis.set({
          temporadas_activas: actives.length,
          participantes_mes: actives.reduce((s, t) => s + (t.participantes_count ?? 0), 0),
          cuentos_en_reto: actives.reduce((s, t) => s + (t.cuentos_reto_count ?? 0), 0),
          dias_restantes: actives[0]?.dias_restantes ?? 0,
        });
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
