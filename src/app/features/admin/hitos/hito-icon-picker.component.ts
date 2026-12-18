import { CommonModule } from '@angular/common';
import {
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  computed,
  inject,
  input,
  model,
  signal,
} from '@angular/core';

export interface HitoIconOption {
  value: string;
  label: string;
}

export const HITO_ICON_OPTIONS: HitoIconOption[] = [
  { value: 'book-outline', label: 'Libro' },
  { value: 'flame-outline', label: 'Llama / Racha' },
  { value: 'create-outline', label: 'Lápiz / Escritura' },
  { value: 'trophy-outline', label: 'Trofeo' },
  { value: 'star-outline', label: 'Estrella' },
  { value: 'ribbon-outline', label: 'Medalla / Cinta' },
  { value: 'sparkles-outline', label: 'Destellos / Magia' },
];

export function getHitoIconLabel(value: string | null | undefined): string {
  const key = (value ?? '').trim() || 'book-outline';
  return HITO_ICON_OPTIONS.find((o) => o.value === key)?.label ?? 'Libro';
}

@Component({
  selector: 'app-hito-icon-svg',
  standalone: true,
  imports: [CommonModule],
  template: `
    @switch (normalizedIcon()) {
      @case ('flame-outline') {
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path
            d="M112 320c0-93 124-165 96-272 66 0 164 97 164 218 0 88-60 162-136 162-70 0-124-48-124-108z"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
          <path
            d="M280 426c34-18 52-52 52-90 0-42-34-80-64-104 4 46-32 76-52 104-14 20-16 48 0 70 16 20 42 28 64 20z"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="30"
          />
        </svg>
      }
      @case ('create-outline') {
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path
            d="M384 224v184a40 40 0 0 1-40 40H104a40 40 0 0 1-40-40V168a40 40 0 0 1 40-40h167.48"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
          <path
            d="M459.94 53.25a16.06 16.06 0 0 0-23.22-.56L424.35 65a8 8 0 0 0 0 11.31l11.34 11.32a8 8 0 0 0 11.34 0l12.06-12c6.1-6.09 6.67-16.01.85-22.38zM399.34 90L218.82 270.2a9 9 0 0 0-2.31 3.93L208.16 299a3.91 3.91 0 0 0 4.86 4.86l24.85-8.35a9 9 0 0 0 3.93-2.31L422 112.66a9 9 0 0 0 0-12.66l-9.95-10a9 9 0 0 0-12.71 0z"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="30"
          />
        </svg>
      }
      @case ('trophy-outline') {
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path
            d="M176 464h160M256 464V336"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
          <path
            d="M384 224c0-50.64-.08-134.63-.12-160a16 16 0 0 0-16-16l-223.79.26a16 16 0 0 0-16 15.95c0 30.58-.13 129.17-.13 159.79 0 64.28 83 112 128 112S384 288.28 384 224z"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
          <path
            d="M128 96H48v16c0 55.22 33.55 112 80 112M384 96h80v16c0 55.22-33.55 112-80 112"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
        </svg>
      }
      @case ('star-outline') {
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path
            d="M480 208H308L256 48l-52 160H32l140 96-54 160 138-100 138 100-54-160z"
            fill="none"
            stroke="currentColor"
            stroke-linejoin="round"
            stroke-width="34"
          />
        </svg>
      }
      @case ('ribbon-outline') {
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <circle
            cx="256"
            cy="160"
            r="128"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
          <path
            d="M143.65 227.82L48 400l86.86-.42a16 16 0 0 1 13.82 7.8L192 480l88.33-194.32M366.54 224L464 400l-86.86-.42a16 16 0 0 0-13.82 7.8L320 480l-64-140.8"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
        </svg>
      }
      @case ('sparkles-outline') {
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path
            d="M259.92 262.91L216.4 149.77a9 9 0 0 0-16.8 0l-43.52 113.14a9 9 0 0 1-5.17 5.17L37.77 311.6a9 9 0 0 0 0 16.8l113.14 43.52a9 9 0 0 1 5.17 5.17l43.52 113.14a9 9 0 0 0 16.8 0l43.52-113.14a9 9 0 0 1 5.17-5.17l113.14-43.52a9 9 0 0 0 0-16.8l-113.14-43.52a9 9 0 0 1-5.17-5.17z"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="32"
          />
          <path
            d="M108 68l-20 52-52 20 52 20 20 52 20-52 52-20-52-20-20-52zM426.67 117.33L400 48l-26.67 69.33L304 144l69.33 26.67L400 240l26.67-69.33L496 144l-69.33-26.67z"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="28"
          />
        </svg>
      }
      @default {
        <svg viewBox="0 0 512 512" aria-hidden="true">
          <path
            d="M256 160c16-63.16 76.43-95.41 208-96a15.94 15.94 0 0 1 16 16v288a16 16 0 0 1-16 16c-128 0-177.45 25.81-208 64-30.37-38-80-64-208-64-9.88 0-16-8.05-16-17.93V80a15.94 15.94 0 0 1 16-16c131.57.59 192 32.84 208 96z"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
          <path
            d="M256 160v288"
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="34"
          />
        </svg>
      }
    }
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px;
      height: 18px;
      flex-shrink: 0;
    }
    svg {
      width: 100%;
      height: 100%;
      display: block;
    }
  `],
})
export class HitoIconSvgComponent {
  public readonly icon = input<string | null | undefined>('book-outline');

