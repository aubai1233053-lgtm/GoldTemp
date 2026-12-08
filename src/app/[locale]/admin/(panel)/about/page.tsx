import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AboutValuesEditor } from "@/components/admin/about-values";
import { ActionForm, Bilingual, FormActions, Section, SubmitButton, TextField } from "@/components/admin/form";
import { ImageField } from "@/components/admin/image-field";
import { AdminPageHeader } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { saveAboutAction } from "@/lib/actions/site";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminSettings } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/about">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").about.title };
}

export default async function AboutEditor({ params }: PageProps<"/[locale]/admin/about">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const t = a.about;
  const s = await getAdminSettings();

  return (
    <>
      <AdminPageHeader title={t.title} description={t.intro} />
      <ActionForm action={saveAboutAction} className="flex flex-col gap-6">
        <input type="hidden" name="locale" value={locale} />

        <Section title={t.title} description={`${a.homepage.emphasisHelp} ${a.homepage.paragraphsHelp}`}>
          <Bilingual>
            <TextField name="aboutTitleAr" label={t.headingAr} lang="ar" defaultValue={s.aboutTitleAr} maxLength={200} />
            <TextField name="aboutTitleEn" label={t.headingEn} lang="en" defaultValue={s.aboutTitleEn} maxLength={200} />
          </Bilingual>
          <Bilingual>
            <TextField name="aboutTextAr" label={t.textAr} lang="ar" defaultValue={s.aboutTextAr} multiline rows={8} maxLength={4000} />
            <TextField name="aboutTextEn" label={t.textEn} lang="en" defaultValue={s.aboutTextEn} multiline rows={8} maxLength={4000} />
          </Bilingual>
          <ImageField name="aboutImage" label={t.image} initial={s.aboutImage} folder="site" t={a.image} />
        </Section>

        <Section title={t.values}>
          <AboutValuesEditor initial={s.aboutValues} t={t} common={a.common} />
        </Section>

        <Section title={t.closing}>
          <Bilingual>
            <TextField name="aboutClosingAr" label={t.closingAr} lang="ar" defaultValue={s.aboutClosingAr} multiline rows={3} maxLength={600} />
            <TextField name="aboutClosingEn" label={t.closingEn} lang="en" defaultValue={s.aboutClosingEn} multiline rows={3} maxLength={600} />
          </Bilingual>
          <ImageField name="aboutImage2" label={t.image2} initial={s.aboutImage2} folder="site" t={a.image} />
        </Section>

        <FormActions>
          <SubmitButton pendingLabel={a.common.saving}>{a.common.save}</SubmitButton>
        </FormActions>
      </ActionForm>
    </>
  );
}
