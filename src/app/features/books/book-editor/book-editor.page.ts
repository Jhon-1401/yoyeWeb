import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { BooksService } from '../../../core/services/books.service';
import { AuthService } from '../../../core/services/auth.service';
import {
  BookPayload,
  BookStatusItem,
  CategoryItem,
  GuidedStoryBlocks,
} from '../../../core/models/book.model';
import {
  MAX_CHARS_PER_PAGE,
  joinStoryPages,
  paginateStoryText,
} from '../../../core/utils/pagination.util';

export type EditorMode = 'libre' | 'guiado';

@Component({
  selector: 'app-book-editor-page',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './book-editor.page.html',
  styleUrl: './book-editor.page.scss',
})
export class BookEditorPage implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly booksService = inject(BooksService);
  private readonly authService = inject(AuthService);

  public readonly maxCharsPerPage = MAX_CHARS_PER_PAGE;

  public readonly bookId = signal<number | null>(null);
  public readonly isEditMode = computed<boolean>(() => this.bookId() !== null);

  public readonly loading = signal<boolean>(true);
  public readonly saving = signal<boolean>(false);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);
  public readonly coverPreviewError = signal<boolean>(false);

  public readonly categories = signal<CategoryItem[]>([]);
  public readonly statuses = signal<BookStatusItem[]>([]);
  public readonly selectedCategoryIds = signal<number[]>([]);

  public readonly mode = signal<EditorMode>('libre');
  public readonly freeText = signal<string>('');
  public readonly guidedBlocks = signal<GuidedStoryBlocks>({
    inicio: '',
    aventura: '',
    desenlace: '',
  });

  public readonly form = this.fb.nonNullable.group({
    titulo: ['', [Validators.required, Validators.maxLength(180)]],
    autor: [''],
    estado_id: [0, [Validators.required]],
    imagen_portada: [''],
    link_audio: [''],
  });

  /** Texto unificado del cuento (sea en Modo Libre o compuesto desde Modo Guiado) */
  public readonly composedText = computed<string>(() => {
    if (this.mode() === 'libre') {
      return this.freeText();
    }

    const blocks = this.guidedBlocks();
    return [blocks.inicio.trim(), blocks.aventura.trim(), blocks.desenlace.trim()]
      .filter(Boolean)
      .join('\n\n');
  });

  /** Paginación en vivo replicando el máximo de 350 caracteres por página de yoyeBack */
  public readonly previewPages = computed<string[]>(() =>
    paginateStoryText(this.composedText(), MAX_CHARS_PER_PAGE),
  );

  public readonly totalChars = computed<number>(() => this.composedText().trim().length);

  public readonly totalWords = computed<number>(() => {
    const text = this.composedText().trim();
    return text ? text.split(/\s+/).length : 0;
  });

  public async ngOnInit(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.form.controls.imagen_portada.valueChanges.subscribe(() => {
      this.coverPreviewError.set(false);
    });

    try {
      const idParam = this.route.snapshot.paramMap.get('id');
      const parsedId = idParam ? Number(idParam) : null;
      if (parsedId && !Number.isNaN(parsedId)) {
        this.bookId.set(parsedId);
      }

      const [categories, statuses] = await Promise.all([
        this.booksService.getCategories(),
        this.booksService.getStatuses(),
      ]);

      this.categories.set(categories);
      this.statuses.set(statuses);

      if (this.bookId() !== null) {
        await this.loadExistingBook(this.bookId()!);
      } else {
        const draftStatus =
          statuses.find((s) => s.codigo.toUpperCase() === 'BORRADOR') ?? statuses[0];
        this.form.patchValue({
          autor: this.authService.currentUser()?.nombre_usuario ?? '',
          estado_id: draftStatus?.id ?? 0,
        });
      }
    } catch (error) {
      console.error('Error al inicializar el editor:', error);
      this.errorMessage.set('No se pudieron cargar los datos iniciales del editor.');
    } finally {
      this.loading.set(false);
    }
  }

  private async loadExistingBook(id: number): Promise<void> {
    const book = await this.booksService.getBookById(id);
    const fullText = joinStoryPages(book.paginas);

    this.form.patchValue({
      titulo: book.titulo ?? '',
      autor: book.autor ?? '',
      estado_id: book.estado_id ?? this.statuses()[0]?.id ?? 0,
      imagen_portada: book.imagen_portada ?? '',
      link_audio: book.link_audio ?? '',
    });

    const catIds = (book.categorias ?? [])
      .map((cat) => (typeof cat === 'object' && cat ? cat.id : NaN))
      .filter((cid): cid is number => Number.isFinite(cid));
    this.selectedCategoryIds.set(catIds);
    this.freeText.set(fullText);
    this.guidedBlocks.set(this.splitTextIntoGuidedBlocks(fullText));
  }

  public clearOptionalField(fieldName: 'imagen_portada' | 'link_audio'): void {
    this.form.controls[fieldName].setValue('');
    if (fieldName === 'imagen_portada') {
      this.coverPreviewError.set(false);
    }
  }

  public onCoverPreviewError(): void {
    this.coverPreviewError.set(true);
  }

  public switchMode(nextMode: EditorMode): void {
    if (this.mode() === nextMode) {
      return;
    }

    if (nextMode === 'libre') {
      this.freeText.set(this.composedText());
    } else {
      const current = this.freeText();
      if (current.trim()) {
        this.guidedBlocks.set(this.splitTextIntoGuidedBlocks(current));
      }
    }

    this.mode.set(nextMode);
  }

  public onFreeTextInput(event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.freeText.set(target.value);
  }

  public onGuidedBlockInput(block: keyof GuidedStoryBlocks, event: Event): void {
    const target = event.target as HTMLTextAreaElement;
    this.guidedBlocks.update((current) => ({
      ...current,
      [block]: target.value,
    }));
  }

  public isCategorySelected(categoryId: number): boolean {
    return this.selectedCategoryIds().includes(categoryId);
  }

  public toggleCategory(categoryId: number): void {
    this.selectedCategoryIds.update((ids) =>
      ids.includes(categoryId) ? ids.filter((id) => id !== categoryId) : [...ids, categoryId],
    );
  }

  public async onSave(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.errorMessage.set('El título y el estado del cuento son obligatorios.');
      return;
    }

    const texto = this.composedText().trim();
    if (!texto) {
      this.errorMessage.set('Escribe el contenido del cuento antes de guardar.');
      return;
    }

    this.saving.set(true);

    try {
      const raw = this.form.getRawValue();
      const trimmedCover = raw.imagen_portada.trim();
      const trimmedAudio = raw.link_audio.trim();

      const payload: BookPayload = {
        titulo: raw.titulo.trim(),
        texto,
        autor: raw.autor.trim() || undefined,
        // En edición enviamos `null` explícito cuando se deja vacío para guardar NULL en BD
        imagen_portada: trimmedCover ? trimmedCover : null,
        link_audio: trimmedAudio ? trimmedAudio : null,
        estado_id: Number(raw.estado_id) || undefined,
        categoria_ids: this.selectedCategoryIds(),
      };

      if (this.isEditMode() && this.bookId() !== null) {
        const res = await this.booksService.updateBook(this.bookId()!, payload);
        this.successMessage.set(
          res.message || 'Cuento actualizado y re-paginado correctamente.',
        );
      } else {
        const res = await this.booksService.createBook(payload);
        this.successMessage.set(res.message || 'Cuento creado correctamente.');
        if (res.libro?.id) {
          this.bookId.set(res.libro.id);
          await this.router.navigate(['/cuentos', res.libro.id, 'editar'], { replaceUrl: true });
        }
      }
    } catch (error: unknown) {
      this.errorMessage.set(this.extractSaveError(error));
    } finally {
      this.saving.set(false);
    }
  }

  private splitTextIntoGuidedBlocks(text: string): GuidedStoryBlocks {
    const paragraphs = text
      .replace(/\r\n/g, '\n')
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean);

    if (paragraphs.length === 0) {
      return { inicio: '', aventura: '', desenlace: '' };
    }
    if (paragraphs.length === 1) {
      return { inicio: paragraphs[0], aventura: '', desenlace: '' };
    }
    if (paragraphs.length === 2) {
      return { inicio: paragraphs[0], aventura: paragraphs[1], desenlace: '' };
    }

    return {
      inicio: paragraphs[0],
      aventura: paragraphs.slice(1, -1).join('\n\n'),
      desenlace: paragraphs[paragraphs.length - 1],
    };
  }

  private extractSaveError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string; error?: string } | string | null;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body === 'object') {
        return body.message || body.error || 'Error al guardar el cuento en el servidor.';
      }
    }
    return 'No se pudo guardar el cuento. Verifica la conexión con yoyeBack.';
  }
}
