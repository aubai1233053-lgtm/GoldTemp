import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin/admin-nav";
import { adminBase } from "@/lib/auth/admin-path";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { requireAdmin } from "@/lib/auth/session";

export const instant = false;

/** Every dashboard page is behind this server-side session check. */
export default async function PanelLayout({ children, params }: LayoutProps<"/[locale]/admin">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const admin = await requireAdmin(locale);
  const a = getAdminDictionary(locale);

  return (
    <div className="min-h-dvh bg-ink">
      <AdminNav locale={locale} email={admin.email} t={a.nav} base={adminBase(locale)} />
      <main id="main" className="px-4 pb-16 pt-8 sm:px-8 lg:ms-64 lg:pt-12">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
