import { notFound } from "next/navigation";
import { MoltenGold } from "@/components/motion/molten-gold";
import { isLocale } from "@/i18n/config";

/** TEMPORARY verification page for MoltenGold (owner: molten). Delete before release. */
export default async function LabMoltenPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const ar = locale === "ar";

  return (
    <div className="bg-plum text-pearl">
      {/* 1. Full-viewport dark field with a hero headline (legibility check) */}
      <section data-lab="hero" className="relative flex min-h-svh items-end overflow-hidden bg-night">
        <MoltenGold />
        <div className="shell relative z-10 pb-24 pt-40">
          <h1 className="font-display text-[clamp(3.5rem,10vw,8.5rem)] leading-[0.95] text-pearl">
            {ar ? "ذهبٌ يُسكب باليد" : "Gold, poured by hand"}
          </h1>
          <p className="mt-8 max-w-xl text-[1.0625rem] leading-relaxed text-pearl/75">
            {ar
              ? "مصوغات ذهبية تُشغل يدوياً في بغداد، لتُلبس العمر كله وتُورَّث من بعده."
              : "Hand-finished gold from Baghdad, made to be worn for a lifetime and handed down."}
          </p>
          <div className="mt-10 flex gap-4">
            <a href="#bright" className="btn btn-primary">{ar ? "المجموعات" : "Collections"}</a>
            <a href="#variants" className="btn btn-ghost">{ar ? "واتساب" : "WhatsApp"}</a>
          </div>
        </div>
      </section>

      {/* 2. Bright tone */}
      <section id="bright" data-lab="bright" className="shell grid gap-10 py-24 lg:grid-cols-[2fr_1fr]">
        <div className="relative h-[26rem] overflow-hidden rounded-sm">
          <MoltenGold tone="bright" />
        </div>
        <div className="relative mx-auto h-[26rem] w-[18rem] overflow-hidden" style={{ clipPath: "url(#lab-arch)" }}>
          <MoltenGold tone="bright" />
        </div>
        <svg width="0" height="0" aria-hidden="true" className="absolute">
          <clipPath id="lab-arch" clipPathUnits="objectBoundingBox">
            <path d="M0,1 L0,0.36 C0,0.151 0.3,0.043 0.5,0 C0.7,0.043 1,0.151 1,0.36 L1,1 Z" />
          </clipPath>
        </svg>
      </section>

      {/* 3. Variants: intensity, paused, non-interactive, scale */}
      <section id="variants" data-lab="variants" className="shell grid gap-6 pb-32 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "intensity 0.3", props: { intensity: 0.3 } },
          { label: "intensity 0.95", props: { intensity: 0.95 } },
          { label: "paused", props: { paused: true } },
          { label: "interactive=false, scale 1.8", props: { interactive: false, scale: 1.8 } },
        ].map((v) => (
          <figure key={v.label} className="relative h-72 overflow-hidden">
            <MoltenGold {...v.props} />
            <figcaption className="absolute bottom-3 start-3 text-sm text-pearl/80">{v.label}</figcaption>
          </figure>
        ))}
      </section>
    </div>
  );
}
