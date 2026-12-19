import { ArchFrame, ArchImage } from "@/components/motion/arch";
import { ArchPathDemo, ArchPathTall } from "./arch-path-demo";

/** Temporary verification page for the arch system (owner: arch). Delete before release. */
export default async function LabArchPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const ar = locale === "ar";
  const ratios = [
    { label: "1:1", cls: "aspect-square", src: "/samples/rings/ring-02-a.webp" },
    { label: "3:4", cls: "aspect-[3/4]", src: "/samples/necklaces/necklace-01-a.webp" },
    { label: "2:3", cls: "aspect-[2/3]", src: "/samples/covers/rings.webp" },
    { label: "9:16", cls: "aspect-[9/16]", src: "/samples/hero/hero-01.webp" },
  ];

  return (
    <div className="shell space-y-28 pb-40 pt-36">
      <header className="max-w-2xl">
        <p className="eyebrow">Lab · arch</p>
        <h1 className="display mt-4 text-5xl sm:text-6xl">{ar ? "قوس مذهّب" : "The gilded arch"}</h1>
        <p className="mt-6 text-mist">
          {ar
            ? "قوس مدبّب رباعي المراكز، يرسم خطه الذهبي ثم ينفتح على الصورة."
            : "A four-centred pointed arch that draws its gold line, then opens onto the photograph."}
        </p>
      </header>

      {/* Above the fold: reveal on load */}
      <section aria-label="load reveal" className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-10">
        {ratios.map((r, i) => (
          <figure key={r.label}>
            <ArchImage src={r.src} alt="" sizes="(min-width: 40rem) 22vw, 45vw" className={r.cls} reveal="load" delay={i * 0.12} />
            <figcaption className="mt-3 text-sm text-mist">pointed · {r.label} · load</figcaption>
          </figure>
        ))}
      </section>

      <section aria-label="round" className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-10">
        {ratios.map((r, i) => (
          <figure key={r.label}>
            <ArchImage src={r.src} alt="" sizes="(min-width: 40rem) 22vw, 45vw" className={r.cls} shape="round" delay={i * 0.1} />
            <figcaption className="mt-3 text-sm text-mist">round · {r.label} · view</figcaption>
          </figure>
        ))}
      </section>

      <section aria-label="gap" className="grid grid-cols-2 gap-6 sm:grid-cols-4 sm:gap-10">
        {[
          { gap: 8, shape: "pointed" as const },
          { gap: 10, shape: "pointed" as const },
          { gap: 12, shape: "pointed" as const },
          { gap: 10, shape: "round" as const },
        ].map((g, i) => (
          <figure key={i}>
            <ArchImage
              src={ratios[i].src}
              alt=""
              sizes="(min-width: 40rem) 22vw, 45vw"
              className="aspect-[3/4]"
              gap={g.gap}
              shape={g.shape}
              delay={i * 0.1}
            />
            <figcaption className="mt-3 text-sm text-mist">
              {g.shape} · gap {g.gap}
            </figcaption>
          </figure>
        ))}
      </section>

      <section aria-label="wide" className="grid gap-10 lg:grid-cols-2">
        <figure>
          <ArchImage src="/samples/store/store-01.webp" alt="" sizes="(min-width: 64rem) 45vw, 90vw" className="aspect-video" />
          <figcaption className="mt-3 text-sm text-mist">pointed · 16:9</figcaption>
        </figure>
        <figure>
          <ArchImage src="/samples/editorial/editorial-01.webp" alt="" sizes="(min-width: 64rem) 45vw, 90vw" className="aspect-video" shape="round" gap={10} />
          <figcaption className="mt-3 text-sm text-mist">round · 16:9 · gap 10</figcaption>
        </figure>
      </section>

      <section aria-label="overlay, hover, parallax" className="grid items-end gap-10 sm:grid-cols-3">
        <a href="#" className="group block">
          <ArchImage
            src="/samples/sets/set-01-a.webp"
            alt=""
            sizes="(min-width: 40rem) 30vw, 90vw"
            className="arch-hover-zoom aspect-[3/4]"
            gap={10}
          >
            <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0e070c]/85 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 text-pearl">
              <p className="display text-3xl">{ar ? "الأطقم" : "Sets"}</p>
              <p className="mt-1 text-sm text-pearl/70">{ar ? "١٢ قطعة" : "12 pieces"}</p>
            </div>
          </ArchImage>
          <p className="mt-3 text-sm text-mist">overlay · hover zoom · gap 10</p>
        </a>
        <figure>
          <ArchImage src="/samples/hero/hero-02.webp" alt="" sizes="(min-width: 40rem) 30vw, 90vw" className="h-[34rem]" parallax={0.08} />
          <figcaption className="mt-3 text-sm text-mist">parallax 0.08 · h-[34rem]</figcaption>
        </figure>
        <figure>
          <ArchImage src="/samples/rings/ring-04-a.webp" alt="" sizes="(min-width: 40rem) 30vw, 90vw" ratio="2/3" reveal="none" />
          <figcaption className="mt-3 text-sm text-mist">reveal none · ratio 2/3</figcaption>
        </figure>
      </section>

      <section aria-label="ArchFrame with custom media" className="grid gap-10 sm:grid-cols-3">
        <figure>
          <ArchFrame className="aspect-[3/4]" outlineClassName="text-pearl/60" windowClassName="[--arch-fill:#2a1c26]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,#f2d597_0%,#c5a059_30%,#170d14_75%)]" />
          </ArchFrame>
          <figcaption className="mt-3 text-sm text-mist">ArchFrame · gradient media · pearl line</figcaption>
        </figure>
        <figure>
          <ArchImage src="/samples/necklaces/necklace-02-a.webp" alt="" sizes="(min-width: 40rem) 30vw, 90vw" className="aspect-[3/4]" outline={false} />
          <figcaption className="mt-3 text-sm text-mist">no outline</figcaption>
        </figure>
        <figure>
          <ArchImage src="/samples/rings/ring-03-a.webp" alt="" sizes="(min-width: 40rem) 30vw, 90vw" className="aspect-[3/4]" gild={false} />
          <figcaption className="mt-3 text-sm text-mist">gild off</figcaption>
        </figure>
      </section>

      <section aria-label="archPath" className="space-y-10">
        <h2 className="display text-4xl">archPath</h2>
        <ArchPathDemo src="/samples/covers/rings.webp" />
        <div className="grid grid-cols-2 gap-8 sm:w-1/2">
          <figure>
            <ArchImage src="/samples/hero/hero-01.webp" alt="" sizes="25vw" className="aspect-[9/16]" outline={false} reveal="none" />
            <figcaption className="mt-2 text-xs text-mist">CSS mask · 9:16</figcaption>
          </figure>
          <figure>
            <ArchPathTall src="/samples/hero/hero-01.webp" />
            <figcaption className="mt-2 text-xs text-mist">archPath(0, archSpring(9, 16))</figcaption>
          </figure>
        </div>
      </section>
    </div>
  );
}
