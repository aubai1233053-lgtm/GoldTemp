import { adminBase } from "@/lib/auth/admin-path";
import { ArrowUpRight, Clock, Gem, House, Layers, Plus } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Badge, Notice } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { format, formatNumber } from "@/i18n/format";
import { requireAdmin } from "@/lib/auth/session";
import { getOverviewStats, getRecentPieces } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").overview.title };
}

export default async function OverviewPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const admin = await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const [stats, recent] = await Promise.all([getOverviewStats(), getRecentPieces(6)]);
  const base = `${adminBase(locale)}`;

  const cards = [
    { label: a.overview.totalPieces, value: stats.pieces, href: `${base}/pieces` },
    { label: a.overview.published, value: stats.published, href: `${base}/pieces?status=published` },
    { label: a.overview.drafts, value: stats.drafts, href: `${base}/pieces?status=draft` },
    { label: a.overview.totalCollections, value: stats.collections, href: `${base}/collections` },
  ];

  const quick = [
    { label: a.overview.addPiece, href: `${base}/pieces/new`, icon: Plus },
    { label: a.overview.addCollection, href: `${base}/collections/new`, icon: Layers },
    { label: a.overview.editHomepage, href: `${base}/homepage`, icon: House },
    { label: a.overview.editSettings, href: `${base}/settings`, icon: Clock },
  ];

  return (
    <>
      <AdminPageHeader title={a.overview.title} description={`${a.overview.welcome} — ${admin.name ?? admin.email}`} />

      <div className="mb-8 flex flex-col gap-3">
        {stats.sampleImages > 0 ? (
          <Notice tone="warning">{format(a.overview.samples, { n: formatNumber(locale, stats.sampleImages) })}</Notice>
        ) : null}
        {stats.withoutPhotos > 0 ? (
          <Notice tone="warning">
            <Link href={`${base}/pieces?status=nophotos`} className="underline decoration-gold/40 underline-offset-4 hover:decoration-gold">
              {format(a.overview.noPhotos, { n: formatNumber(locale, stats.withoutPhotos) })}
            </Link>
          </Notice>
        ) : null}
      </div>

      <dl className="grid grid-cols-2 gap-px border border-[#241f18] bg-[#241f18] lg:grid-cols-4">
        {cards.map((card) => (
          <div key={card.label} className="bg-ink-2">
            <Link href={card.href} className="group flex h-full flex-col gap-3 p-5 transition-colors hover:bg-ink-3 sm:p-6">
              <dt className="flex items-center justify-between text-xs text-mist">
                {card.label}
                <ArrowUpRight className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100 rtl:-scale-x-100" aria-hidden />
              </dt>
              <dd className="font-display text-5xl font-light tabular-nums text-gold-light">{formatNumber(locale, card.value)}</dd>
            </Link>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_18rem]">
        <section aria-labelledby="recent-title">
          <h2 id="recent-title" className="mb-4 font-display text-2xl text-ivory [:lang(ar)_&]:text-xl">
            {a.overview.recent}
          </h2>
          {recent.length === 0 ? (
            <p className="admin-card p-6 text-sm text-mist">{a.overview.none}</p>
          ) : (
            <ul className="divide-y divide-[#241f18] border border-[#241f18]">
              {recent.map((piece) => (
                <li key={piece.id}>
                  <Link href={`${base}/pieces/${piece.id}`} className="flex items-center gap-4 bg-ink-2 p-3 transition-colors hover:bg-ink-3">
                    <span className="relative size-14 shrink-0 overflow-hidden bg-ink">
                      {piece.thumbnail ? (
                        <Image src={piece.thumbnail.url} alt="" fill sizes="56px" quality={70} className="object-cover" />
                      ) : (
                        <Gem className="absolute inset-0 m-auto size-5 text-gold/40" aria-hidden />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm text-ivory">{locale === "ar" ? piece.titleAr : piece.titleEn}</span>
                      <span className="mt-0.5 block truncate text-xs text-mist">
                        {piece.collection ? (locale === "ar" ? piece.collection.nameAr : piece.collection.nameEn) : "—"}
                      </span>
                    </span>
                    <Badge tone={piece.isPublished ? "success" : "muted"}>{piece.isPublished ? a.common.published : a.common.draft}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="quick-title">
          <h2 id="quick-title" className="mb-4 font-display text-2xl text-ivory [:lang(ar)_&]:text-xl">
            {a.overview.quick}
          </h2>
          <ul className="flex flex-col gap-2">
            {quick.map(({ label, href, icon: Icon }) => (
              <li key={href}>
                <Link href={href} className="admin-btn w-full justify-start">
                  <Icon className="size-4 text-gold" aria-hidden strokeWidth={1.5} />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
