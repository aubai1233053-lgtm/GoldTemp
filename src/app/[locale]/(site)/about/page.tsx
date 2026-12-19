import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { CSSProperties } from "react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { ArchFrame, ArchImage } from "@/components/motion/arch";
import { Magnetic } from "@/components/motion/magnetic";
import { ScrollFill } from "@/components/motion/scroll-fill";
import { SplitReveal } from "@/components/motion/split-reveal";
import { PageHeader } from "@/components/site/page-header";
import { Reveal } from "@/components/ui/reveal";
import { Eyebrow, Prose } from "@/components/ui/typography";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { whatsappHref } from "@/lib/business";
import { getSettings } from "@/lib/data/catalog";
import { pageMetadata } from "@/lib/seo";
import { cn, paragraphs, stripEmphasis, truncate } from "@/lib/utils";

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
  const [lead = "", ...more] = paragraphs(pick(locale, settings.aboutTextAr, settings.aboutTextEn));
  const values = settings.aboutValues
    .map((v) => ({ title: pick(locale, v.titleAr, v.titleEn), text: pick(locale, v.textAr, v.textEn) }))
    .filter((v) => v.title || v.text);
  const photos = [settings.introImage, settings.aboutImage2].filter(Boolean).length;

  return (
    <>
      <PageHeader
        eyebrow={t.about.eyebrow}
        title={title}
        image={settings.aboutImage}
        imageAlt={alt(settings.aboutImage, stripEmphasis(title))}
      />

      {/* Introduction — the house's words brighten as they are read */}
      <section className="about-intro relative py-24 sm:py-32 lg:py-40">
        <div className="shell grid gap-14 lg:grid-cols-12 lg:gap-x-12">
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-32">
              <p className="display text-[2.4rem] leading-[1.05] text-gold-light sm:text-5xl [:lang(ar)_&]:text-4xl [:lang(ar)_&]:leading-snug sm:[:lang(ar)_&]:text-5xl">
                {t.brand.slogan}
              </p>
              <span aria-hidden="true" className="about-rule mt-9 block" />
              <p className="mt-7 text-sm leading-relaxed text-mist">
                {t.brand.name}
                <br />
                {t.brand.location}
              </p>
            </div>
          </div>
          <div className="lg:col-span-7 lg:col-start-6">
            {lead && (
              <ScrollFill
                text={lead}
                from={0.16}
                className="font-display text-[1.75rem] leading-[1.3] text-ivory sm:text-4xl sm:leading-[1.28] lg:text-[2.6rem] [:lang(ar)_&]:text-[1.65rem] [:lang(ar)_&]:leading-[1.75] sm:[:lang(ar)_&]:text-[2.1rem]"
              />
            )}
            {more.length > 0 && (
              <Prose
                text={more.join("\n\n")}
                className="mt-10 max-w-2xl text-lg leading-[1.85] text-ivory/75 sm:text-xl sm:leading-[1.8] [:lang(ar)_&]:text-xl [:lang(ar)_&]:leading-[1.95]"
              />
            )}
          </div>
        </div>
      </section>

      {/* Photography — two arches at different depths */}
      {photos > 0 && (
        <section className="about-photos relative pb-24 sm:pb-32 lg:pb-40">
          <div className={cn("shell grid gap-12 md:grid-cols-12 md:gap-x-10", photos === 1 && "md:justify-items-center")}>
            {settings.introImage && (
              <ArchImage
                src={settings.introImage.url}
                alt={alt(settings.introImage, t.brand.name)}
                sizes={photos === 2 ? "(min-width: 1472px) 760px, (min-width: 768px) 52vw, 100vw" : "(min-width: 768px) 50vw, 100vw"}
                className={cn("aspect-[4/5] w-full", photos === 2 ? "md:col-span-7" : "md:col-span-6 md:col-start-4")}
                gap={16}
                parallax={0.08}
              />
            )}
            {settings.aboutImage2 && (
              <div className={cn(photos === 2 ? "md:col-span-4 md:col-start-9 md:mt-56 lg:mt-72" : "md:col-span-6 md:col-start-4 md:w-full")}>
                <ArchImage
                  src={settings.aboutImage2.url}
                  alt={alt(settings.aboutImage2, t.brand.name)}
                  sizes={photos === 2 ? "(min-width: 1472px) 440px, (min-width: 768px) 32vw, 86vw" : "(min-width: 768px) 50vw, 100vw"}
                  className={cn("aspect-[3/4] w-full", photos === 2 && "ms-auto max-w-[86%] md:max-w-none")}
                  parallax={0.16}
                  delay={0.15}
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Philosophy — an arcade: each value stands in its own arch */}
      {values.length > 0 && (
        <section aria-labelledby="values-title" className="about-values relative isolate overflow-clip border-t border-line/50 bg-ink-2 py-24 sm:py-32 lg:py-40">
          <div aria-hidden="true" className="about-values-aura" />
          <div className="shell">
            <div className="max-w-3xl">
              <Eyebrow>{t.about.philosophyEyebrow}</Eyebrow>
              <SplitReveal
                as="h2"
                id="values-title"
                text={t.about.philosophyTitle}
                className="display mt-6 text-[2.75rem] text-ivory sm:text-6xl lg:text-7xl [:lang(ar)_&]:text-5xl sm:[:lang(ar)_&]:text-6xl"
              />
            </div>
          </div>
          <div
            className="about-arcade shell mt-14 sm:mt-20"
            role="region"
            aria-labelledby="values-title"
            tabIndex={0}
            style={{ "--cols": values.length <= 5 ? values.length : values.length === 6 ? 3 : 4 } as CSSProperties}
          >
            <ul className="about-arcade-row">
              {values.map((v, i) => (
                <li key={i} className="about-value group">
                  <ArchFrame
                    className="about-value-frame"
                    delay={i * 0.14}
                    amount={0.3}
                    windowClassName="about-value-window"
                    outlineClassName="about-value-outline"
                  >
                    <span className="about-value-light" />
                  </ArchFrame>
                  <Reveal className="about-value-body" delay={0.35 + i * 0.14} y={14}>
                    <div className="about-value-head">
                      <span className="about-value-mark" aria-hidden="true" />
                      {v.title && (
                        <h3 className="display text-[1.65rem] leading-[1.1] text-ivory xl:text-[1.75rem] [:lang(ar)_&]:text-[1.65rem] [:lang(ar)_&]:leading-snug">
                          {v.title}
                        </h3>
                      )}
                    </div>
                    {v.text && <p className="mt-4 text-[0.9375rem] leading-[1.7] text-mist [:lang(ar)_&]:text-base [:lang(ar)_&]:leading-[1.85]">{v.text}</p>}
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Closing — an invitation */}
      <section className="about-closing relative isolate overflow-clip py-28 sm:py-36 lg:py-44">
        <div aria-hidden="true" className="about-closing-aura" />
        <div className="shell max-w-4xl text-center">
          <ArchFrame className="about-closing-mark mx-auto" windowClassName="bg-transparent" gild amount={0.6}>
            <span className="about-closing-gem" />
          </ArchFrame>
          <SplitReveal
            as="p"
            by="line"
            text={pick(locale, settings.aboutClosingAr, settings.aboutClosingEn)}
            className="display mx-auto mt-10 max-w-3xl text-[2rem] leading-[1.15] text-ivory sm:text-5xl sm:leading-[1.1] [:lang(ar)_&]:text-[1.9rem] [:lang(ar)_&]:leading-[1.6] sm:[:lang(ar)_&]:text-[2.6rem]"
          />
          <div className="mt-14 flex flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center sm:gap-4">
            <Magnetic className="about-cta-wrap">
              <Link href={`/${locale}/contact`} className="btn btn-gold about-cta">
                {t.about.visitCta}
              </Link>
            </Magnetic>
            <Magnetic className="about-cta-wrap">
              <a
                href={whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline about-cta"
              >
                <WhatsAppIcon size={17} />
                {t.contact.whatsappCta}
              </a>
            </Magnetic>
          </div>
        </div>
      </section>
    </>
  );
}
