import type { AdminDictionary } from "@/i18n/admin";
import type { Locale } from "@/i18n/config";
import { saveCollectionAction } from "@/lib/actions/collections";
import type { AdminCollection } from "@/lib/data/admin";
import { ActionForm, Bilingual, FormActions, Section, SubmitButton, TextField, Toggle } from "./form";
import { ImageField } from "./image-field";

export function CollectionForm({ locale, a, collection }: { locale: Locale; a: AdminDictionary; collection: AdminCollection | null }) {
  const t = a.collections;
  return (
    <ActionForm action={saveCollectionAction} className="flex flex-col gap-6">
      <input type="hidden" name="locale" value={locale} />
      {collection ? <input type="hidden" name="id" value={collection.id} /> : null}

      <Section title={a.pieces.basics} description={a.common.unsavedHint}>
        <Bilingual>
          <TextField name="nameAr" label={t.nameAr} lang="ar" defaultValue={collection?.nameAr} required maxLength={120} />
          <TextField name="nameEn" label={t.nameEn} lang="en" defaultValue={collection?.nameEn} required maxLength={120} />
        </Bilingual>
        <Bilingual>
          <TextField name="descriptionAr" label={t.descriptionAr} lang="ar" defaultValue={collection?.descriptionAr} multiline rows={4} maxLength={1500} />
          <TextField name="descriptionEn" label={t.descriptionEn} lang="en" defaultValue={collection?.descriptionEn} multiline rows={4} maxLength={1500} />
        </Bilingual>
        <Bilingual>
          <TextField
            name="slug"
            label={t.slug}
            lang="en"
            defaultValue={collection?.slug}
            help={a.pieces.slugHelp}
            maxLength={100}
            pattern="[a-z0-9]+(-[a-z0-9]+)*"
            hint={a.common.optional}
          />
          <TextField name="sortOrder" label={a.pieces.sortOrder} type="number" defaultValue={collection?.sortOrder ?? ""} help={a.pieces.sortHelp} min={0} max={99999} />
        </Bilingual>
      </Section>

      <Section title={t.cover} description={t.coverHelp}>
        <ImageField name="coverImage" label={t.cover} initial={collection?.cover ?? null} folder="collections" t={a.image} aspect="aspect-[4/5]" />
      </Section>

      <Section title={a.pieces.publishing}>
        <Toggle name="isPublished" label={t.publish} defaultChecked={collection ? collection.isPublished : true} />
        <Toggle name="isFeatured" label={t.feature} defaultChecked={collection ? collection.isFeatured : true} />
      </Section>

      <FormActions>
        <SubmitButton pendingLabel={a.common.saving}>{collection ? a.common.save : a.common.create}</SubmitButton>
      </FormActions>
    </ActionForm>
  );
}
