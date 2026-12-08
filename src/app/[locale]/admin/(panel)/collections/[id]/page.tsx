import { adminBase } from "@/lib/auth/admin-path";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/admin/collection-form";
import { DeleteCollectionForm } from "@/components/admin/delete-collection-form";
import { AdminPageHeader, Notice } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminCollection } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/collections/[id]">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").collections.edit };
}

export default async function EditCollectionPage({ params, searchParams }: PageProps<"/[locale]/admin/collections/[id]">) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const [collection, sp] = await Promise.all([getAdminCollection(id), searchParams]);
  if (!collection) notFound();
  const isAr = locale === "ar";

  return (
    <>
      <AdminPageHeader
        title={isAr ? collection.nameAr : collection.nameEn}
        description={a.collections.edit}
        back={{ href: `${adminBase(locale)}/collections`, label: a.collections.title }}
        actions={
          <>
            <Link href={`${adminBase(locale)}/pieces/new?collection=${collection.id}`} className="admin-btn">
              <Plus className="size-4" aria-hidden />
              {a.overview.addPiece}
            </Link>
            {collection.isPublished ? (
              <a href={`/${locale}/collections/${collection.slug}`} target="_blank" rel="noopener" className="admin-btn">
                <ExternalLink className="size-4" aria-hidden />
                {a.common.viewOnSite}
              </a>
            ) : null}
          </>
        }
      />
      {sp.created ? <Notice tone="success" className="mb-6">{a.collections.created}</Notice> : null}
      <div className="flex flex-col gap-6">
        <CollectionForm locale={locale} a={a} collection={collection} />
        <DeleteCollectionForm
          locale={locale}
          id={collection.id}
          label={a.collections.deleteCollection}
          confirm={a.common.confirmDelete}
          icon={<Trash2 className="size-4" aria-hidden />}
        />
      </div>
    </>
  );
}
