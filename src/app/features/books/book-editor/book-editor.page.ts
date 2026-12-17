import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { BooksService, MediaPortadaItem } from '../../../core/services/books.service';
import { AuthService } from '../../../core/services/auth.service';
import { PodiosAdminService, TemporadaAdminItem } from '../../../core/services/podios-admin.service';
import {
  BookItem,
  BookPayload,
  BookStatusItem,
  CategoryItem,
  GuidedStoryBlocks,
} from '../../../core/models/book.model';
import {
  GENERIC_COVERS,
  getGenericCoverLabel,
  resolveCoverUrl,
} from '../../../core/utils/cover.util';
import {
  MAX_CHARS_PER_PAGE,
  joinStoryPages,
  paginateStoryText,
} from '../../../core/utils/pagination.util';

export type EditorMode = 'libre' | 'guiado';

const MAX_COVER_BYTES = 2 * 1024 * 1024;
const MAX_AUDIO_BYTES = 20 * 1024 * 1024;

@Component({
  selector: 'app-book-editor-page',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, RouterLink],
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
  private readonly podiosAdmin = inject(PodiosAdminService);
  public readonly temporadasEscritura = signal<TemporadaAdminItem[]>([]);
  public selectedTemporadaId: number | null = null;
  public aprobadoParaPodio = true;
  public notaRevisor = '';
  public readonly moderating = signal(false);

  public async moderarLibro(accion: 'APROBAR' | 'CAMBIOS'): Promise<void> {
    const id = this.bookId();
    if (id === null) return;
    this.moderating.set(true);
    try {
      await this.podiosAdmin.moderarLibro(id, {
        accion,
        aprobado_para_podio: this.aprobadoParaPodio,
        nota_revisor: this.notaRevisor.trim() || null,
        temporada_id: this.selectedTemporadaId,
      });
      await this.loadExistingBook(id);
    } finally {
      this.moderating.set(false);
    }
  }

  public readonly isEditMode = computed<boolean>(() => this.bookId() !== null);

  public readonly loading = signal<boolean>(true);
  public readonly saving = signal<boolean>(false);
  public readonly errorMessage = signal<string | null>(null);
  public readonly successMessage = signal<string | null>(null);
  public readonly coverPreviewError = signal<boolean>(false);

  /** Portadas genéricas y modal compacta 3×2 */
  public readonly genericCovers = GENERIC_COVERS;
  public readonly showCoverPicker = signal<boolean>(false);
  public readonly pendingGenericCover = signal<string | null>(null);
  public readonly galleryModalOpen = signal<boolean>(false);
  public readonly galleryLoading = signal<boolean>(false);
  public readonly galleryError = signal<string>('');
  public readonly galleryItems = signal<MediaPortadaItem[]>([]);
  public readonly gallerySearch = signal<string>('');
  public readonly filteredGalleryItems = computed(() => {
    const q = this.gallerySearch().trim().toLowerCase();
    const items = this.galleryItems();
    if (!q) return items;
    return items.filter(
      (item) =>
        (item.libro_ejemplo ?? '').toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q),
    );
  });
  public readonly uploadingCover = signal<boolean>(false);
  public readonly uploadingAudio = signal<boolean>(false);
  public readonly removingCover = signal<boolean>(false);
  public readonly removingAudio = signal<boolean>(false);
  public readonly coverProcessing = computed<boolean>(
    () => this.uploadingCover() || this.removingCover(),
  );
  public readonly audioProcessing = computed<boolean>(
    () => this.uploadingAudio() || this.removingAudio(),
  );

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
    imagen_portada_generica: [''],
    link_audio: [''],
  });

  /** Snapshot reactivo del formulario para previsualizar portada y audio. */
  private readonly formValue = toSignal(
    this.form.valueChanges.pipe(startWith(this.form.getRawValue())),
    { initialValue: this.form.getRawValue() },
  );

  public readonly coverSrc = computed<string | null>(() => {
    const value = this.formValue();
    return resolveCoverUrl(value.imagen_portada, value.imagen_portada_generica);
  });

  public readonly genericCoverLabel = computed<string>(() => {
    const value = this.formValue();
    return value.imagen_portada_generica
      ? getGenericCoverLabel(value.imagen_portada_generica)
      : '';
  });

  public readonly audioSrc = computed<string | null>(() => {
    const value = (this.formValue().link_audio ?? '').trim();
    return value ? value : null;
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
        try {
          const res = await this.podiosAdmin.getAdminTemporadas();
          this.temporadasEscritura.set(
            (res?.temporadas ?? []).filter((t) => t.tipo === 'ESCRITURA' && t.estado === 'ACTIVA'),
          );
        } catch {
          // Ignorar si no hay temporadas
        }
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
      imagen_portada_generica: book.imagen_portada_generica ?? '',
      link_audio: book.link_audio ?? '',
    });
    this.coverPreviewError.set(false);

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

  // ============================================================
  // Portadas genéricas (modal compacta 3×2) + subida de archivos
  // ============================================================

  public openCoverPicker(): void {
    this.pendingGenericCover.set(this.form.controls.imagen_portada_generica.value.trim() || null);
    this.showCoverPicker.set(true);
  }

  public closeCoverPicker(): void {
    this.showCoverPicker.set(false);
  }

  public openGalleryModal(): void {
    this.galleryModalOpen.set(true);
    if (this.galleryItems().length === 0) {
      void this.loadGalleryPortadas();
    }
  }

  public closeGalleryModal(): void {
    this.galleryModalOpen.set(false);
  }

  public async loadGalleryPortadas(): Promise<void> {
    this.galleryLoading.set(true);
    this.galleryError.set('');
    try {
      const items = await this.booksService.getPortadasGaleria();
      this.galleryItems.set(items);
    } catch {
      this.galleryError.set('No se pudo cargar la galería de portadas.');
    } finally {
      this.galleryLoading.set(false);
    }
  }

  public selectGalleryPortada(item: MediaPortadaItem, fileInput?: HTMLInputElement): void {
    this.form.patchValue({
      imagen_portada: item.url,
      imagen_portada_generica: '',
    });
    this.coverPreviewError.set(false);
    if (fileInput) {
      fileInput.value = '';
    }
    this.galleryModalOpen.set(false);
  }

  public selectPendingGenericCover(file: string): void {
    this.pendingGenericCover.set(file);
  }

  public isPendingCover(file: string): boolean {
    return this.pendingGenericCover() === file;
  }

  public confirmGenericCover(): void {
    const file = this.pendingGenericCover();
    if (!file) {
      this.showCoverPicker.set(false);
      return;
    }
    this.form.patchValue({ imagen_portada: '', imagen_portada_generica: file });
    this.coverPreviewError.set(false);
    this.showCoverPicker.set(false);
    this.successMessage.set(
      'Portada genérica seleccionada. Recuerda guardar el cuento para confirmarla.',
    );
  }

  public async clearCover(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const currentUrl = this.form.controls.imagen_portada.value.trim();
    const id = this.bookId();

    if (currentUrl && id !== null) {
      this.removingCover.set(true);
      try {
        await this.booksService.deleteCover(id);
      } catch (error) {
        this.errorMessage.set(this.extractMediaError(error));
        return;
      } finally {
        this.removingCover.set(false);
      }
    }

    this.form.patchValue({ imagen_portada: '', imagen_portada_generica: '' });
    this.coverPreviewError.set(false);
    this.successMessage.set('Portada quitada. Guarda el cuento para confirmar el cambio.');
  }

  public async onCoverFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    if (!/^image\/(jpeg|png|webp)$/i.test(file.type)) {
      this.errorMessage.set('La portada debe ser una imagen JPG, PNG o WebP.');
      return;
    }
    if (file.size > MAX_COVER_BYTES) {
      this.errorMessage.set('La imagen supera el máximo permitido de 2 MB.');
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.uploadingCover.set(true);

    try {
      const id = await this.ensureBookForMedia();
      if (id === null) {
        return;
      }
      const response = await this.booksService.uploadCover(id, file);
      const uploadedUrl = response.imagen_portada ?? response.libro?.imagen_portada ?? '';
      this.form.patchValue({ imagen_portada: uploadedUrl, imagen_portada_generica: '' });
      this.coverPreviewError.set(false);
      this.successMessage.set(response.message || 'Portada subida correctamente.');
    } catch (error) {
      this.errorMessage.set(this.extractMediaError(error));
    } finally {
      this.uploadingCover.set(false);
    }
  }

  public async onAudioFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) {
      return;
    }

    if (!/^audio\//i.test(file.type) && !/\.(mp3|m4a|aac|ogg|wav)$/i.test(file.name)) {
      this.errorMessage.set('El audio debe ser MP3, M4A, AAC, OGG o WAV.');
      return;
    }
    if (file.size > MAX_AUDIO_BYTES) {
      this.errorMessage.set('El audio supera el máximo permitido de 20 MB.');
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.uploadingAudio.set(true);

    try {
      const id = await this.ensureBookForMedia();
      if (id === null) {
        return;
      }
      const response = await this.booksService.uploadAudio(id, file);
      const audioUrl = response.link_audio ?? response.libro?.link_audio ?? '';
      this.form.patchValue({ link_audio: audioUrl });
      this.successMessage.set(response.message || 'Narración cargada correctamente.');
    } catch (error) {
      this.errorMessage.set(this.extractMediaError(error));
    } finally {
      this.uploadingAudio.set(false);
    }
  }

  public async clearAudio(): Promise<void> {
    this.errorMessage.set(null);
    this.successMessage.set(null);

    const currentUrl = this.form.controls.link_audio.value.trim();
    const id = this.bookId();

    if (currentUrl && id !== null) {
      this.removingAudio.set(true);
      try {
        await this.booksService.deleteAudio(id);
      } catch (error) {
        this.errorMessage.set(this.extractMediaError(error));
        return;
      } finally {
        this.removingAudio.set(false);
      }
    }

    this.form.patchValue({ link_audio: '' });
    this.successMessage.set('Narración quitada. Guarda el cuento para confirmar el cambio.');
  }

  /**
   * Si el libro aún no existe, crea el borrador automáticamente para poder
   * encadenar `POST /libros/:id/portada` o `POST /libros/:id/audio`.
   */
  private async ensureBookForMedia(): Promise<number | null> {
    if (this.bookId() !== null) {
      return this.bookId();
    }

    if (!this.form.controls.titulo.value.trim()) {
      this.form.controls.titulo.setValue('Cuento sin título');
    }

    const raw = this.form.getRawValue();
    const payload: BookPayload = {
      titulo: raw.titulo.trim(),
      texto: this.composedText().trim() || 'Borrador en preparación.',
      autor: raw.autor.trim() || undefined,
      imagen_portada: raw.imagen_portada.trim() || null,
      imagen_portada_generica: raw.imagen_portada_generica.trim() || null,
      link_audio: raw.link_audio.trim() || null,
      estado_id: Number(raw.estado_id) || undefined,
      categoria_ids: this.selectedCategoryIds(),
    };

    const response = await this.booksService.createBook(payload);
    const newId = response.libro?.id ?? null;
    if (newId === null) {
      throw new Error('No se pudo crear el borrador del cuento.');
    }

    this.bookId.set(newId);
    this.successMessage.set('Borrador creado automáticamente para adjuntar el archivo.');
    return newId;
  }

  private extractMediaError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const body = error.error as { message?: string; error?: string } | string | null;
      if (typeof body === 'string' && body.trim()) {
        return body;
      }
      if (body && typeof body === 'object' && (body.message || body.error)) {
        return body.message || body.error!;
      }
      if (error.status === 503) {
        return 'El almacenamiento de archivos no está disponible. Revisa la configuración de Supabase en yoyeBack.';
      }
      if (error.status === 413) {
        return 'El archivo supera el tamaño máximo permitido por el servidor.';
      }
    }
    return 'No se pudo procesar el archivo multimedia. Verifica tu conexión e inténtalo de nuevo.';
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
      const trimmedGeneric = raw.imagen_portada_generica.trim();
      const trimmedAudio = raw.link_audio.trim();

      const payload: BookPayload = {
        titulo: raw.titulo.trim(),
        texto,
        autor: raw.autor.trim() || undefined,
        // Si hay portada genérica, el backend limpia `imagen_portada` (NULL).
        imagen_portada: trimmedCover ? trimmedCover : null,
        imagen_portada_generica: trimmedGeneric ? trimmedGeneric : null,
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
