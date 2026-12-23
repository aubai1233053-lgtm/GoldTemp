import type { Metadata, ParamMatching } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Phone } from "lucide-react";
import { PieceCard } from "@/components/catalog/piece-card";
import { SplitReveal } from "@/components/motion/split-reveal";
import { InquireCta } from "@/components/piece/inquire-cta";
import { PieceGallery } from "@/components/piece/piece-gallery";
import { PageHydrated } from "@/components/site/page-hydrated";
import { Eyebrow, Prose } from "@/components/ui/typography";
import { format, getDictionary } from "@/i18n";
import { isLocale, pick, type Locale } from "@/i18n/config";
import { telHref, whatsappHref } from "@/lib/business";
import { getPieceBySlug, getPieces, getSettings } from "@/lib/data/catalog";
import { piecesToLightboxItems } from "@/lib/lightbox-items";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import type { PieceDTO } from "@/lib/types";
import { truncate } from "@/lib/utils";

const PLACEHOLDER = "__none__";

/**
 * A slug that was not prerendered waits for its complete render instead of streaming the generic shell:
 * an unknown piece then answers a real 404 (notFound() runs before the first byte, not after a 200 was
 * sent), and a piece added after the build still renders on its first visit and is stored for the next.
 */
export const unstable_paramMatching = { slug: "blocking" } satisfies ParamMatching<"slug">;

