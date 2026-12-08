import { adminBase } from "@/lib/auth/admin-path";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Logo } from "@/components/brand/logo";
import { LoginForm } from "@/components/admin/login-form";
import { getAdminDictionary } from "@/i18n/admin";
import { isLocale } from "@/i18n/config";
import { getCurrentAdmin } from "@/lib/auth/session";

export const instant = false;

export async function generateMetadata({ params }: PageProps<"/[locale]/admin/login">): Promise<Metadata> {
  const { locale } = await params;
  return { title: getAdminDictionary(isLocale(locale) ? locale : "ar").login.title };
}

export default async function LoginPage({ params, searchParams }: PageProps<"/[locale]/admin/login">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (await getCurrentAdmin()) redirect(`${adminBase(locale)}`);
  const { next } = await searchParams;
  const a = getAdminDictionary(locale);

  return (
    <main id="main" className="relative grid min-h-dvh place-items-center overflow-hidden bg-ink px-5 py-16">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_0%,rgba(198,161,91,0.10),transparent_70%)]"
      />
      <div className="relative w-full max-w-sm">
        <div className="mb-10 flex justify-center">
          <Logo locale={locale} />
        </div>
        <div className="admin-card p-7 sm:p-8">
          <h1 className="font-display text-3xl font-light text-ivory [:lang(ar)_&]:text-2xl">{a.login.title}</h1>
          <p className="mb-7 mt-2 text-sm text-mist">{a.login.subtitle}</p>
          <LoginForm locale={locale} next={typeof next === "string" ? next : ""} t={a.login} />
        </div>
        <p className="mt-8 text-center">
          <Link href={`/${locale}`} className="link-line text-xs text-mist hover:text-ivory">
            {a.login.back}
          </Link>
        </p>
      </div>
    </main>
  );
}
