import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ActionForm, Bilingual, FormActions, Section, SubmitButton, TextField, Toggle } from "@/components/admin/form";
import { ImageField } from "@/components/admin/image-field";
import { AdminPageHeader } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { saveFeaturedAction, saveHomepageAction } from "@/lib/actions/site";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminCollections, getAdminPieces, getAdminSettings } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/homepage">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").homepage.title };
}

export default async function HomepageEditor({ params }: PageProps<"/[locale]/admin/homepage">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const t = a.homepage;
  const [s, collections, pieces] = await Promise.all([getAdminSettings(), getAdminCollections(), getAdminPieces()]);
  const isAr = locale === "ar";
  const textSection = (key: "intro" | "editorial" | "store", title: string) => (
    <Section title={title} description={t.paragraphsHelp}>
      <Bilingual>
        <TextField name={`${key}TitleAr`} label={t.titleAr} lang="ar" defaultValue={s[`${key}TitleAr`]} maxLength={200} />
        <TextField name={`${key}TitleEn`} label={t.titleEn} lang="en" defaultValue={s[`${key}TitleEn`]} maxLength={200} />
      </Bilingual>
      <Bilingual>
        <TextField name={`${key}TextAr`} label={t.textAr} lang="ar" defaultValue={s[`${key}TextAr`]} multiline rows={6} maxLength={3000} />
        <TextField name={`${key}TextEn`} label={t.textEn} lang="en" defaultValue={s[`${key}TextEn`]} multiline rows={6} maxLength={3000} />
      </Bilingual>
      <ImageField name={`${key}Image`} label={t.image} initial={s[`${key}Image`]} folder="site" t={a.image} />
    </Section>
  );

  return (
    <>
      <AdminPageHeader title={t.title} description={t.intro} />

      <ActionForm action={saveHomepageAction} className="flex flex-col gap-6">
        <input type="hidden" name="locale" value={locale} />

        <Section title={t.announcement}>
          <Bilingual>
            <TextField name="announcementAr" label={t.announcementAr} lang="ar" defaultValue={s.announcementAr} maxLength={200} />
            <TextField name="announcementEn" label={t.announcementEn} lang="en" defaultValue={s.announcementEn} maxLength={200} />
          </Bilingual>
          <Toggle name="showAnnouncement" label={t.showAnnouncement} defaultChecked={s.showAnnouncement} />
        </Section>

        <Section title={t.hero} description={t.emphasisHelp}>
          <Bilingual>
            <TextField name="heroTitleAr" label={t.heroTitleAr} lang="ar" defaultValue={s.heroTitleAr} required maxLength={200} />
            <TextField name="heroTitleEn" label={t.heroTitleEn} lang="en" defaultValue={s.heroTitleEn} required maxLength={200} />
          </Bilingual>
          <Bilingual>
            <TextField name="heroDescriptionAr" label={t.heroDescriptionAr} lang="ar" defaultValue={s.heroDescriptionAr} multiline rows={3} maxLength={600} />
            <TextField name="heroDescriptionEn" label={t.heroDescriptionEn} lang="en" defaultValue={s.heroDescriptionEn} multiline rows={3} maxLength={600} />
          </Bilingual>
          <ImageField name="heroImage" label={t.heroImage} help={t.heroImageHelp} initial={s.heroImage} folder="site" t={a.image} />
        </Section>

        {textSection("intro", t.introSection)}
        {textSection("editorial", t.editorial)}
        {textSection("store", t.store)}

        <FormActions>
          <SubmitButton pendingLabel={a.common.saving}>{a.common.save}</SubmitButton>
        </FormActions>
      </ActionForm>

      <ActionForm action={saveFeaturedAction} className="mt-10 flex flex-col gap-6">
        <input type="hidden" name="locale" value={locale} />
        <Section title={t.featuredCollections} description={t.featuredHelp}>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {collections.map((c) => (
              <Toggle
                key={c.id}
                name="featuredCollection"
                value={c.id}
                defaultChecked={c.isFeatured}
                label={isAr ? c.nameAr : c.nameEn}
                help={c.isPublished ? undefined : a.common.hidden}
              />
            ))}
          </div>
        </Section>
        <Section title={t.featuredPieces} description={t.featuredHelp}>
          {pieces.length === 0 ? (
            <p className="text-sm text-mist">{a.overview.none}</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pieces.map((p) => (
                <Toggle
                  key={p.id}
                  name="featuredPiece"
                  value={p.id}
                  defaultChecked={p.isFeatured}
                  label={isAr ? p.titleAr : p.titleEn}
                  help={[p.collection ? (isAr ? p.collection.nameAr : p.collection.nameEn) : a.pieces.noCollection, p.isPublished ? null : a.common.draft]
                    .filter(Boolean)
                    .join(" · ")}
                />
              ))}
            </div>
          )}
        </Section>
        <FormActions>
          <SubmitButton pendingLabel={a.common.saving}>{t.saveFeatured}</SubmitButton>
        </FormActions>
      </ActionForm>
    </>
  );
}
