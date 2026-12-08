"use client";

import { ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import Image from "next/image";
import { useId, useState } from "react";
import type { AdminDictionary } from "@/i18n/admin";
import type { StoredImage } from "@/lib/types";
import { cn, isSampleImage } from "@/lib/utils";
import { Bilingual, TextField } from "./form";
import { ACCEPTED_IMAGE_TYPES, uploadFieldImage } from "./upload";

/**
 * Single image picker bound to a form field. The file is uploaded immediately; the form stores
 * the returned reference (as JSON in a hidden input) together with its bilingual description.
 */
export function ImageField({
  name,
  label,
  help,
  initial,
  folder,
  t,
  aspect = "aspect-[16/10]",
}: {
  name: string;
  label: string;
  help?: string;
  initial: StoredImage | null;
  folder: "collections" | "site";
  t: AdminDictionary["image"];
  aspect?: string;
}) {
  const inputId = useId();
  const [image, setImage] = useState<StoredImage | null>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    const result = await uploadFieldImage(file, folder);
    setBusy(false);
    if (result.ok) setImage(result.data);
    else setError(result.error === "unsupported" ? t.unsupported : result.error === "tooLarge" ? t.tooLarge : t.failed);
  }

  const isSample = isSampleImage(image);
  const reference = image ? JSON.stringify({ url: image.url, key: image.key, width: image.width, height: image.height }) : "";

  return (
    <fieldset className="flex flex-col gap-4">
      <legend className="mb-1.5 text-sm text-ivory/90">{label}</legend>
      <input type="hidden" name={name} value={reference} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,22rem)_1fr]">
        <div className={cn("relative overflow-hidden border border-[#2a251d] bg-ink", aspect)}>
          {image ? (
            <Image src={image.url} alt="" fill sizes="(min-width: 1024px) 22rem, 100vw" quality={70} className="object-cover" />
          ) : (
            <div className="absolute inset-0 grid place-items-center text-xs text-mist">{t.none}</div>
          )}
          {busy ? (
            <div className="absolute inset-0 grid place-items-center bg-ink/70 text-sm text-gold-light">
              <span className="inline-flex items-center gap-2">
                <LoaderCircle className="size-4 animate-spin" aria-hidden />
                {t.uploading}
              </span>
            </div>
          ) : null}
          {isSample ? (
            <span className="absolute start-2 top-2 bg-ink/80 px-2 py-1 text-[11px] text-gold-light">{t.sample}</span>
          ) : null}
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor={inputId} className={cn("admin-btn cursor-pointer", busy && "pointer-events-none opacity-50")}>
              <ImagePlus className="size-4" aria-hidden />
              {image ? t.replace : t.choose}
            </label>
            <input
              id={inputId}
              type="file"
              accept={ACCEPTED_IMAGE_TYPES}
              className="sr-only"
              disabled={busy}
              onChange={(event) => {
                void onFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            {image ? (
              <button type="button" className="admin-btn admin-btn-danger" onClick={() => setImage(null)} disabled={busy}>
                <Trash2 className="size-4" aria-hidden />
                {t.remove}
              </button>
            ) : null}
          </div>
          <p className="text-xs text-mist" role={error ? "alert" : undefined}>
            {error ? <span className="text-danger">{error}</span> : (help ?? t.hint)}
          </p>
          {image ? (
            <Bilingual>
              <TextField name={`${name}AltAr`} label={t.altAr} lang="ar" defaultValue={initial?.altAr} maxLength={300} />
              <TextField name={`${name}AltEn`} label={t.altEn} lang="en" defaultValue={initial?.altEn} maxLength={300} />
            </Bilingual>
          ) : null}
        </div>
      </div>
    </fieldset>
  );
}
