import { adminBase } from "@/lib/auth/admin-path";
import { ArrowDown, ArrowUp, Gem, Plus, Search, Star } from "lucide-react";
import type { Metadata } from "next";
import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, AdminPageHeader, Notice } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { format, formatNumber } from "@/i18n/format";
import { movePieceAction } from "@/lib/actions/pieces";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminCollections, getAdminPieces } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/pieces">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").pieces.title };
}

function one(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value)?.slice(0, 100) ?? "";
}

export default async function PiecesPage({ params, searchParams }: PageProps<"/[locale]/admin/pieces">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const sp = await searchParams;
  const filters = { q: one(sp.q), collection: one(sp.collection), status: one(sp.status) };
  const [pieces, collections] = await Promise.all([getAdminPieces(filters), getAdminCollections()]);
  const base = `${adminBase(locale)}`;
  const filtered = Boolean(filters.q || filters.collection || filters.status);
  const isAr = locale === "ar";

  // Position of each piece within its collection, to disable the first "up" / last "down" buttons.
  const groupSizes = new Map<string, number>();
  const groupIndex = new Map<string, number>();
  if (!filtered) {
    for (const p of pieces) {
      const key = p.collection?.id ?? "none";
      groupIndex.set(p.id, groupSizes.get(key) ?? 0);
      groupSizes.set(key, (groupSizes.get(key) ?? 0) + 1);
    }
  }

  const statusOptions = [
    { value: "", label: a.common.all },
    { value: "published", label: a.common.published },
    { value: "draft", label: a.common.draft },
    { value: "featured", label: a.common.featured },
    { value: "nophotos", label: a.pieces.withoutPhotos },
  ];

  return (
    <>
      <AdminPageHeader
        title={a.pieces.title}
        description={format(a.pieces.count, { n: formatNumber(locale, pieces.length) })}
        actions={
          <Link href={`${base}/pieces/new`} className="admin-btn admin-btn-primary">
            <Plus className="size-4" aria-hidden />
            {a.pieces.new}
          </Link>
        }
      />

      {one(sp.deleted) ? <Notice tone="success" className="mb-6">{a.pieces.deleted}</Notice> : null}

      <Form action={`${base}/pieces`} className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]" role="search">
        <label className="relative">
          <span className="sr-only">{a.common.search}</span>
          <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto size-4 text-mist" aria-hidden />
          <input name="q" defaultValue={filters.q} placeholder={a.common.search} className="admin-input ps-9" type="search" />
        </label>
        <label>
          <span className="sr-only">{a.pieces.collection}</span>
          <select name="collection" defaultValue={filters.collection} className="admin-input min-w-44">
            <option value="">{a.pieces.filterCollection}</option>
            {collections.map((c) => (
              <option key={c.id} value={c.id}>
                {isAr ? c.nameAr : c.nameEn}
              </option>
            ))}
            <option value="none">{a.pieces.noCollection}</option>
          </select>
        </label>
        <label>
          <span className="sr-only">{a.common.status}</span>
          <select name="status" defaultValue={filters.status} className="admin-input min-w-36">
            {statusOptions.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" className="admin-btn flex-1">
            {a.common.apply}
          </button>
          {filtered ? (
            <Link href={`${base}/pieces`} className="admin-btn">
              {a.common.clear}
            </Link>
          ) : null}
        </div>
      </Form>

      {pieces.length === 0 ? (
        <p className="admin-card p-8 text-center text-sm text-mist">{filtered ? a.common.noResults : a.overview.none}</p>
      ) : (
        <ul className="divide-y divide-[#241f18] border border-[#241f18] bg-ink-2">
          {pieces.map((piece) => {
            const index = groupIndex.get(piece.id) ?? 0;
            const size = groupSizes.get(piece.collection?.id ?? "none") ?? 0;
            const title = isAr ? piece.titleAr : piece.titleEn;
            const other = isAr ? piece.titleEn : piece.titleAr;
            return (
              <li key={piece.id} className="flex items-center gap-4 p-3 sm:p-4">
                <Link
                  href={`${base}/pieces/${piece.id}`}
                  className="relative size-16 shrink-0 overflow-hidden bg-ink"
                  tabIndex={-1}
                  aria-hidden
                >
                  {piece.thumbnail ? (
                    <Image src={piece.thumbnail.url} alt="" fill sizes="64px" quality={70} className="object-cover" />
                  ) : (
                    <Gem className="absolute inset-0 m-auto size-5 text-gold/40" />
                  )}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link href={`${base}/pieces/${piece.id}`} className="block truncate text-sm text-ivory hover:text-gold-light">
                    {title}
                  </Link>
                  <p className="mt-0.5 truncate text-xs text-mist" lang={isAr ? "en" : "ar"} dir={isAr ? "ltr" : "rtl"}>
                    {other}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    <Badge tone={piece.isPublished ? "success" : "muted"}>
                      {piece.isPublished ? a.common.published : a.common.draft}
                    </Badge>
                    {piece.isFeatured ? (
                      <Badge tone="gold">
                        <Star className="me-1 size-3 fill-current" aria-hidden />
                        {a.common.featured}
                      </Badge>
                    ) : null}
                    <Badge tone={piece.imageCount === 0 ? "danger" : "muted"}>
                      {format(a.pieces.photoCount, { n: formatNumber(locale, piece.imageCount) })}
                    </Badge>
                    <span className="text-[11px] text-mist">
                      {piece.collection ? (isAr ? piece.collection.nameAr : piece.collection.nameEn) : a.pieces.noCollection}
                    </span>
                    {piece.referenceNumber ? (
                      <span className="text-[11px] text-mist" dir="ltr">
                        · {piece.referenceNumber}
                      </span>
                    ) : null}
                  </div>
                </div>
                {!filtered ? (
                  <div className="hidden items-center gap-1.5 sm:flex">
                    <form action={movePieceAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={piece.id} />
                      <input type="hidden" name="direction" value="up" />
                      <button type="submit" className="admin-icon-btn" disabled={index === 0} aria-label={`${a.common.moveUp}: ${title}`} title={a.common.moveUp}>
                        <ArrowUp className="size-4" aria-hidden />
                      </button>
                    </form>
                    <form action={movePieceAction}>
                      <input type="hidden" name="locale" value={locale} />
                      <input type="hidden" name="id" value={piece.id} />
                      <input type="hidden" name="direction" value="down" />
                      <button
                        type="submit"
                        className="admin-icon-btn"
                        disabled={index >= size - 1}
                        aria-label={`${a.common.moveDown}: ${title}`}
                        title={a.common.moveDown}
                      >
                        <ArrowDown className="size-4" aria-hidden />
                      </button>
                    </form>
                  </div>
                ) : null}
                <Link href={`${base}/pieces/${piece.id}`} className="admin-btn min-h-9 px-3 text-xs">
                  {a.common.edit}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
