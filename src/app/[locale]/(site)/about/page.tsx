import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GemMark } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { PageHeader } from "@/components/site/page-header";
import { ImageReveal, Reveal } from "@/components/ui/reveal";
import { Emphasis, Eyebrow, Prose } from "@/components/ui/typography";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { whatsappHref } from "@/lib/business";
import { getSettings } from "@/lib/data/catalog";
import { pageMetadata } from "@/lib/seo";
import { cn, stripEmphasis, truncate } from "@/lib/utils";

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

      {/* Philosophy */}
      {settings.aboutValues.length > 0 && (
        <section aria-labelledby="philosophy-title" className="relative overflow-hidden border-y border-line/60 bg-ink-2 py-24 sm:py-32">
          <GemMark className="pointer-events-none absolute -top-20 size-[30rem] text-gold/[0.03] end-[-6rem]" strokeWidth={0.35} />
          <div className="shell relative">
            <Reveal>
              <Eyebrow>{t.about.philosophyEyebrow}</Eyebrow>
              <h2 id="philosophy-title" className="display mt-8 text-5xl text-ivory sm:text-6xl">
                {t.about.philosophyTitle}
              </h2>
            </Reveal>
            <ol className="mt-16 grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
              {settings.aboutValues.map((value, i) => (
                <Reveal as="li" key={i} delay={(i % 3) * 0.1} className="group relative bg-ink-2 p-8 transition-colors duration-700 hover:bg-ink-3 sm:p-10">
                  <span className="font-display text-sm text-gold/80">{String(i + 1).padStart(2, "0")}</span>
                  <h3 className="mt-6 font-display text-3xl text-ivory transition-colors duration-500 group-hover:text-gold-light [:lang(ar)_&]:text-2xl">
                    {pick(locale, value.titleAr, value.titleEn)}
                  </h3>
                  <p className="mt-4 leading-relaxed text-mist">{pick(locale, value.textAr, value.textEn)}</p>
                </Reveal>
              ))}
              {/* Completes the last row of the grid so no empty cell shows the border colour */}
              <li
                aria-hidden="true"
                className={cn(
                  "relative hidden min-h-48 bg-ink-2",
                  settings.aboutValues.length % 2 === 1 ? "sm:block" : "sm:hidden",
                  settings.aboutValues.length % 3 === 0 ? "lg:hidden" : "lg:block",
                  settings.aboutValues.length % 3 === 1 && "lg:col-span-2",
                )}
              >
                <GemMark className="absolute inset-0 m-auto size-16 text-gold/15" strokeWidth={0.6} />
              </li>
            </ol>
          </div>
        </section>
      )}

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
