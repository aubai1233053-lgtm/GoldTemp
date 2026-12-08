import type { AdminDictionary } from "@/i18n/admin";
import type { Locale } from "@/i18n/config";
import { savePieceAction } from "@/lib/actions/pieces";
import type { AdminCollection, AdminPiece } from "@/lib/data/admin";
import { ActionForm, Bilingual, FormActions, Section, SelectField, SubmitButton, TextField, Toggle } from "./form";

const KARATS = [24, 22, 21, 18, 14, 12, 10, 9];

export function PieceForm({
  locale,
  a,
  piece,
  collections,
  defaultCollectionId,
}: {
  locale: Locale;
  a: AdminDictionary;
  piece: AdminPiece | null;
  collections: AdminCollection[];
  defaultCollectionId?: string;
}) {
  const t = a.pieces;
  const isAr = locale === "ar";
  const karatOptions = [
    { value: "", label: t.karatNone },
    ...KARATS.map((k) => ({ value: String(k), label: isAr ? `عيار ${k}` : `${k}K` })),
  ];
  // Keep an unusual stored value selectable.
  if (piece?.goldKarat && !KARATS.includes(piece.goldKarat)) {
    karatOptions.push({ value: String(piece.goldKarat), label: isAr ? `عيار ${piece.goldKarat}` : `${piece.goldKarat}K` });
  }

  return (
    <ActionForm action={savePieceAction} className="flex flex-col gap-6">
      <input type="hidden" name="locale" value={locale} />
      {piece ? <input type="hidden" name="id" value={piece.id} /> : null}

      <Section title={t.basics} description={a.common.unsavedHint}>
        <Bilingual>
          <TextField name="titleAr" label={t.titleAr} lang="ar" defaultValue={piece?.titleAr} required maxLength={200} />
          <TextField name="titleEn" label={t.titleEn} lang="en" defaultValue={piece?.titleEn} required maxLength={200} />
        </Bilingual>
        <Bilingual>
          <TextField name="descriptionAr" label={t.descriptionAr} lang="ar" defaultValue={piece?.descriptionAr} multiline rows={6} maxLength={4000} />
          <TextField name="descriptionEn" label={t.descriptionEn} lang="en" defaultValue={piece?.descriptionEn} multiline rows={6} maxLength={4000} />
        </Bilingual>
        <Bilingual>
          <SelectField
            name="collectionId"
            label={t.collection}
            defaultValue={piece ? (piece.collectionId ?? "") : (defaultCollectionId ?? collections[0]?.id ?? "")}
            options={[
              ...collections.map((c) => ({ value: c.id, label: isAr ? c.nameAr : c.nameEn })),
              { value: "", label: t.noCollection },
            ]}
            help={t.noCollectionWarning}
          />
          <TextField
            name="slug"
            label={t.slug}
            lang="en"
            defaultValue={piece?.slug}
            help={t.slugHelp}
            maxLength={100}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            hint={a.common.optional}
          />
        </Bilingual>
      </Section>

      <Section title={t.detailsTitle} description={t.detailsHelp}>
        <div className="grid gap-5 sm:grid-cols-3">
          <TextField name="referenceNumber" label={t.reference} lang="en" defaultValue={piece?.referenceNumber} maxLength={60} hint={a.common.optional} />
          <SelectField name="goldKarat" label={t.karat} defaultValue={piece?.goldKarat ? String(piece.goldKarat) : ""} options={karatOptions} />
          <TextField
            name="weightGrams"
            label={t.weight}
            lang="en"
            inputMode="decimal"
            defaultValue={piece?.weightGrams}
            maxLength={12}
            hint={a.common.optional}
          />
        </div>
      </Section>

      <Section title={t.publishing}>
        <div className="grid gap-5 sm:grid-cols-[1fr_12rem]">
          <div className="flex flex-col gap-4">
            <Toggle name="isPublished" label={t.publish} defaultChecked={piece ? piece.isPublished : true} help={piece && piece.images.length === 0 ? t.noPhotos : undefined} />
            <Toggle name="isFeatured" label={t.feature} defaultChecked={piece?.isFeatured ?? false} />
          </div>
          <TextField name="sortOrder" label={t.sortOrder} type="number" defaultValue={piece?.sortOrder ?? 0} help={t.sortHelp} min={0} max={99999} />
        </div>
      </Section>

      <FormActions>
        <SubmitButton pendingLabel={a.common.saving}>{piece ? a.common.save : a.common.create}</SubmitButton>
      </FormActions>
    </ActionForm>
  );
}
