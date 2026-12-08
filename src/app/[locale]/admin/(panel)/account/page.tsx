import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ChangePasswordForm, SignOutOthersForm } from "@/components/admin/account-forms";
import { AdminPageHeader } from "@/components/admin/ui";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/session";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/account">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").account.title };
}

export default async function AccountPage({ params }: PageProps<"/[locale]/admin/account">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const admin = await requireAdmin(locale);
  const a = getAdminDictionary(locale);

  return (
    <>
      <AdminPageHeader
        title={a.account.title}
        description={
          <>
            {a.account.email}: <span dir="ltr" className="text-ivory">{admin.email}</span>
          </>
        }
      />
      <div className="flex flex-col gap-6">
        <ChangePasswordForm locale={locale} t={a.account} common={a.common} />
        <SignOutOthersForm locale={locale} t={a.account} />
      </div>
    </>
  );
}
