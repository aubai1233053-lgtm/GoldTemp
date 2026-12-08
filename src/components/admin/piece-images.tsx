"use client";

import { ArrowDown, ArrowUp, ImagePlus, LoaderCircle, Star, Trash2 } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { AdminDictionary } from "@/i18n/admin";
import { format } from "@/i18n/format";
import type { Locale } from "@/i18n/config";
import {
  deleteImageAction,
  moveImageAction,
  setPrimaryImageAction,
  updateImageDetailsAction,
} from "@/lib/actions/pieces";
import type { ImageDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { ActionForm, FormStatus, SubmitButton, TextField } from "./form";
import { ACCEPTED_IMAGE_TYPES, uploadPieceImage } from "./upload";

type Dict = Pick<AdminDictionary, "pieces" | "image" | "common">;

function IconSubmit({ label, children, disabled, danger }: { label: string; children: ReactNode; disabled?: boolean; danger?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      aria-label={label}
      title={label}
      disabled={disabled || pending}
      className={cn("admin-icon-btn", danger && "hover:!border-danger hover:!text-danger")}
    >
      {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : children}
    </button>
  );
}

export function PieceImages({ pieceId, images, locale, t }: { pieceId: string; images: ImageDTO[]; locale: Locale; t: Dict }) {
  const router = useRouter();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);

  async function upload(files: File[]) {
    const list = files.filter((f) => f.type.startsWith("image/") || f.type === "");
    if (list.length === 0) return;
    setErrors([]);
    const failed: string[] = [];
    for (let i = 0; i < list.length; i++) {
      setProgress({ done: i, total: list.length });
      const result = await uploadPieceImage(list[i], pieceId);
      if (!result.ok) {
        const reason = result.error === "unsupported" ? t.image.unsupported : result.error === "tooLarge" ? t.image.tooLarge : t.image.failed;
        failed.push(`${list[i].name}: ${reason}`);
      }
    }
    setProgress(null);
    setErrors(failed);
    router.refresh();
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (progress) return;
    void upload(Array.from(event.dataTransfer.files));
  }

  return (
    <div className="flex flex-col gap-6">
      <label
        htmlFor={inputId}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-3 border border-dashed px-6 py-10 text-center transition-colors",
          dragging ? "border-gold bg-gold/5" : "border-[#3a3226] hover:border-gold/70",
          progress && "pointer-events-none opacity-80",
        )}
      >
        {progress ? (
          <LoaderCircle className="size-6 animate-spin text-gold" aria-hidden />
        ) : (
          <ImagePlus className="size-6 text-gold" aria-hidden />
        )}
        <span className="text-sm text-ivory" aria-live="polite">
          {progress ? format(t.pieces.uploading, { done: progress.done + 1, total: progress.total }) : t.pieces.dropHere}
        </span>
        <span className="text-xs text-mist">{t.image.hint}</span>
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          multiple
          accept={ACCEPTED_IMAGE_TYPES}
          className="sr-only"
          disabled={Boolean(progress)}
          onChange={(event) => {
            const files = Array.from(event.target.files ?? []);
            event.target.value = "";
            void upload(files);
          }}
        />
      </label>

      {errors.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 border border-danger/40 bg-danger/5 p-4 text-sm text-danger">
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      ) : null}

      {images.length === 0 ? (
        <p className="text-sm text-mist">{t.pieces.noPhotos}</p>
      ) : (
        <ol className="grid items-start gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {images.map((image, index) => (
            <li key={image.id} className="flex flex-col border border-[#241f18] bg-ink">
              <div className="relative aspect-square overflow-hidden bg-ink-2">
                <Image
                  src={image.url}
                  alt={locale === "ar" ? image.altAr : image.altEn}
                  fill
                  sizes="(min-width: 1280px) 22rem, (min-width: 640px) 45vw, 100vw"
                  quality={70}
                  className="object-cover"
                />
                <span className="absolute start-2 top-2 bg-ink/85 px-2 py-1 text-[11px] tabular-nums text-mist">{index + 1}</span>
                {image.isPrimary ? (
                  <span className="absolute end-2 top-2 inline-flex items-center gap-1 bg-gold px-2 py-1 text-[11px] font-medium text-ink">
                    <Star className="size-3 fill-current" aria-hidden />
                    {t.pieces.primary}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 border-b border-[#241f18] p-3">
                {!image.isPrimary ? (
                  <form action={setPrimaryImageAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <SetPrimaryButton label={t.pieces.makePrimary} />
                  </form>
                ) : null}
                <div className="ms-auto flex items-center gap-2">
                  <form action={moveImageAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <input type="hidden" name="direction" value="up" />
                    <IconSubmit label={t.common.moveUp} disabled={index === 0}>
                      <ArrowUp className="size-4" aria-hidden />
                    </IconSubmit>
                  </form>
                  <form action={moveImageAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <input type="hidden" name="direction" value="down" />
                    <IconSubmit label={t.common.moveDown} disabled={index === images.length - 1}>
                      <ArrowDown className="size-4" aria-hidden />
                    </IconSubmit>
                  </form>
                  <form
                    action={deleteImageAction}
                    onSubmit={(event) => {
                      if (!window.confirm(t.common.confirmDelete)) event.preventDefault();
                    }}
                  >
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="imageId" value={image.id} />
                    <IconSubmit label={t.pieces.deletePhoto} danger>
                      <Trash2 className="size-4" aria-hidden />
                    </IconSubmit>
                  </form>
                </div>
              </div>

              <details className="group/details p-3">
                <summary className="cursor-pointer list-none text-sm text-gold-light marker:hidden hover:text-gold">
                  <span className="inline-flex items-center gap-2">
                    {t.pieces.photoDetails}
                    {!image.altAr && !image.altEn ? <span className="text-xs text-danger/90">•</span> : null}
                  </span>
                </summary>
                <ActionForm action={updateImageDetailsAction} className="mt-4 flex flex-col gap-4">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="imageId" value={image.id} />
                  <div className="grid gap-4">
                    <TextField name="altAr" label={t.pieces.altAr} lang="ar" defaultValue={image.altAr} maxLength={300} />
                    <TextField name="altEn" label={t.pieces.altEn} lang="en" defaultValue={image.altEn} maxLength={300} />
                    <TextField name="captionAr" label={t.pieces.captionAr} lang="ar" defaultValue={image.captionAr} maxLength={500} />
                    <TextField name="captionEn" label={t.pieces.captionEn} lang="en" defaultValue={image.captionEn} maxLength={500} />
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <FormStatus className="me-auto" />
                    <SubmitButton pendingLabel={t.common.saving} variant="default">
                      {t.pieces.saveDetails}
                    </SubmitButton>
                  </div>
                </ActionForm>
              </details>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function SetPrimaryButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className="admin-btn min-h-9 px-3 text-xs">
      {pending ? <LoaderCircle className="size-3.5 animate-spin" aria-hidden /> : <Star className="size-3.5" aria-hidden />}
      {label}
    </button>
  );
}
