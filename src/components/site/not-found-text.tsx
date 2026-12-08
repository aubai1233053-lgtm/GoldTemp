"use client";

import Link from "next/link";
import { useI18n } from "@/components/providers";

/** not-found.tsx receives no params, so the localized copy is read from the client i18n context. */
export function NotFoundText() {
  const { locale, t } = useI18n();
  return (
    <>
      <h1 className="display mt-6 text-4xl text-ivory sm:text-5xl">{t.notFound.title}</h1>
      <p className="mx-auto mt-6 max-w-md text-mist">{t.notFound.text}</p>
      <Link href={`/${locale}`} className="btn btn-outline mt-12">
        {t.notFound.home}
      </Link>
    </>
  );
}
