import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Phone } from "lucide-react";
import { Loupe } from "@/components/motion/loupe";
import { Magnetic } from "@/components/motion/magnetic";
import { Sheen } from "@/components/motion/sheen";
import { Eyebrow } from "@/components/ui/typography";
import { isLocale } from "@/i18n/config";

/** TEMPORARY verification page for the interaction components (owner: interaction). Delete before release. */
const COPY = {
  ar: {
    title: "مختبر التفاعل",
    cursor: "المؤشر الذهبي",
    link: "رابط نصي",
    button: "زر",
    disabled: "زر معطّل",
    card: "بطاقة قطعة",
    view: "عرض",
    field: "اكتب هنا",
    magnetic: "أزرار مغناطيسية",
    collections: "المجموعات",
    call: "اتصل بنا",
    loupe: "عدسة الصائغ",
    hint: "مرّر للتكبير",
    sheen: "لمعان",
    sheenText: "ضوء ناعم يتبع المؤشر على السطح.",
  },
  en: {
    title: "Interaction lab",
    cursor: "Gold cursor",
    link: "A text link",
    button: "A button",
    disabled: "Disabled button",
    card: "Piece card",
    view: "View",
    field: "Type here",
    magnetic: "Magnetic calls to action",
    collections: "Collections",
    call: "Call us",
    loupe: "Jeweler's loupe",
    hint: "Hover to magnify",
    sheen: "Sheen",
    sheenText: "A soft light follows the pointer across the surface.",
  },
} as const;

export default async function LabInteractionPage({ params }: PageProps<"/[locale]/lab-interaction">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const c = COPY[locale];

  return (
    <div className="shell space-y-24 pt-32 pb-40">
      <h1 className="display text-5xl text-ivory">{c.title}</h1>

      {/* 1 — cursor targets */}
      <section id="cursor" className="space-y-8">
        <Eyebrow>{c.cursor}</Eyebrow>
        <div className="flex flex-wrap items-center gap-8">
          <a id="lab-link" href="#cursor" className="link-line text-gold-light">
            {c.link}
          </a>
          <button id="lab-button" type="button" className="btn btn-outline">
            {c.button}
          </button>
          <button id="lab-disabled" type="button" className="btn btn-outline" disabled>
            {c.disabled}
          </button>
          <input id="lab-input" className="field max-w-64" placeholder={c.field} aria-label={c.field} />
          <select id="lab-select" className="field max-w-40" aria-label="select">
            <option>18K</option>
            <option>21K</option>
          </select>
        </div>
        <div className="grid gap-6 sm:grid-cols-3">
          <Link id="lab-view" href={`/${locale}/collections/rings`} data-cursor="view" data-cursor-label={c.view} className="group block">
            <div className="relative aspect-[4/5] overflow-hidden bg-ink-2">
              <Image src="/samples/rings/ring-02-a.webp" alt="" fill sizes="30vw" className="object-cover" />
            </div>
            <p className="mt-3 text-ivory">{c.card}</p>
          </Link>
          <div id="lab-drag" data-cursor="drag" className="relative aspect-[4/5] overflow-hidden bg-ink-2">
            <Image src="/samples/necklaces/necklace-01-a.webp" alt="" fill sizes="30vw" className="object-cover" />
          </div>
          <div id="lab-plain" className="relative aspect-[4/5] overflow-hidden bg-ink-3" />
        </div>
      </section>

      {/* 2 — magnetic */}
      <section id="magnetic" className="space-y-8">
        <Eyebrow>{c.magnetic}</Eyebrow>
        <div className="flex flex-wrap items-center gap-6">
          <Magnetic>
            <Link id="lab-mag-gold" href={`/${locale}/collections`} className="btn btn-gold">
              {c.collections}
              <ArrowUpRight className="size-4 flip-rtl" aria-hidden="true" />
            </Link>
          </Magnetic>
          <Magnetic strength={0.5}>
            <a id="lab-mag-outline" href="tel:+9640000000" className="btn btn-outline">
              <Phone className="size-4" aria-hidden="true" />
              {c.call}
            </a>
          </Magnetic>
          <Magnetic className="inline-flex rounded-full border border-gold/30 p-1.5">
            <button id="lab-mag-button" type="button" className="btn btn-gold">
              {c.button}
            </button>
          </Magnetic>
        </div>
      </section>

      {/* 3 — loupe: landscape photos in portrait and wide boxes (strong object-cover cropping) */}
      <section id="loupe" className="space-y-8">
        <Eyebrow>{c.loupe}</Eyebrow>
        <div className="grid items-start gap-8 lg:grid-cols-[2fr_3fr]">
          <div id="lab-loupe-portrait" className="relative aspect-[3/4] overflow-hidden rounded-t-[999px] bg-ink-2">
            <Loupe src="/samples/rings/ring-02-a.webp" hint={c.hint} className="absolute inset-0">
              <Image src="/samples/rings/ring-02-a.webp" alt="" fill sizes="40vw" className="object-cover" />
            </Loupe>
          </div>
          <div id="lab-loupe-wide" className="relative aspect-[16/7] bg-ink-2">
            <Loupe src="/samples/hero/hero-01.webp" zoom={3}>
              <Image src="/samples/hero/hero-01.webp" alt="" fill sizes="60vw" className="object-cover object-[30%_70%]" />
            </Loupe>
          </div>
        </div>
      </section>

      {/* 4 — sheen */}
      <section id="sheen" className="space-y-8">
        <Eyebrow>{c.sheen}</Eyebrow>
        <div className="grid gap-8 sm:grid-cols-2">
          <Sheen sweep className="relative aspect-[4/3] overflow-hidden rounded-t-[40%] bg-ink-2">
            <Image id="lab-sheen-photo" src="/samples/covers/rings.webp" alt="" fill sizes="45vw" className="object-cover" />
          </Sheen>
          <Sheen className="flex flex-col justify-end gap-3 border border-line bg-ink-2 p-10">
            <p id="lab-sheen-card" className="display text-6xl text-gilded">
              {c.sheen}
            </p>
            <p className="text-mist">{c.sheenText}</p>
          </Sheen>
        </div>
      </section>
    </div>
  );
}
