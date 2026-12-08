import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { WhatsAppFloat } from "@/components/site/whatsapp-float";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { telHref, whatsappHref } from "@/lib/business";
import { getSettings } from "@/lib/data/catalog";
import { getSampleImagesInUse } from "@/lib/data/credits";
import { notFound } from "next/navigation";

export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [settings, samplesInUse] = await Promise.all([getSettings(), getSampleImagesInUse()]);
  const announcement = settings.showAnnouncement ? pick(locale, settings.announcementAr, settings.announcementEn) : "";
  const chatHref = whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:z-[60] focus:bg-gold focus:px-5 focus:py-3 focus:text-ink focus:start-3"
      >
        {t.nav.skipToContent}
      </a>
      <Header
        announcement={announcement || null}
        whatsappHref={chatHref}
        phone={settings.phone}
        phoneHref={telHref(settings.phone)}
      />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer locale={locale} t={t} settings={settings} showCredits={samplesInUse.length > 0} />
      <WhatsAppFloat href={chatHref} />
    </div>
  );
}
