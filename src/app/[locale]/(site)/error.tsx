"use client";

import Link from "next/link";
import { useEffect } from "react";
import { GemMark } from "@/components/brand/logo";
import { useI18n } from "@/components/providers";

export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  const { locale, t } = useI18n();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="shell flex min-h-[70vh] flex-col items-center justify-center pt-32 pb-24 text-center">
      <GemMark className="size-14 text-gold/70" strokeWidth={0.8} />
      <h1 className="display mt-10 text-5xl text-ivory sm:text-6xl">{t.error.title}</h1>
      <p className="mt-5 max-w-md text-mist">{t.error.text}</p>
      <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
        <button type="button" onClick={() => retry()} className="btn btn-gold">
          {t.error.retry}
        </button>
        <Link href={`/${locale}`} className="btn btn-outline">
          {t.nav.home}
        </Link>
      </div>
    </section>
  );
}
