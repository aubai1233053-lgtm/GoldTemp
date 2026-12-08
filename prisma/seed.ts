/**
 * Seeds the database with the store's details, the eight collections and — in an empty
 * catalogue only — illustrative sample pieces built from the licensed photographs listed in
 * src/data/sample-images.json.
 *
 * Sample pieces never receive a karat, weight, reference number, price or availability:
 * those must come from the store. Titles and descriptions only describe what the photograph shows.
 *
 *   npm run db:seed                      # idempotent; safe to run again
 *   SEED_SAMPLE_CONTENT=false npm run db:seed   # store details + collections only
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import manifest from "../src/data/sample-images.json";
import { Prisma, PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";
import { DEFAULT_COLLECTIONS, DEFAULT_SETTINGS } from "../src/lib/defaults";
import type { StoredImage } from "../src/lib/types";
import { slugify } from "../src/lib/utils";

type ManifestImage = {
  file: string;
  width: number;
  height: number;
  role: string;
  category: string | null;
  pieceKey: string | null;
  subject?: string;
  subjectAr?: string;
  dominantTone?: string;
};

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set.");
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

const images = ((manifest as { images?: ManifestImage[] }).images ?? []).filter((img) => img.file?.startsWith("/samples/"));
const withSamples = process.env.SEED_SAMPLE_CONTENT !== "false" && images.length > 0;

/** Sample photographs come from public sources; specifications printed there are not the store's. */
function cleanEn(text = ""): string {
  return text.replace(/\b\d{1,2}\s?k\s+/gi, "").replace(/\s{2,}/g, " ").trim();
}
function cleanAr(text = ""): string {
  return text.replace(/\s*عيار\s*\d{1,2}/g, "").replace(/\s{2,}/g, " ").trim();
}
/** Drops the trailing "…, on a black background" part, which describes the photograph, not the piece. */
function withoutSetting(text: string, lang: "en" | "ar"): string {
  if (lang === "en") {
    return text
      .replace(/,\s+(?:on|against|photographed against|held|resting|hanging|displayed)\b[^,]*$/i, "")
      .replace(/\s+(?:beside [^,]*?\s+)?on (?:an? )?(?:black|white|dark|pale|navy)[\w\s-]*$/i, "")
      .trim();
  }
  return text
    .replace(/،\s*(?:على|مصوّر[ةا]?|تحمله|معلّق[ةا]?|معروض[ةا]?|موضوع[ةا]?)[^،]*$/, "")
    .replace(/\s+(?:بجانب [^،]*?\s+)?على (?:خلفية|قماش) [^،]*$/, "")
    .trim();
}
function sentence(text: string, lang: "en" | "ar"): string {
  if (!text) return "";
  const t = lang === "en" ? text.charAt(0).toUpperCase() + text.slice(1) : text;
  return /[.!؟?]$/.test(t) ? t : `${t}.`;
}

function toStored(img: ManifestImage): StoredImage {
  return {
    url: img.file,
    key: null,
    width: img.width,
    height: img.height,
    altEn: cleanEn(img.subject),
    altAr: cleanAr(img.subjectAr),
  };
}

