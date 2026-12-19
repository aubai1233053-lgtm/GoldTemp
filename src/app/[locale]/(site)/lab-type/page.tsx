// TEMPORARY verification route for the "type" motion components — delete before shipping.
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Marquee } from "@/components/motion/marquee";
import { ScrollFill } from "@/components/motion/scroll-fill";
import { SplitReveal } from "@/components/motion/split-reveal";
import { ImageReveal, Reveal } from "@/components/ui/reveal";
import { isLocale, pick } from "@/i18n/config";
import { DEFAULT_COLLECTIONS, DEFAULT_SETTINGS } from "@/lib/defaults";

export default async function LabTypePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const s = DEFAULT_SETTINGS;
  const ar = locale === "ar";

  return (
    <div className="pb-[60vh]">
      {/* 1. Hero-size headline, trigger load */}
      <section className="bg-plum pt-40 pb-24 text-pearl">
        <div className="shell">
          <SplitReveal
            as="h1"
            trigger="load"
            delay={0.2}
            text={pick(locale, s.heroTitleAr, s.heroTitleEn)}
            className="display text-[3.4rem] sm:text-7xl lg:text-[8.5rem] [:lang(ar)_&]:lg:text-[6.5rem]"
            id="lab-hero"
          />
          <p className="mt-10 max-w-xl text-mist">{pick(locale, s.heroDescriptionAr, s.heroDescriptionEn)}</p>
        </div>
      </section>

      {/* 2. Glyph clipping test at 6rem (both scripts, whatever the locale) */}
      <section className="shell overflow-x-clip py-20" id="lab-glyphs">
        <SplitReveal as="h2" trigger="load" text="حيث يتحول الذهب إلى فن" className="display text-[6rem] text-ivory" style={{ fontFamily: "var(--font-ruqaa)", lineHeight: 1.3 }} />
        <SplitReveal as="h2" trigger="load" text="Where Gold *Becomes Art*" className="display mt-6 text-[6rem] text-ivory" style={{ fontFamily: "var(--font-bodoni)", lineHeight: 0.96 }} />
        <p className="display mt-6 text-[6rem] text-ivory" style={{ fontFamily: "var(--font-ruqaa)", lineHeight: 1.3 }}>حيث يتحول الذهب إلى فن</p>
        <p className="display mt-6 text-[6rem] text-ivory" style={{ fontFamily: "var(--font-bodoni)", lineHeight: 0.96 }}>
          Where Gold <em className="text-molten italic">Becomes Art</em>
        </p>
      </section>

      {/* 3. Marquee of collection links */}
      <section className="border-y border-line py-10" id="lab-marquee">
        <Marquee label={ar ? "المجموعات" : "Collections"} duration={30} className="[--mq-gap:4rem]">
          {DEFAULT_COLLECTIONS.map((c) => (
            <Link key={c.slug} href={`/${locale}/collections/${c.slug}`} className="display inline-flex items-center gap-16 text-6xl text-transparent [-webkit-text-stroke:1px_var(--color-gold)] hover:text-gold sm:text-8xl">
              <span>{ar ? c.nameAr : c.nameEn}</span>
              <span aria-hidden="true" className="inline-block size-3 rotate-45 bg-gold" />
            </Link>
          ))}
        </Marquee>
      </section>

      {/* 4. Line mode, trigger view */}
      <section className="shell py-32" id="lab-lines">
        <SplitReveal
          as="h2"
          by="line"
          text={ar ? "يحمل الذهب بريقه من جيل إلى جيل، *خاتم لوعدٍ* وقلادة لمناسبة" : "Gold carries its light from one generation to the next, *a ring for a promise*"}
          className="display max-w-5xl text-5xl text-ivory sm:text-7xl"
        />
      </section>

      {/* 5. ScrollFill */}
      <section className="shell grid gap-10 py-32 lg:grid-cols-12" id="lab-fill">
        <SplitReveal as="h2" text={pick(locale, s.introTitleAr, s.introTitleEn)} className="display text-5xl text-ivory lg:col-span-5 sm:text-6xl" />
        <ScrollFill
          text={pick(locale, s.introTextAr, s.introTextEn)}
          className="text-xl leading-[1.75] text-ivory lg:col-span-7 [:lang(ar)_&]:leading-[1.9]"
        />
      </section>

      {/* 6. Reveal + ImageReveal */}
      <section className="shell grid items-end gap-8 py-32 md:grid-cols-12" id="lab-images">
        <ImageReveal className="md:col-span-7">
          <div className="frame aspect-[4/3]">
            <Image src="/samples/hero/hero-01.webp" alt="" fill sizes="(min-width: 768px) 55vw, 100vw" className="object-cover" />
          </div>
        </ImageReveal>
        <ImageReveal delay={0.15} from="start" className="md:col-span-5">
          <div className="frame aspect-[4/5] md:-mb-20">
            <Image src="/samples/rings/ring-02-a.webp" alt="" fill sizes="(min-width: 768px) 40vw, 100vw" className="object-cover" />
          </div>
        </ImageReveal>
      </section>
      <section className="shell grid gap-8 py-20 sm:grid-cols-3" id="lab-reveal">
        {[0, 1, 2].map((i) => (
          <Reveal key={i} delay={i * 0.1} as="article" aria-label={`card ${i}`} className="border border-line p-8">
            <p className="display text-3xl text-ivory">{ar ? "قطعة مميزة" : "Exclusive piece"}</p>
            <p className="mt-4 text-mist">{pick(locale, s.storeTextAr, s.storeTextEn)}</p>
          </Reveal>
        ))}
      </section>
    </div>
  );
}
