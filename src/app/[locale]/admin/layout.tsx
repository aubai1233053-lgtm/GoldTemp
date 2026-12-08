import type { Metadata } from "next";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";

// The dashboard is rendered per request behind authentication; it has no static shell to validate.
export const instant = false;

export async function generateMetadata({ params }: LayoutProps<"/[locale]/admin">): Promise<Metadata> {
  const { locale } = await params;
  const a = getAdminDictionary(isLocale(locale) ? locale : "ar");
  return {
    title: { default: a.nav.brand, template: `%s · ${a.nav.brand}` },
    robots: { index: false, follow: false, nocache: true },
  };
}

export default function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  return children;
}
