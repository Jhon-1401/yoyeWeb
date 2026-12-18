import { CommonModule } from '@angular/common';
import { Component, computed, input, model } from '@angular/core';
import { AnuncioTipo } from '../../../core/services/anuncios-admin.service';

@Component({
  selector: 'app-anuncio-preview',
  standalone: true,
  imports: [CommonModule],
  template: `
    <aside class="preview-card" aria-label="Vista previa móvil en vivo">
      <div class="preview-header">
        <h2>Vista previa móvil</h2>
        <div class="theme-toggle-group" role="group" aria-label="Modo visual de vista previa">
          <button
            type="button"
            class="theme-pill"
            [class.active]="mode() === 'night'"
            (click)="mode.set('night')"
          >
            Noche
          </button>
          <button
            type="button"
            class="theme-pill"
            [class.active]="mode() === 'day'"
            (click)="mode.set('day')"
          >
            Día
          </button>
        </div>
      </div>

      <div class="phone-frame" [class.day]="mode() === 'day'">
        <div class="phone-backdrop-blur" aria-hidden="true">
          <div class="ghost-header"></div>
          <div class="ghost-card-lg"></div>
          <div class="ghost-row">
            <span></span><span></span><span></span>
          </div>
          <div class="ghost-cards">
            <span></span><span></span>
          </div>
        </div>

        <div class="phone-overlay">
          <div class="preview-brand-chip">
            <img src="branding/yeyito-login-256.png" alt="Yeyito" />
            <span>Yeyito</span>
          </div>

          <div
            class="preview-modal"
            [class.day]="mode() === 'day'"
            [class.compact]="!imageSrc()"
          >
            <button type="button" class="preview-close-x" tabindex="-1" aria-hidden="true">
              ×
            </button>

            @if (imageSrc(); as imgSrc) {
              <div class="preview-banner" [class.day]="mode() === 'day'">
                <div class="preview-stars" aria-hidden="true">✦ ✧ ✦</div>
                <img [src]="imgSrc" alt="" class="preview-banner-img" />
                <span class="preview-float-badge" [attr.data-type]="tipo()">
                  {{ badgeLabel() }}
                </span>
              </div>
            } @else {
              <div class="preview-icon-header">
                <div class="preview-icon-box" [attr.data-type]="tipo()">
                  <span>{{ typeEmoji() }}</span>
                </div>
                <span class="preview-inline-badge" [attr.data-type]="tipo()">
                  {{ badgeLabel() }}
                </span>
              </div>
            }

            <div class="preview-body">
              <h3>{{ titulo().trim() || 'Título del anuncio en Yeyito' }}</h3>
              <p>
                {{
                  mensaje().trim() ||
                    'Aquí aparecerá el mensaje breve para las familias y lectores cuando entren al Dashboard.'
                }}
              </p>
              <div class="preview-team-sign">
                <img src="branding/yeyito-login-256.png" alt="" />
                <span>Equipo Yeyito</span>
              </div>

              <button
                type="button"
                class="preview-cta-btn"
                [class.challenge]="tipo() === 'RETO'"
                tabindex="-1"
              >
                {{ buttonText() }}
              </button>

              <div class="preview-footer-dots">
                <div class="dots">
                  <span class="dot active"></span>
                  <span class="dot"></span>
                </div>
                <span class="counter">1 de 2</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p class="preview-caption">
        Así lo verán los lectores en el Dashboard de Yeyito. Al pulsar <strong>Siguiente</strong>,
        <strong>¡Entendido!</strong> o <strong>×</strong> se marca como visto y no vuelve a salir.
      </p>
    </aside>
  `,
  styles: [`
    .preview-card {
      background: #171b36;
      border: 1px solid rgba(255, 244, 224, 0.1);
      border-radius: 20px;
      padding: 20px;
      box-shadow: 0 14px 32px rgba(5, 7, 18, 0.35);
    }

    .preview-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      margin-bottom: 14px;
    }

    .preview-header h2 {
      margin: 0;
      font-size: 17px;
      font-weight: 800;
      color: #fff4e0;
    }

    .theme-toggle-group {
      display: inline-flex;
      background: #0f1328;
      border: 1px solid rgba(255, 244, 224, 0.14);
      border-radius: 999px;
      padding: 3px;
    }

    .theme-pill {
      border: none;
      background: transparent;
      color: #9da6cc;
      font-size: 12px;
      font-weight: 800;
      padding: 5px 12px;
      border-radius: 999px;
      cursor: pointer;
    }

    .theme-pill.active {
      background: #4169e1;
      color: #ffffff;
    }

    .phone-frame {
      position: relative;
      border-radius: 26px;
      border: 2px solid rgba(143, 166, 255, 0.25);
      background: #0b0e1e;
      min-height: 490px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px 14px;
    }

    .phone-frame.day {
      background: #f5ecdc;
      border-color: rgba(65, 105, 225, 0.22);
    }

    .phone-backdrop-blur {
      position: absolute;
      inset: 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      filter: blur(5px);
      opacity: 0.45;
      pointer-events: none;
    }

    .ghost-header {
      height: 36px;
      border-radius: 12px;
      background: rgba(143, 166, 255, 0.22);
    }

    .ghost-card-lg {
      height: 110px;
      border-radius: 18px;
      background: rgba(65, 105, 225, 0.28);
    }

    .ghost-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 8px;
    }

    .ghost-row span {
      height: 44px;
      border-radius: 12px;
      background: rgba(255, 194, 75, 0.2);
    }

    .ghost-cards {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 10px;
      flex: 1;
    }

    .ghost-cards span {
      border-radius: 16px;
      background: rgba(143, 166, 255, 0.16);
    }

    .phone-overlay {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .preview-brand-chip {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      border-radius: 999px;
      background: rgba(20, 23, 46, 0.88);
      border: 1px solid rgba(255, 244, 224, 0.16);
      color: #fff4e0;
      font-size: 11px;
      font-weight: 800;
    }

    .phone-frame.day .preview-brand-chip {
      background: rgba(255, 253, 248, 0.94);
      color: #3b2f27;
      border-color: rgba(65, 105, 225, 0.2);
    }

    .preview-brand-chip img {
      width: 16px;
      height: 16px;
      border-radius: 50%;
    }

    .preview-modal {
      position: relative;
      width: 100%;
      max-width: 286px;
      border-radius: 22px;
      background: #1e2244;
      border: 1px solid rgba(143, 166, 255, 0.24);
      overflow: hidden;
      box-shadow: 0 20px 44px rgba(4, 6, 18, 0.65);
    }

    .preview-modal.day {
      background: #fffdf8;
      border-color: rgba(65, 105, 225, 0.18);
      box-shadow: 0 20px 44px rgba(44, 34, 24, 0.24);
    }

    .preview-close-x {
      position: absolute;
      top: 10px;
      right: 10px;
      z-index: 4;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      border: 1px solid rgba(255, 244, 224, 0.2);
      background: rgba(20, 23, 46, 0.72);
      color: #fff4e0;
      font-size: 17px;
      line-height: 1;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .preview-modal.day .preview-close-x {
      background: rgba(255, 253, 248, 0.92);
      border-color: rgba(59, 47, 39, 0.16);
      color: #3b2f27;
    }

    .preview-banner {
      position: relative;
      height: 146px;
      background: linear-gradient(180deg, #2b3f8f 0%, #14172e 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 12px;
    }

    .preview-banner.day {
      background: linear-gradient(180deg, #ffefc7 0%, #eed5a3 100%);
    }

    .preview-stars {
      position: absolute;
      top: 12px;
      left: 14px;
      font-size: 11px;
      color: rgba(255, 194, 75, 0.55);
      letter-spacing: 6px;
    }

    .preview-banner-img {
      max-width: 108px;
      max-height: 108px;
      border-radius: 50%;
      object-fit: cover;
      box-shadow: 0 8px 22px rgba(0, 0, 0, 0.28);
    }

    .preview-float-badge {
      position: absolute;
      left: 14px;
      bottom: -11px;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.04em;
      background: #4169e1;
      color: #ffffff;
    }

    .preview-float-badge[data-type='RETO'] {
      background: #ffc24b;
      color: #14172e;
    }

    .preview-float-badge[data-type='NOVEDAD'] {
      background: #34d399;
      color: #0b2419;
    }

    .preview-icon-header {
      padding: 24px 16px 4px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .preview-icon-box {
      width: 60px;
      height: 60px;
      border-radius: 18px;
      background: rgba(65, 105, 225, 0.2);
      border: 1px solid rgba(143, 166, 255, 0.3);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 26px;
    }

    .preview-inline-badge {
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 900;
      letter-spacing: 0.04em;
      background: rgba(52, 211, 153, 0.18);
      color: #6ee7b7;
    }

    .preview-modal.day .preview-inline-badge {
      background: rgba(16, 185, 129, 0.14);
      color: #047857;
    }

    .preview-body {
      padding: 18px 16px 14px;
      text-align: center;
    }

    .preview-modal.compact .preview-body {
      padding-top: 8px;
    }

    .preview-body h3 {
      margin: 0 0 8px;
      font-size: 16px;
      line-height: 1.25;
      font-weight: 900;
      color: #fff4e0;
    }

    .preview-modal.day .preview-body h3 {
      color: #3b2f27;
    }

    .preview-body p {
      margin: 0 0 12px;
      font-size: 12px;
      line-height: 1.48;
      color: #d6daf2;
      word-break: break-word;
    }

    .preview-modal.day .preview-body p {
      color: #5b4c42;
    }

    .preview-team-sign {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      color: #b8bedc;
      margin-bottom: 12px;
    }

    .preview-modal.day .preview-team-sign {
      color: #786659;
    }

    .preview-team-sign img {
      width: 14px;
      height: 14px;
      border-radius: 4px;
    }

    .preview-cta-btn {
      width: 100%;
      height: 40px;
      border: none;
      border-radius: 12px;
      font-size: 13px;
      font-weight: 900;
      background: linear-gradient(135deg, #4169e1 0%, #5a7ff0 100%);
      color: #ffffff;
    }

    .preview-cta-btn.challenge {
      background: linear-gradient(135deg, #e8a421 0%, #ffc24b 100%);
      color: #14172e;
    }

    .preview-footer-dots {
      margin-top: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-size: 11px;
      color: #9da6cc;
    }

    .preview-modal.day .preview-footer-dots {
      color: #786659;
    }

    .dots {
      display: flex;
      align-items: center;
      gap: 5px;
    }

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 999px;
      background: rgba(255, 244, 224, 0.25);
    }

    .preview-modal.day .dot {
      background: rgba(59, 47, 39, 0.2);
    }

    .dot.active {
      width: 18px;
      background: #ffc24b;
    }

    .preview-modal.day .dot.active {
      background: #4169e1;
    }

    .preview-caption {
      margin: 12px 0 0;
      font-size: 11px;
      line-height: 1.45;
      color: #9da6cc;
      text-align: center;
    }
  `],
})
export class AnuncioPreviewComponent {
  public readonly titulo = input<string>('');
  public readonly mensaje = input<string>('');
  public readonly tipo = input<AnuncioTipo>('RETO');
  public readonly buttonText = input<string>('¡Entendido!');
  public readonly imageSrc = input<string | null>(null);
  public readonly mode = model<'night' | 'day'>('night');

  public readonly badgeLabel = computed<string>(() => {
    switch (this.tipo()) {
      case 'RETO':
        return '★ RETO DEL MES';
      case 'EVENTO':
        return 'EVENTO';
      case 'MANTENIMIENTO':
        return 'MANTENIMIENTO';
      default:
        return 'NOVEDAD';
    }
  });

  public readonly typeEmoji = computed<string>(() => {
    switch (this.tipo()) {
      case 'RETO':
        return '★';
      case 'EVENTO':
        return '✨';
      case 'MANTENIMIENTO':
        return '🛠️';
      default:
        return '📣';
    }
  });
}
