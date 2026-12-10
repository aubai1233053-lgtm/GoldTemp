import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GemMark } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { PageHeader } from "@/components/site/page-header";
import { ImageReveal, Reveal } from "@/components/ui/reveal";
import { Emphasis, Prose } from "@/components/ui/typography";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { whatsappHref } from "@/lib/business";
import { getSettings } from "@/lib/data/catalog";
import { pageMetadata } from "@/lib/seo";
import { stripEmphasis, truncate } from "@/lib/utils";

export async function generateMetadata({ params }: PageProps<"/[locale]/about">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  const settings = await getSettings();
  return pageMetadata({
    locale,
    path: "/about",
    title: t.meta.aboutTitle,
    description: truncate(pick(locale, settings.aboutTextAr, settings.aboutTextEn).replace(/\s+/g, " ") || t.meta.aboutDescription, 160),
    image: settings.aboutImage,
  });
}

export default async function AboutPage({ params }: PageProps<"/[locale]/about">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const settings = await getSettings();
  const title = pick(locale, settings.aboutTitleAr, settings.aboutTitleEn);
  const alt = (img: typeof settings.aboutImage, fallback: string) => (img ? pick(locale, img.altAr, img.altEn) || fallback : fallback);

  return (
    <>
      <PageHeader
        eyebrow={t.about.eyebrow}
        title={title}
        image={settings.aboutImage}
        imageAlt={alt(settings.aboutImage, stripEmphasis(title))}
      />

      {/* Introduction */}
      <section className="py-24 sm:py-32">
        <div className="shell grid gap-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="font-display text-3xl leading-snug text-gold-light sm:text-4xl [:lang(ar)_&]:text-3xl [:lang(ar)_&]:leading-relaxed">
              {t.brand.slogan}
            </p>
            <div className="mt-8 h-px w-20 bg-gold/50" aria-hidden="true" />
            <p className="mt-8 text-sm text-mist">
              {t.brand.name}
              <br />
              {t.brand.location}
            </p>
          </Reveal>
          <Reveal delay={0.1} className="lg:col-span-7 lg:col-start-6">
            <Prose
              text={pick(locale, settings.aboutTextAr, settings.aboutTextEn)}
              className="text-lg leading-[1.9] text-ivory/85 sm:text-xl [:lang(ar)_&]:text-xl [&>p:first-child]:font-display [&>p:first-child]:text-3xl [&>p:first-child]:leading-snug [&>p:first-child]:text-ivory sm:[&>p:first-child]:text-4xl [:lang(ar)_&]:[&>p:first-child]:text-2xl [:lang(ar)_&]:[&>p:first-child]:leading-relaxed"
            />
          </Reveal>
        </div>
      </section>

      {/* Photography */}
      {(settings.aboutImage2 || settings.introImage) && (
        <section className="py-24 sm:py-32">
          <div className="shell grid items-end gap-8 md:grid-cols-12">
            {settings.introImage && (
              <ImageReveal className="md:col-span-7">
                <div className="frame aspect-[4/3]">
                  <Image
                    src={settings.introImage.url}
                    alt={alt(settings.introImage, t.brand.name)}
                    fill
                    sizes="(min-width: 768px) 55vw, 100vw"
                    quality={80}
                    className="object-cover"
                  />
                </div>
              </ImageReveal>
            )}
            {settings.aboutImage2 && (
              <ImageReveal delay={0.15} className="md:col-span-5">
                <div className="frame aspect-[4/5] md:-mb-20">
                  <Image
                    src={settings.aboutImage2.url}
                    alt={alt(settings.aboutImage2, t.brand.name)}
                    fill
                    sizes="(min-width: 768px) 40vw, 100vw"
                    quality={80}
                    className="object-cover"
                  />
                </div>
              </ImageReveal>
            )}
          </div>
        </section>
      )}

      {/* Closing */}
      <section className="pt-16 pb-32 sm:pt-28">
        <Reveal className="shell max-w-4xl text-center">
          <GemMark className="mx-auto size-10 text-gold" strokeWidth={0.9} />
          <p className="display mt-10 text-3xl leading-snug text-ivory sm:text-5xl [:lang(ar)_&]:leading-relaxed">
            <Emphasis text={pick(locale, settings.aboutClosingAr, settings.aboutClosingEn)} />
          </p>
          <div className="mt-12 flex flex-wrap justify-center gap-4">
            <Link href={`/${locale}/contact`} className="btn btn-gold">
              {t.about.visitCta}
            </Link>
            <a href={whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
              <WhatsAppIcon size={16} />
              {t.contact.whatsappCta}
            </a>
          </div>
        </Reveal>
      </section>
    </>
  );
}
