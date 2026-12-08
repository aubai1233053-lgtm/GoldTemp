import { adminBase } from "@/lib/auth/admin-path";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionForm } from "@/components/admin/collection-form";
import { AdminPageHeader } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/session";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/collections/new">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").collections.new };
}

export default async function NewCollectionPage({ params }: PageProps<"/[locale]/admin/collections/new">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireAdmin(locale);
  const a = getAdminDictionary(locale);
  return (
    <>
      <AdminPageHeader title={a.collections.new} back={{ href: `${adminBase(locale)}/collections`, label: a.collections.title }} />
      <CollectionForm locale={locale} a={a} collection={null} />
    </>
  );
}
