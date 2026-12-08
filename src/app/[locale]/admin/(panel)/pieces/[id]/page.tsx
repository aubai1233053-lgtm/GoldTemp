import { adminBase } from "@/lib/auth/admin-path";
import { ExternalLink, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ConfirmButton, Section } from "@/components/admin/form";
import { PieceForm } from "@/components/admin/piece-form";
import { PieceImages } from "@/components/admin/piece-images";
import { AdminPageHeader, Notice } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { deletePieceAction } from "@/lib/actions/pieces";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminCollections, getAdminPiece } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/pieces/[id]">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").pieces.edit };
}

export default async function EditPiecePage({ params, searchParams }: PageProps<"/[locale]/admin/pieces/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const [piece, collections, sp] = await Promise.all([getAdminPiece(id), getAdminCollections(), searchParams]);
  if (!piece) notFound();
  const isAr = locale === "ar";
  const visible = piece.isPublished && piece.collectionPublished && piece.images.length > 0;

  return (
    <>
      <AdminPageHeader
        title={isAr ? piece.titleAr : piece.titleEn}
        description={a.pieces.edit}
        back={{ href: `${adminBase(locale)}/pieces`, label: a.pieces.title }}
        actions={
          visible ? (
            <a href={`/${locale}/jewelry/${piece.slug}`} target="_blank" rel="noopener" className="admin-btn">
              <ExternalLink className="size-4" aria-hidden />
              {a.common.viewOnSite}
            </a>
          ) : null
        }
      />

      {sp.created ? <Notice tone="success" className="mb-6">{a.pieces.created}</Notice> : null}

      <div className="flex flex-col gap-6">
        <Section id="photos" title={a.pieces.photos} description={a.pieces.photosHelp}>
          <PieceImages pieceId={piece.id} images={piece.images} locale={locale} t={{ pieces: a.pieces, image: a.image, common: a.common }} />
        </Section>

        <PieceForm locale={locale} a={a} piece={piece} collections={collections} />

        <section className="flex flex-wrap items-center justify-between gap-4 border border-danger/25 p-5">
          <p className="text-sm text-mist">{a.common.confirmDelete}</p>
          <form action={deletePieceAction}>
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="id" value={piece.id} />
            <ConfirmButton message={a.common.confirmDelete}>
              <Trash2 className="size-4" aria-hidden />
              {a.pieces.deletePiece}
            </ConfirmButton>
          </form>
        </section>
      </div>
    </>
  );
}
