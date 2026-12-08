import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BrandIcon, SOCIAL_LABELS } from "@/components/icons/brand-icons";
import { ActionForm, Bilingual, FormActions, Section, SubmitButton, TextField, Toggle } from "@/components/admin/form";
import { HoursEditor } from "@/components/admin/hours-editor";
import { AdminPageHeader } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { saveSettingsAction } from "@/lib/actions/site";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminSettings } from "@/lib/data/admin";
import { sortedHours, weekdayName } from "@/lib/hours";
import { SOCIAL_NETWORKS } from "@/lib/types";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/settings">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").settings.title };
}

export default async function SettingsPage({ params }: PageProps<"/[locale]/admin/settings">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const t = a.settings;
  const s = await getAdminSettings();
  const dayNames = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, weekdayName(locale, d)]));

  return (
    <>
      <AdminPageHeader title={t.title} />
      <ActionForm action={saveSettingsAction} className="flex flex-col gap-6">
        <input type="hidden" name="locale" value={locale} />

        <Section title={t.contact}>
          <div className="grid gap-5 md:grid-cols-3">
            <TextField name="phone" label={t.phone} lang="en" type="tel" defaultValue={s.phone} required maxLength={40} autoComplete="off" />
            <TextField
              name="whatsapp"
              label={t.whatsapp}
              lang="en"
              inputMode="numeric"
              defaultValue={s.whatsapp}
              help={t.whatsappHelp}
              required
              maxLength={20}
              autoComplete="off"
            />
            <TextField name="email" label={t.email} lang="en" type="email" defaultValue={s.email} hint={a.common.optional} maxLength={200} autoComplete="off" />
          </div>
          <Bilingual>
            <TextField name="addressAr" label={t.addressAr} lang="ar" defaultValue={s.addressAr} maxLength={300} />
            <TextField name="addressEn" label={t.addressEn} lang="en" defaultValue={s.addressEn} maxLength={300} />
          </Bilingual>
        </Section>

        <Section title={t.maps}>
          <TextField name="googleMapsUrl" label={t.mapsUrl} lang="en" type="url" defaultValue={s.googleMapsUrl} required maxLength={500} />
          <TextField name="mapEmbedUrl" label={t.embedUrl} lang="en" type="url" defaultValue={s.mapEmbedUrl} help={t.embedHelp} maxLength={2000} hint={a.common.optional} />
        </Section>

        <Section title={t.hours} description={t.hoursHelp}>
          <HoursEditor hours={sortedHours(s.openingHours)} dayNames={dayNames} t={t} />
        </Section>

        <Section title={t.social} description={t.socialHelp}>
          <div className="grid gap-5 md:grid-cols-2">
            {SOCIAL_NETWORKS.map((network) => (
              <TextField
                key={network}
                name={`social-${network}`}
                lang="en"
                label={
                  <span className="inline-flex items-center gap-2">
                    <BrandIcon name={network} className="size-3.5 text-gold" />
                    {SOCIAL_LABELS[network]}
                  </span>
                }
                defaultValue={s.socialLinks[network]}
                placeholder={network === "x" ? "https://x.com/…" : `https://${network}.com/…`}
                maxLength={300}
              />
            ))}
          </div>
        </Section>

        <Section title={t.notices}>
          <Toggle name="showSampleNotice" label={t.sampleNotice} help={t.sampleHelp} defaultChecked={s.showSampleNotice} />
        </Section>

        <FormActions>
          <SubmitButton pendingLabel={a.common.saving}>{a.common.save}</SubmitButton>
        </FormActions>
      </ActionForm>
    </>
  );
}
