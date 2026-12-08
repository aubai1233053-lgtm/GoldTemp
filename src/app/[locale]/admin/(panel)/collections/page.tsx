import { adminBase } from "@/lib/auth/admin-path";
import { ArrowDown, ArrowUp, Layers, Plus, Star } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Badge, Notice } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { format, formatNumber } from "@/i18n/format";
import { moveCollectionAction } from "@/lib/actions/collections";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminCollections } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/collections">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").collections.title };
}

export default async function CollectionsPage({ params, searchParams }: PageProps<"/[locale]/admin/collections">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const [collections, sp] = await Promise.all([getAdminCollections(), searchParams]);
  const base = `${adminBase(locale)}/collections`;
  const isAr = locale === "ar";

  return (
    <>
      <AdminPageHeader
        title={a.collections.title}
        actions={
          <Link href={`${base}/new`} className="admin-btn admin-btn-primary">
            <Plus className="size-4" aria-hidden />
            {a.collections.new}
          </Link>
        }
      />
      {sp.deleted ? <Notice tone="success" className="mb-6">{a.collections.deleted}</Notice> : null}

      {collections.length === 0 ? (
        <p className="admin-card p-8 text-center text-sm text-mist">{a.common.noResults}</p>
      ) : (
        <ol className="divide-y divide-[#241f18] border border-[#241f18] bg-ink-2">
          {collections.map((c, index) => {
            const name = isAr ? c.nameAr : c.nameEn;
            return (
              <li key={c.id} className="flex items-center gap-4 p-3 sm:p-4">
                <span className="relative h-20 w-16 shrink-0 overflow-hidden bg-ink">
                  {c.cover ? (
                    <Image src={c.cover.url} alt="" fill sizes="64px" quality={70} className="object-cover" />
                  ) : (
                    <Layers className="absolute inset-0 m-auto size-5 text-gold/40" aria-hidden />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <Link href={`${base}/${c.id}`} className="block truncate text-ivory hover:text-gold-light">
                    {name}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-mist" lang={isAr ? "en" : "ar"} dir={isAr ? "ltr" : "rtl"}>
                    {isAr ? c.nameEn : c.nameAr}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge tone={c.isPublished ? "success" : "muted"}>{c.isPublished ? a.common.published : a.common.hidden}</Badge>
                    {c.isFeatured ? (
                      <Badge tone="gold">
                        <Star className="me-1 size-3 fill-current" aria-hidden />
                        {a.common.featured}
                      </Badge>
                    ) : null}
                    <Link href={`${adminBase(locale)}/pieces?collection=${c.id}`} className="text-[11px] text-mist underline-offset-4 hover:text-ivory hover:underline">
                      {format(a.pieces.count, { n: formatNumber(locale, c.itemCount) })}
                    </Link>
                  </div>
                </div>
                <div className="hidden items-center gap-1.5 sm:flex">
                  <form action={moveCollectionAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="direction" value="up" />
                    <button type="submit" className="admin-icon-btn" disabled={index === 0} aria-label={`${a.common.moveUp}: ${name}`} title={a.common.moveUp}>
                      <ArrowUp className="size-4" aria-hidden />
                    </button>
                  </form>
                  <form action={moveCollectionAction}>
                    <input type="hidden" name="locale" value={locale} />
                    <input type="hidden" name="id" value={c.id} />
                    <input type="hidden" name="direction" value="down" />
                    <button
                      type="submit"
                      className="admin-icon-btn"
                      disabled={index === collections.length - 1}
                      aria-label={`${a.common.moveDown}: ${name}`}
                      title={a.common.moveDown}
                    >
                      <ArrowDown className="size-4" aria-hidden />
                    </button>
                  </form>
                </div>
                <Link href={`${base}/${c.id}`} className="admin-btn min-h-9 px-3 text-xs">
                  {a.common.edit}
                </Link>
              </li>
            );
          })}
        </ol>
      )}
    </>
  );
}
