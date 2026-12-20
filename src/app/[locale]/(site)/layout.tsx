import { Footer } from "@/components/site/footer";
import { GoldCursor } from "@/components/motion/gold-cursor";
import { Header } from "@/components/site/header";
import { PageLoader } from "@/components/site/page-loader";
import { PageLoaderBoot } from "@/components/site/page-loader-boot";
import { SmoothScroll } from "@/components/site/smooth-scroll";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { telHref, whatsappHref } from "@/lib/business";
import { getSettings } from "@/lib/data/catalog";
import { getSampleImagesInUse } from "@/lib/data/credits";
import { notFound } from "next/navigation";

export default async function SiteLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [settings, samplesInUse] = await Promise.all([getSettings(), getSampleImagesInUse()]);
  const chatHref = whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage);

  return (
    <SmoothScroll>
      {/* data-site: the public site's shell; globals.css gives it the Ruqaa display face (the dashboard keeps a plain one). */}
      <div className="flex min-h-dvh flex-col" data-site="">
        <PageLoaderBoot />
        <PageLoader />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:z-[60] focus:bg-gold focus:px-5 focus:py-3 focus:text-on-gold focus:start-3"
        >
          {t.nav.skipToContent}
        </a>
        <Header whatsappHref={chatHref} phone={settings.phone} phoneHref={telHref(settings.phone)} />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer locale={locale} t={t} settings={settings} showCredits={samplesInUse.length > 0} />
      </div>
      <GoldCursor />
      {/* Without JavaScript, nothing waits for an entrance animation. */}
      <noscript>
        <style>{`[data-reveal]{opacity:1!important;transform:none!important;clip-path:none!important;filter:none!important}`}</style>
      </noscript>
    </SmoothScroll>
  );
}