/** Short, factual names for the bundled sample photographs (descriptive only — no specifications). */
const SAMPLE_TITLES: Record<string, { en: string; ar: string }> = {
  "ring-01": { en: "Pavé Square Ring", ar: "خاتم المربّع المرصوف" },
  "ring-02": { en: "Gemstone Chevron Ring", ar: "خاتم الأحجار الملوّنة" },
  "ring-03": { en: "Inlaid Wide Ring", ar: "خاتم عريض مطعّم" },
  "ring-04": { en: "Solitaire Ring", ar: "خاتم سوليتير" },
  "wedding-band-01": { en: "Two-Tone Wedding Band", ar: "محبس زواج بلونين" },
  "wedding-band-02": { en: "Inlaid Wedding Set", ar: "طقم زواج مطعّم" },
  "wedding-band-03": { en: "Classic Wedding Bands", ar: "محبسا زواج كلاسيكيان" },
  "wedding-band-04": { en: "Plain Wedding Bands", ar: "محبسا زواج أملسان" },
  "necklace-01": { en: "Bridal Leaf Necklace", ar: "قلادة العرس بالأوراق الذهبية" },
  "necklace-02": { en: "Paperclip Chain with Diamonds", ar: "سلسلة الحلقات المستطيلة بالألماس" },
  "necklace-03": { en: "Gold Chains", ar: "سلاسل ذهبية" },
  "bracelet-01": { en: "Textured Gold Bangles", ar: "أساور ذهبية محبّبة" },
  "bracelet-02": { en: "Pearl & Gold Bridal Bracelet", ar: "سوار العروس باللؤلؤ والذهب" },
  "bracelet-03": { en: "Gold Disc & Leather Bracelet", ar: "سوار الأقراص الذهبية والجلد" },
  "bracelet-04": { en: "Filigree Flower Cuff", ar: "سوار مخرّم بزهرة" },
  "earring-01": { en: "Filigree Crescent Hoops", ar: "أقراط الهلال المخرّمة" },
  "earring-02": { en: "Square Quartz Earrings", ar: "أقراط الكوارتز المربّع" },
  "earring-03": { en: "Kyanite Drop Earrings", ar: "أقراط الكيانيت المتدلّية" },
  "earring-04": { en: "Briolette Drop Earrings", ar: "أقراط متدلّية بأحجار البريوليت" },
  "set-01": { en: "Bridal Gold Set", ar: "طقم العروس الذهبي" },
  "pendant-01": { en: "Filigree Pendant", ar: "قلادة مخرّمة" },
  "pendant-02": { en: "Enamel Peacock Pendant", ar: "قلادة الطاووس بالمينا" },
  "pendant-03": { en: "Ballet Shoe Pendant", ar: "قلادة حذاء الباليه" },
  "pendant-04": { en: "Coin & Pearl Pendant", ar: "قلادة العملة واللؤلؤ" },
  "exclusive-01": { en: "Garnet Scroll Necklace", ar: "قلادة العقيق والزخارف الحلزونية" },
  "exclusive-02": { en: "Engraved Scrollwork Piece", ar: "قطعة بزخارف محفورة يدوياً" },
};

function fallbackTitle(img: ManifestImage, key: string): { en: string; ar: string } {
  const en = withoutSetting(cleanEn(img.subject), "en").split(",")[0] ?? key;
  const ar = withoutSetting(cleanAr(img.subjectAr), "ar").split("،")[0] ?? key;
  const short = (s: string) => (s.length <= 48 ? s : `${s.slice(0, 48).replace(/\s+\S*$/, "")}`);
  return { en: short(en), ar: short(ar) };
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("• Admin: ADMIN_EMAIL / ADMIN_PASSWORD not set — skipped (use `npm run admin:create`).");
    return;
  }
  if (/^(choose-a-|change-?me|password)/i.test(password)) throw new Error("ADMIN_PASSWORD is still the placeholder from .env.example. Choose your own.");
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`ADMIN_PASSWORD must be at least ${MIN_PASSWORD_LENGTH} characters.`);
  const existing = await db.admin.findUnique({ where: { email } });
  if (existing) {
    console.log(`• Admin ${email} already exists — password unchanged.`);
    return;
  }
  await db.admin.create({ data: { email, passwordHash: await hashPassword(password), name: null } });
  console.log(`• Admin ${email} created.`);
}

function pickSettingsImages() {
  const used = new Set<string>();
  const take = (candidates: (ManifestImage | undefined)[]): StoredImage | null => {
    for (const c of candidates) {
      if (c && !used.has(c.file)) {
        used.add(c.file);
        return toStored(c);
      }
    }
    return null;
  };
  const byRole = (role: string) => images.filter((i) => i.role === role);
  const dark = images.filter((i) => i.role === "piece" && i.dominantTone === "dark");
  const landscape = (i: ManifestImage) => i.width >= i.height * 1.3;
  const portrait = (i: ManifestImage) => i.height > i.width;

  return {
    heroImage: take([...byRole("hero")]),
    editorialImage: take([...byRole("editorial"), ...byRole("hero"), ...dark.filter(landscape)]),
    introImage: take([...byRole("intro"), ...byRole("brand"), ...dark.filter(landscape)]),
    storeImage: take([...byRole("store"), ...dark.filter(landscape), ...dark]),
    aboutImage: take([...byRole("about"), ...byRole("hero"), ...dark.filter(landscape)]),
    aboutImage2: take([...byRole("detail"), ...dark.filter(portrait), ...dark]),
  };
}

