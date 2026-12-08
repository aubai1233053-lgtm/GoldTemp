import { adminBase } from "@/lib/auth/admin-path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PieceForm } from "@/components/admin/piece-form";
import { AdminPageHeader, Notice } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/session";
import { getAdminCollections } from "@/lib/data/admin";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/pieces/new">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").pieces.new };
}

export default async function NewPiecePage({ params, searchParams }: PageProps<"/[locale]/admin/pieces/new">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  const [collections, sp] = await Promise.all([getAdminCollections(), searchParams]);
  const requested = typeof sp.collection === "string" ? sp.collection : undefined;

  return (
    <>
      <AdminPageHeader title={a.pieces.new} back={{ href: `${adminBase(locale)}/pieces`, label: a.pieces.title }} />
      <Notice className="mb-6">{a.pieces.saveFirst}</Notice>
      <PieceForm
        locale={locale}
        a={a}
        piece={null}
        collections={collections}
        defaultCollectionId={collections.some((c) => c.id === requested) ? requested : undefined}
      />
    </>
  );
}
