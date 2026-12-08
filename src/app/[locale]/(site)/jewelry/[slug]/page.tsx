import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, Phone } from "lucide-react";
import { PieceCard } from "@/components/catalog/piece-card";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { PieceGallery } from "@/components/piece/piece-gallery";
import { Reveal } from "@/components/ui/reveal";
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

export async function generateStaticParams() {
  const pieces = await getPieces();
  return pieces.length > 0 ? pieces.map((p) => ({ slug: p.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/jewelry/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const result = await getPieceBySlug(slug);
  if (!result) return {};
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
  return (
    <Link
      href={`/${locale}/jewelry/${piece.slug}`}
      className={`group flex items-center gap-5 py-8 ${direction === "next" ? "flex-row-reverse text-end" : ""}`}
    >
      <span className="relative size-20 shrink-0 overflow-hidden bg-ink-2 sm:size-24">
        {image && (
          <Image
            src={image.url}
            alt=""
            fill
            sizes="96px"
            quality={70}
            className="object-cover transition-transform duration-1000 group-hover:scale-110"
          />
        )}
      </span>
      <span className="min-w-0">
        <span className={`eyebrow flex items-center gap-2 text-[0.62rem] [:lang(ar)_&]:text-xs ${direction === "next" ? "justify-end" : ""}`}>
          {direction === "prev" && <Arrow className="size-3.5 transition-transform group-hover:-translate-x-1 rtl:-scale-x-100 rtl:group-hover:translate-x-1" aria-hidden="true" />}
          {label}
          {direction === "next" && <Arrow className="size-3.5 transition-transform group-hover:translate-x-1 rtl:-scale-x-100 rtl:group-hover:-translate-x-1" aria-hidden="true" />}
        </span>
        <span className="mt-2 block truncate font-display text-xl text-ivory transition-colors group-hover:text-gold-light sm:text-2xl">
          {title}
        </span>
      </span>
    </Link>
  );
}

/** Mirrors the piece layout while the slug-specific content streams in during client navigation. */
function PieceSkeleton() {
  return (
    <div className="shell pt-32 pb-20 sm:pt-40" aria-hidden="true">
      <div className="skeleton mb-10 h-3 w-56" />
      <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="skeleton aspect-[4/5] max-h-[78vh] lg:col-span-7" />
        <div className="flex flex-col gap-5 lg:col-span-5">
          <div className="skeleton h-3 w-28" />
          <div className="skeleton mt-4 h-14 w-3/4" />
          <div className="skeleton h-5 w-1/2" />
          <div className="skeleton mt-8 h-28 w-full" />
          <div className="skeleton mt-8 h-12 w-60" />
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

      <article className="shell pt-32 pb-20 sm:pt-40">
        <nav aria-label="Breadcrumb" className="mb-10 text-xs text-mist">
          <ol className="flex flex-wrap items-center gap-2">
            {crumbs.map((c, i) => (
              <li key={c.path} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true" className="text-gold/50">/</span>}
                {i < crumbs.length - 1 ? (
                  <Link href={c.path} className="transition-colors hover:text-gold-light">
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

        <div className="grid gap-12 lg:grid-cols-12 lg:gap-16">
          <div className="lg:col-span-7">
            <PieceGallery items={items} />
          </div>

          <div className="lg:col-span-5">
            <div className="lg:sticky lg:top-28">
              <div className="animate-fade-up">
                {piece.collection && collectionName ? (
                  <Link href={`/${locale}/collections/${piece.collection.slug}`} className="inline-block transition-opacity hover:opacity-80">
                    <Eyebrow>{collectionName}</Eyebrow>
                  </Link>
                ) : (
                  <Eyebrow>{t.collections.title}</Eyebrow>
                )}
                <h1 className="display mt-7 text-5xl text-ivory sm:text-6xl">{title}</h1>
                {otherTitle && otherTitle !== title && (
                  <p lang={locale === "ar" ? "en" : "ar"} className="mt-4 font-display text-xl text-gold-light/80 [:lang(ar)&]:font-arabic">
                    <span className="sr-only">{t.piece.alsoKnownAs}: </span>
                    {otherTitle}
                  </p>
                )}
              </div>

              <div className="hairline my-10" />

              {description && <Prose text={description} />}

              {details.length > 0 && (
                <dl className="mt-10 border-t border-line">
                  {details.map((d) => (
                    <div key={d.label} className="flex items-center justify-between gap-6 border-b border-line py-4 text-sm">
                      <dt className="text-mist">{d.label}</dt>
                      <dd className="text-ivory" dir={d.ltr ? "ltr" : undefined}>
                        {d.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              <div className="mt-10">
                <a href={inquiryHref} target="_blank" rel="noopener noreferrer" className="btn btn-gold w-full sm:w-auto">
                  <WhatsAppIcon size={16} />
                  {t.piece.inquire}
                </a>
                <p className="mt-3 text-xs text-mist">{t.piece.inquireNote}</p>
                <a href={telHref(settings.phone)} className="link-line mt-6 text-sm text-ivory/80 hover:text-gold-light">
                  <Phone className="size-4 text-gold" aria-hidden="true" />
                  <span dir="ltr">{settings.phone}</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </article>

      {(previous || next) && (
        <nav aria-label={`${t.piece.previous} / ${t.piece.next}`} className="border-y border-line/70">
          <div className="shell grid sm:grid-cols-2 sm:divide-x sm:divide-line/70 rtl:sm:divide-x-reverse">
            <div>{previous && <NeighbourLink piece={previous} locale={locale} label={t.piece.previous} direction="prev" />}</div>
            <div className="sm:ps-8">{next && <NeighbourLink piece={next} locale={locale} label={t.piece.next} direction="next" />}</div>
          </div>
        </nav>
      )}

      {related.length > 0 && (
        <section aria-labelledby="related-title" className="bg-ink-2 py-24 sm:py-32">
          <div className="shell">
            <Reveal>
              <Eyebrow>{collectionName ?? t.collections.title}</Eyebrow>
              <h2 id="related-title" className="display mt-6 text-4xl text-ivory sm:text-5xl">
                {t.piece.related}
              </h2>
            </Reveal>
            <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((p, i) => (
                <Reveal key={p.id} delay={i * 0.08}>
                  <PieceCard
                    piece={p}
                    locale={locale}
                    referenceLabel={t.piece.reference}
                    showDescription={false}
                    sizes="(min-width: 1024px) 22vw, (min-width: 640px) 45vw, 92vw"
                  />
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
