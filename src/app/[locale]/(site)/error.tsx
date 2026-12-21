"use client";

import Link from "next/link";
import { useEffect } from "react";
import { GemMark } from "@/components/brand/logo";
import { Magnetic } from "@/components/motion/magnetic";
import { useI18n } from "@/components/providers";
import { Doorway } from "@/components/site/not-found-text";
import { PageHydrated } from "@/components/site/page-hydrated";

export default function SiteError({ error, retry }: { error: unknown; retry: () => void }) {
  const { locale, t } = useI18n();

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="nf relative isolate flex min-h-[100svh] items-center justify-center overflow-clip pt-32 pb-24">
      <div aria-hidden="true" className="nf-aura" />
      <div className="shell relative flex flex-col items-center text-center">
        <Doorway className="nf-doorway nf-doorway--small" tone="calm">
          <GemMark className="size-14 text-gold/80 sm:size-16" strokeWidth={0.7} />
        </Doorway>
        <h1 className="display mt-12 text-5xl text-ivory sm:text-6xl [:lang(ar)_&]:text-[2.75rem] sm:[:lang(ar)_&]:text-6xl">{t.error.title}</h1>
        <p className="mt-5 max-w-md leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">{t.error.text}</p>
        <div className="mt-11 flex flex-wrap items-center justify-center gap-4">
          <Magnetic className="inline-flex">
            <button type="button" onClick={() => retry()} className="btn btn-gold min-h-14 px-8">
              {t.error.retry}
            </button>
          </Magnetic>
          <Magnetic className="inline-flex">
            <Link href={`/${locale}`} className="btn btn-outline min-h-14 px-8">
              {t.nav.home}
            </Link>
          </Magnetic>
        </div>
      </div>
      <PageHydrated />
    </section>
  );
}