  public readonly normalizedIcon = computed<string>(() => {
    const val = (this.icon() ?? '').trim();
    return HITO_ICON_OPTIONS.some((o) => o.value === val) ? val : 'book-outline';
  });
}

@Component({
  selector: 'app-hito-icon-picker',
  standalone: true,
  imports: [CommonModule, HitoIconSvgComponent],
  template: `
    <div class="icon-picker">
      <button
        type="button"
        class="picker-trigger"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="listbox"
        (click)="toggleOpen()"
      >
        <span class="trigger-left">
          <span class="icon-badge">
            <app-hito-icon-svg [icon]="value()" />
          </span>
          <span class="trigger-label">{{ selectedLabel() }}</span>
        </span>
        <span class="chevron" [class.open]="isOpen()" aria-hidden="true">▾</span>
      </button>

      @if (isOpen()) {
        <div class="picker-menu" role="listbox" aria-label="Selector de ícono">
          @for (opt of options; track opt.value) {
            <button
              type="button"
              role="option"
              class="picker-option"
              [class.selected]="opt.value === value()"
              [attr.aria-selected]="opt.value === value()"
              (click)="selectOption(opt.value)"
            >
              <span class="option-left">
                <span class="icon-badge">
                  <app-hito-icon-svg [icon]="opt.value" />
                </span>
                <span>{{ opt.label }}</span>
              </span>
              @if (opt.value === value()) {
                <span class="selected-check" aria-hidden="true">✓</span>
              }
            </button>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .icon-picker {
      position: relative;
      width: 100%;
    }
    .picker-trigger {
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      background: #14172e;
      border: 1px solid rgba(255, 244, 224, 0.16);
      border-radius: 10px;
      padding: 7px 11px;
      color: #fff4e0;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      text-align: left;
    }
    .picker-trigger:focus-visible {
      outline: none;
      border-color: #4169e1;
      box-shadow: 0 0 0 3px rgba(65, 105, 225, 0.24);
    }
    .trigger-left,
    .option-left {
      display: inline-flex;
      align-items: center;
      gap: 9px;
      min-width: 0;
    }
    .trigger-label {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .icon-badge {
      width: 26px;
      height: 26px;
      border-radius: 8px;
      background: rgba(65, 105, 225, 0.22);
      border: 1px solid rgba(143, 166, 255, 0.28);
      color: #ffc24b;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .chevron {
      font-size: 12px;
      color: #c8cbe6;
      transition: transform 0.16s ease;
    }
    .chevron.open {
      transform: rotate(180deg);
    }
    .picker-menu {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      right: 0;
      z-index: 150;
      background: #12152b;
      border: 1px solid rgba(255, 244, 224, 0.2);
      border-radius: 12px;
      padding: 6px;
      display: flex;
      flex-direction: column;
      gap: 3px;
      max-height: 250px;
      overflow-y: auto;
      box-shadow: 0 14px 32px rgba(4, 6, 18, 0.72);
    }
    .picker-option {
      width: 100%;
      border: none;
      background: transparent;
      color: #e4e7fa;
      border-radius: 9px;
      padding: 7px 9px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      text-align: left;
    }
    .picker-option:hover {
      background: rgba(255, 244, 224, 0.08);
    }
    .picker-option.selected {
      background: rgba(65, 105, 225, 0.28);
      color: #fff4e0;
    }
    .selected-check {
      color: #ffc24b;
      font-weight: 900;
      font-size: 13px;
    }
  `],
})
export class HitoIconPickerComponent implements OnInit, OnDestroy {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  public readonly value = model<string>('book-outline');
  public readonly isOpen = signal<boolean>(false);
  public readonly options = HITO_ICON_OPTIONS;

  public readonly selectedLabel = computed<string>(() => getHitoIconLabel(this.value()));

  private readonly onDocumentClickCapture = (event: MouseEvent): void => {
    if (!this.isOpen()) {
      return;
    }
    const target = event.target as Node | null;
    if (target && !this.hostRef.nativeElement.contains(target)) {
      this.isOpen.set(false);
    }
  };

  public ngOnInit(): void {
    if (typeof document !== 'undefined') {
      document.addEventListener('click', this.onDocumentClickCapture, true);
    }
  }

  public ngOnDestroy(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('click', this.onDocumentClickCapture, true);
    }
  }

  @HostListener('document:keydown.escape', ['$event'])
  public onEscape(event: Event): void {
    if (!this.isOpen()) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    this.isOpen.set(false);
  }

  public toggleOpen(): void {
    this.isOpen.update((open) => !open);
  }

  public selectOption(iconValue: string): void {
    this.value.set(iconValue);
    this.isOpen.set(false);
  }
}