export async function generateStaticParams() {
  const pieces = await getPieces();
  return pieces.length > 0 ? pieces.map((p) => ({ slug: p.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/jewelry/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const result = await getPieceBySlug(slug);
  // Not `return {}`: crawlers that get metadata before the body (Bingbot, link previews) need the 404 here.
  if (!result) notFound();
  const { piece } = result;
  const t = getDictionary(locale);
  const title = pick(locale, piece.titleAr, piece.titleEn);
  const collection = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : t.collections.title;
  const image = piece.images[0];
  return pageMetadata({
    locale,
    path: `/jewelry/${piece.slug}`,
    title: `${title} — ${collection}`,
    description: truncate(pick(locale, piece.descriptionAr, piece.descriptionEn) || t.meta.collectionsDescription, 160),
    image: image ? { url: image.url, key: null, width: image.width, height: image.height } : null,
  });
}

function NeighbourLink({ piece, locale, label, direction }: { piece: PieceDTO; locale: Locale; label: string; direction: "prev" | "next" }) {
  const image = piece.images[0];
  const title = pick(locale, piece.titleAr, piece.titleEn);
  const Arrow = direction === "prev" ? ArrowLeft : ArrowRight;
  const next = direction === "next";
  return (
    <Link
      href={`/${locale}/jewelry/${piece.slug}`}
      data-dir={direction}
      // Not a morph source: the piece page skips its entrance only when a card's photo flies into it.
      data-piece-neighbour=""
      className={`piece-nb group ${next ? "flex-row-reverse text-end" : ""}`}
    >
      <span className="piece-nb-thumb arch-mask">
        {image && <Image src={image.url} alt="" fill sizes="96px" quality={70} className="object-cover" />}
      </span>
      <span className="min-w-0">
        <span className={`eyebrow flex items-center gap-2.5 ${next ? "justify-end" : ""}`}>
          {!next && <Arrow className="piece-nb-arrow size-4 rtl:-scale-x-100" strokeWidth={1.4} aria-hidden="true" />}
          {label}
          {next && <Arrow className="piece-nb-arrow size-4 rtl:-scale-x-100" strokeWidth={1.4} aria-hidden="true" />}
        </span>
        <span className={`mt-3 flex ${next ? "justify-end" : ""}`}>
          <span className="piece-nb-title">{title}</span>
        </span>
      </span>
    </Link>
  );
}

/** Mirrors the piece layout while the slug-specific content streams in during client navigation. */
function PieceSkeleton() {
  return (
    <div className="piece-article shell" aria-hidden="true">
      <div className="piece-crumbs">
        <div className="skeleton h-4 w-56" />
      </div>
      <div className="piece-layout">
        <div className="piece-layout-media">
          <div className="piece-gallery">
            <div className="piece-stage">
              <div className="skeleton arch-mask aspect-[4/5] w-full" />
            </div>
          </div>
        </div>
        <div className="piece-layout-info flex flex-col gap-5">
          <div className="skeleton h-3 w-28" />
          <div className="skeleton mt-4 h-16 w-3/4" />
          <div className="skeleton h-5 w-1/2" />
          <div className="skeleton mt-8 h-28 w-full" />
          <div className="skeleton mt-8 h-14 w-64 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export default function PiecePage({ params }: PageProps<"/[locale]/jewelry/[slug]">) {
  // The slug is read inside the boundary, so one prefetched shell serves every piece link.
  return (
    <Suspense fallback={<PieceSkeleton />}>
      <PieceContent params={params} />
    </Suspense>
  );
}

async function PieceContent({ params }: Pick<PageProps<"/[locale]/jewelry/[slug]">, "params">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const result = await getPieceBySlug(slug);
  if (!result) notFound();
  const { piece, previous, next, related } = result;
  const t = getDictionary(locale);
  const settings = await getSettings();

  const title = pick(locale, piece.titleAr, piece.titleEn);
  const otherTitle = locale === "ar" ? piece.titleEn : piece.titleAr;
  const collectionName = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : null;
  const description = pick(locale, piece.descriptionAr, piece.descriptionEn);
  const inquiryName = piece.referenceNumber ? `${title} (${piece.referenceNumber})` : title;
  const inquiryHref = whatsappHref(settings.whatsapp, format(t.piece.inquiryMessage, { name: inquiryName }));
  const items = piecesToLightboxItems([piece], locale, { withLinks: false });

  const details: { label: string; value: string; ltr?: boolean }[] = [];
  if (collectionName) details.push({ label: t.piece.collection, value: collectionName });
  if (piece.referenceNumber) details.push({ label: t.piece.reference, value: piece.referenceNumber, ltr: true });
  if (piece.goldKarat) details.push({ label: t.piece.karat, value: format(t.piece.karatValue, { n: piece.goldKarat }) });
  if (piece.weightGrams) {
    const grams = Number(piece.weightGrams);
    details.push({
      label: t.piece.weight,
      value: format(t.piece.grams, { n: new Intl.NumberFormat(locale === "ar" ? "ar-IQ-u-nu-latn" : "en-GB", { maximumFractionDigits: 2 }).format(grams) }),
    });
  }

  const crumbs = [
    { name: t.piece.breadcrumbHome, path: `/${locale}` },
    { name: t.collections.title, path: `/${locale}/collections` },
    ...(piece.collection && collectionName ? [{ name: collectionName, path: `/${locale}/collections/${piece.collection.slug}` }] : []),
    { name: title, path: `/${locale}/jewelry/${piece.slug}` },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd(crumbs)) }} />

      {/* Without JavaScript the first-screen keyframes (held until the loader opens) never start: show the end state. */}
      <noscript>
        <style>{`.pf *,.pf ::before,.pf ::after{animation:none!important}`}</style>
      </noscript>

      {/* .pf: the first screen's entrance is CSS keyframes (piece.css), so it plays as soon as the intro
          loader opens (or at first paint), never waiting for hydration. */}
      <article className="pf piece-article shell overflow-x-clip">
        <nav aria-label="Breadcrumb" className="piece-crumbs text-xs text-mist">
          <ol className="flex flex-wrap items-center gap-x-2 gap-y-3">
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true" className="text-gold/50">/</span>}
                {i < crumbs.length - 1 ? (
                  <Link href={c.path} className="piece-crumb transition-colors hover:text-gold-light">
                    {c.name}
                  </Link>
                ) : (
                  <span aria-current="page" className="text-ivory/80">
                    {c.name}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>

        <div className="piece-layout">
          <div className="piece-layout-media">
            <PieceGallery items={items} slug={piece.slug} />
          </div>

          <div className="piece-layout-info">
            <div className="piece-info" style={{ "--pf-cta": `${1.15 + details.length * 0.1}s` } as CSSProperties}>
              <div data-pf="rise" data-reveal="" style={{ "--pf-d": "0.1s" } as CSSProperties}>
                {piece.collection && collectionName ? (
                  <Link href={`/${locale}/collections/${piece.collection.slug}`} className="piece-eyebrow-link transition-opacity hover:opacity-80">
                    <Eyebrow>{collectionName}</Eyebrow>
                  </Link>
                ) : (
                  <Eyebrow>{t.collections.title}</Eyebrow>
                )}
              </div>
              {/* SplitReveal's markup and Ruqaa-safe masks; the rise itself is the CSS keyframe in piece.css. */}
              <SplitReveal
                as="h1"
                text={title}
                trigger="load"
                delay={0.22}
                stagger={0.085}
                duration={1.15}
                className="piece-title display mt-6 text-ivory"
              />
              {otherTitle && otherTitle !== title && (
                <p
                  lang={locale === "ar" ? "en" : "ar"}
                  data-pf="ink"
                  data-ink={locale === "ar" ? "ltr" : "rtl"}
                  data-reveal=""
                  style={{ "--pf-d": "0.7s" } as CSSProperties}
                  className={
                    locale === "ar"
                      ? "text-gilded mt-4 w-fit font-[family-name:var(--font-bodoni)] text-2xl italic sm:text-[1.7rem]"
                      : "text-gilded mt-3 w-fit font-[family-name:'Khafaji_Digits',var(--font-ruqaa)] text-[1.7rem] leading-[1.5] sm:text-[2rem]"
                  }
                >
                  {/* The prefix is in the page's language; only the name itself is in the other one. */}
                  <span className="sr-only" lang={locale}>
                    {t.piece.alsoKnownAs}:{" "}
                  </span>
                  <span dir={locale === "ar" ? "ltr" : "rtl"}>{otherTitle}</span>
                </p>
              )}
              <div data-pf="line" data-reveal="" className="hairline my-10" style={{ "--pf-d": "0.85s" } as CSSProperties} />
              {description && (
                <div data-pf="rise" data-reveal="" style={{ "--pf-d": "0.95s" } as CSSProperties}>
                  <Prose text={description} className="max-w-xl" />
                </div>
              )}

              {details.length > 0 && (
                <dl className="mt-10">
                  {details.map((d, i) => (
                    <div
                      key={d.label}
                      className="piece-detail flex items-baseline justify-between gap-6 py-[1.1rem]"
                      style={{ "--pf-d": `${1.05 + i * 0.1}s` } as CSSProperties}
                    >
                      <dt data-pf="fade" data-reveal="" className="text-sm text-mist [:lang(ar)_&]:text-[0.9375rem]">
                        {d.label}
                      </dt>
                      <dd className="text-end font-display text-xl leading-tight text-ivory [:lang(ar)_&]:text-2xl [:lang(ar)_&]:leading-normal" dir={d.ltr ? "ltr" : undefined}>
                        <span data-pf="fade" data-reveal="">
                          {d.value}
                        </span>
                        {i === 0 && <span aria-hidden="true" data-pf="line" data-reveal="" className="piece-rule top-0" />}
                        <span aria-hidden="true" data-pf="line" data-reveal="" className="piece-rule bottom-0" />
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <InquireCta href={inquiryHref} note={t.piece.inquireNote} />
              <a
                href={telHref(settings.phone)}
                data-pf="fade"
                data-reveal=""
                style={{ "--pf-d": `${1.3 + details.length * 0.1}s` } as CSSProperties}
                className="piece-phone link-line mt-5 text-sm text-ivory/80 hover:text-gold-light"
              >
                <Phone className="size-4 text-gold" strokeWidth={1.5} aria-hidden="true" />
                <span dir="ltr">{settings.phone}</span>
              </a>
            </div>
          </div>
        </div>
      </article>

      {(previous || next) && (
        <nav aria-label={`${t.piece.previous} / ${t.piece.next}`} className="border-y border-line/70">
          <div className="shell grid divide-y divide-line/70 sm:grid-cols-2 sm:divide-x sm:divide-y-0">
            <div className="sm:pe-8">{previous && <NeighbourLink piece={previous} locale={locale} label={t.piece.previous} direction="prev" />}</div>
            <div className="sm:ps-8">{next && <NeighbourLink piece={next} locale={locale} label={t.piece.next} direction="next" />}</div>
          </div>
        </nav>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="section-blend py-24 sm:py-32">
          <div className="shell">
            <Eyebrow>{collectionName ?? t.collections.title}</Eyebrow>
            <SplitReveal
              as="h2"
              id="related-title"
              text={t.piece.related}
              className="display mt-6 text-4xl text-ivory sm:text-5xl lg:text-6xl"
            />
            <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p, i) => (
                <PieceCard
                  key={p.id}
                  piece={p}
                  locale={locale}
                  referenceLabel={t.piece.reference}
                  showDescription={false}
                  delay={(i % 4) * 0.1}
                  sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 92vw"
                />
              ))}
            </div>
          </div>
        </section>
      )}
      <PageHydrated />
    </>
  );
}