async function seedSettings() {
  const existing = await db.siteSettings.findUnique({ where: { id: "site" } });
  if (existing) {
    console.log("• Site settings already exist — unchanged.");
    return;
  }
  const picked = withSamples ? pickSettingsImages() : null;
  const json = (img: StoredImage | null | undefined) => img ?? Prisma.DbNull;
  const { aboutValues, openingHours, socialLinks, ...rest } = DEFAULT_SETTINGS;
  await db.siteSettings.create({
    data: {
      ...rest,
      id: "site",
      aboutValues,
      openingHours,
      socialLinks,
      heroImage: json(picked?.heroImage),
      introImage: json(picked?.introImage),
      editorialImage: json(picked?.editorialImage),
      storeImage: json(picked?.storeImage),
      aboutImage: json(picked?.aboutImage),
      aboutImage2: json(picked?.aboutImage2),
      showSampleNotice: withSamples,
    },
  });
  console.log("• Site settings created from the store details.");
}

async function seedCollections(): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const [index, c] of DEFAULT_COLLECTIONS.entries()) {
    const cover = withSamples
      ? (images.find((i) => i.role === "cover" && i.category === c.slug) ??
        images.find((i) => i.role === "piece" && i.category === c.slug))
      : undefined;
    const existing = await db.collection.findUnique({ where: { slug: c.slug } });
    if (existing) {
      ids.set(c.slug, existing.id);
      if (!existing.coverImage && cover) {
        await db.collection.update({ where: { id: existing.id }, data: { coverImage: toStored(cover) } });
      }
      continue;
    }
    const created = await db.collection.create({
      data: {
        slug: c.slug,
        nameAr: c.nameAr,
        nameEn: c.nameEn,
        descriptionAr: c.descriptionAr,
        descriptionEn: c.descriptionEn,
        coverImage: cover ? toStored(cover) : Prisma.DbNull,
        sortOrder: index,
        isFeatured: true,
        isPublished: true,
      },
    });
    ids.set(c.slug, created.id);
  }
  console.log(`• ${DEFAULT_COLLECTIONS.length} collections ready.`);
  return ids;
}

async function seedSamplePieces(collectionIds: Map<string, string>) {
  if (!withSamples) {
    console.log("• Sample pieces skipped.");
    return;
  }
  if ((await db.jewelryItem.count()) > 0) {
    console.log("• The catalogue already contains pieces — sample pieces not added.");
    return;
  }

  const groups = new Map<string, ManifestImage[]>();
  for (const img of images) {
    if (img.role !== "piece" || !img.pieceKey) continue;
    groups.set(img.pieceKey, [...(groups.get(img.pieceKey) ?? []), img]);
  }

  const order = new Map<string, number>();
  const usedSlugs = new Set<string>();
  for (const [key, group] of groups) {
    const first = group[0];
    const title = SAMPLE_TITLES[key] ?? fallbackTitle(first, key);
    let slug = slugify(title.en);
    for (let n = 2; usedSlugs.has(slug); n++) slug = `${slugify(title.en)}-${n}`;
    usedSlugs.add(slug);
    const category = first.category ?? "";
    const position = order.get(category) ?? 0;
    order.set(category, position + 1);

    await db.jewelryItem.create({
      data: {
        slug,
        titleEn: title.en,
        titleAr: title.ar,
        descriptionEn: sentence(withoutSetting(cleanEn(first.subject), "en"), "en"),
        descriptionAr: sentence(withoutSetting(cleanAr(first.subjectAr), "ar"), "ar"),
        collectionId: collectionIds.get(category) ?? null,
        isPublished: true,
        isFeatured: false,
        sortOrder: position,
        images: {
          create: group.map((img, i) => ({
            url: img.file,
            storageKey: null,
            width: img.width,
            height: img.height,
            altEn: cleanEn(img.subject),
            altAr: cleanAr(img.subjectAr),
            sortOrder: i,
            isPrimary: i === 0,
          })),
        },
      },
    });
  }
  console.log(`• ${groups.size} illustrative sample pieces created (no karat, weight, reference or price).`);
}

async function main() {
  await seedAdmin();
  await seedSettings();
  const collectionIds = await seedCollections();
  await seedSamplePieces(collectionIds);
}

main()
  .then(() => db.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await db.$disconnect();
    process.exit(1);
  });
