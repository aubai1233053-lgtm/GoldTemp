import type { AboutValue, OpeningHour, SiteSettingsDTO } from "./types";

/**
 * Business details supplied by the store. These seed the database and are used
 * as a fallback if the settings row is missing. All values are editable in the admin.
 */
export const BUSINESS = {
  nameEn: "Mohammed Al-Khafaji Jewelry",
  nameAr: "مجوهرات محمد الخفاجي",
  phone: "+964 790 384 0444",
  whatsapp: "9647903840444",
  addressEn: "Building Rowad, Al Mansur Street, Baghdad, Iraq",
  addressAr: "بناية رواد، شارع المنصور، بغداد، العراق",
  googleMapsUrl: "https://share.google/oHE6VHdsKnEGDKabE",
  /** Used to locate the listing on Google Maps (embed + directions) without inventing coordinates. */
  mapsQuery: "Mohammed Al-Khafaji Jewelry, Al Mansur Street, Baghdad, Iraq",
  timeZone: "Asia/Baghdad",
} as const;

/** Initial opening hours — to be verified with the store owner before publication. */
export const DEFAULT_OPENING_HOURS: OpeningHour[] = [
  { day: 6, open: "10:00", close: "22:00", closed: false }, // Saturday
  { day: 0, open: "10:00", close: "22:00", closed: false }, // Sunday
  { day: 1, open: "10:00", close: "22:00", closed: false }, // Monday
  { day: 2, open: "10:00", close: "22:00", closed: false }, // Tuesday
  { day: 3, open: "10:00", close: "22:00", closed: false }, // Wednesday
  { day: 4, open: "10:00", close: "22:00", closed: false }, // Thursday
  { day: 5, open: "14:00", close: "22:00", closed: false }, // Friday
];

export const DEFAULT_ABOUT_VALUES: AboutValue[] = [
  {
    titleEn: "Beauty",
    titleAr: "الجمال",
    textEn: "We believe jewelry should first be beautiful: pieces that catch the light and the eye in equal measure.",
    textAr: "نؤمن بأن المجوهرات يجب أن تكون جميلة أولاً؛ قطع تأسر الضوء والنظر معاً.",
  },
  {
    titleEn: "Attention to Detail",
    titleAr: "الاهتمام بالتفاصيل",
    textEn: "A clasp, a setting, a finish: the smallest details decide how a piece feels when it is worn.",
    textAr: "قفل صغير، أو ترصيع دقيق، أو لمسة نهائية؛ أدق التفاصيل هي ما يحدد إحساس القطعة عند ارتدائها.",
  },
  {
    titleEn: "Timeless Design",
    titleAr: "تصميم خالد",
    textEn: "We favour designs that remain elegant long after trends have passed.",
    textAr: "نفضّل التصاميم التي تبقى أنيقة طويلاً بعد أن تمضي صيحات الموضة.",
  },
  {
    titleEn: "Personal Expression",
    titleAr: "التعبير الشخصي",
    textEn: "Jewelry is personal. The right piece reflects the person who wears it and the moment it marks.",
    textAr: "المجوهرات شأن شخصي؛ فالقطعة المناسبة تعكس شخصية من يرتديها واللحظة التي تخلّدها.",
  },
  {
    titleEn: "Elegant Jewelry",
    titleAr: "مجوهرات راقية",
    textEn: "From everyday gold to pieces for life's great occasions, elegance guides everything we present.",
    textAr: "من الذهب اليومي إلى قطع المناسبات الكبرى، تبقى الأناقة معيار كل ما نقدّمه.",
  },
];

export const DEFAULT_SETTINGS: SiteSettingsDTO = {
  announcementAr: "أهلاً بكم في عالم مجوهرات محمد الخفاجي",
  announcementEn: "Welcome to Mohammed Al-Khafaji Jewelry",
  showAnnouncement: true,

  // Words wrapped in *asterisks* are highlighted in gold italic.
  heroTitleAr: "حيث يتحول الذهب *إلى فن*",
  heroTitleEn: "Where Gold *Becomes Art*",
  heroDescriptionAr: "اكتشفوا عالم الأناقة والجمال من خلال تصاميم مجوهرات راقية وتفاصيل استثنائية.",
  heroDescriptionEn: "Discover timeless elegance through exceptional jewelry and extraordinary details.",
  heroImage: null,

  introTitleAr: "فن الأناقة",
  introTitleEn: "The Art of Elegance",
  introTextAr:
    "في مجوهرات محمد الخفاجي بمنطقة المنصور في بغداد، نختار كل قطعة لجمالها وتوازنها وحضور الذهب الراقي فيها.\n\nنقدّم المجوهرات كما تستحق أن تُرى: بتأنٍّ، وعن قرب، وبعين تقدّر التفاصيل التي تجعل كل تصميم استثنائياً.",
  introTextEn:
    "At Mohammed Al-Khafaji Jewelry in Al-Mansour, Baghdad, every piece is chosen for its beauty, its balance and the quiet confidence of fine gold.\n\nWe present jewelry the way it deserves to be seen: slowly, closely, and with an eye for the details that make each design exceptional.",
  introImage: null,

  editorialTitleAr: "جمال يتجاوز الزمن",
  editorialTitleEn: "Beauty Beyond Time",
  editorialTextAr:
    "يحمل الذهب بريقه من جيل إلى جيل. خاتم لوعدٍ، وقلادة لمناسبة، وسوار لكل يوم؛ هكذا تصبح المجوهرات جزءاً من الحكايات التي نحتفظ بها.",
  editorialTextEn:
    "Gold carries its light from one generation to the next. A ring for a promise, a necklace for a celebration, a bracelet for every day: jewelry becomes part of the stories we keep.",
  editorialImage: null,

  storeTitleAr: "مجوهرات محمد الخفاجي",
  storeTitleEn: "Mohammed Al-Khafaji Jewelry",
  storeTextAr:
    "يقع متجرنا في شارع المنصور بمنطقة المنصور في بغداد. تفضّلوا بزيارتنا لمشاهدة مجموعاتنا عن قرب، أو تواصلوا معنا للاستفسار عن أي قطعة تكتشفونها هنا.",
  storeTextEn:
    "Our store is located on Al Mansur Street in Baghdad's Al-Mansour district. Visit us to see our collections in person, or contact us to ask about any piece you discover here.",
  storeImage: null,

  aboutTitleAr: "مجوهرات محمد الخفاجي",
  aboutTitleEn: "Discover Our World",
  aboutTextAr:
    "مجوهرات محمد الخفاجي متجر مجوهرات في منطقة المنصور ببغداد، شغفه الذهب وما يضفيه من جمال على لحظات الحياة.\n\nتركيزنا واضح: مجوهرات أنيقة تُقدَّم بعناية لمن يقدّرون التفاصيل الراقية.",
  aboutTextEn:
    "Mohammed Al-Khafaji Jewelry is a jewelry store in Al-Mansour, Baghdad, devoted to gold and to the beauty it brings to life's moments.\n\nOur focus is simple: elegant jewelry, presented with care, for people who appreciate fine details.",
  aboutValues: DEFAULT_ABOUT_VALUES,
  aboutClosingAr: "نرحّب بزيارتكم لمتجرنا في المنصور، أو بتواصلكم معنا عبر الهاتف أو واتساب لأي استفسار.",
  aboutClosingEn: "We welcome you to visit our store in Al-Mansour, or to reach us by phone or WhatsApp with any question.",
  aboutImage: null,
  aboutImage2: null,

  phone: BUSINESS.phone,
  whatsapp: BUSINESS.whatsapp,
  email: "",
  addressAr: BUSINESS.addressAr,
  addressEn: BUSINESS.addressEn,
  googleMapsUrl: BUSINESS.googleMapsUrl,
  mapEmbedUrl: "",
  openingHours: DEFAULT_OPENING_HOURS,
  socialLinks: {},
  showSampleNotice: true,
};

export const DEFAULT_COLLECTIONS = [
  {
    slug: "rings",
    nameEn: "Rings",
    nameAr: "الخواتم",
    descriptionEn: "Gold rings designed to be noticed, from refined everyday designs to statement pieces.",
    descriptionAr: "خواتم ذهبية تلفت الأنظار، من التصاميم اليومية الرقيقة إلى القطع اللافتة.",
  },
  {
    slug: "wedding-bands",
    nameEn: "Wedding Bands",
    nameAr: "محابس الزواج",
    descriptionEn: "Wedding bands for the promise of a lifetime: simple, enduring and made to be worn every day.",
    descriptionAr: "محابس زواج لوعدٍ يدوم العمر؛ بسيطة وراسخة ومصممة لترافقكم كل يوم.",
  },
  {
    slug: "necklaces",
    nameEn: "Necklaces",
    nameAr: "القلائد والسلاسل",
    descriptionEn: "Necklaces and chains that frame the neckline with the warmth of gold.",
    descriptionAr: "قلائد وسلاسل تزيّن العنق بدفء الذهب وبريقه.",
  },
  {
    slug: "bracelets",
    nameEn: "Bracelets",
    nameAr: "الأساور",
    descriptionEn: "Bracelets and bangles with presence, made to move gracefully with every gesture.",
    descriptionAr: "أساور بتصاميم متنوعة وحضور لافت، تتحرك بأناقة مع كل إيماءة.",
  },
  {
    slug: "earrings",
    nameEn: "Earrings",
    nameAr: "الأقراط",
    descriptionEn: "Earrings that bring light to the face, from delicate studs to graceful drops.",
    descriptionAr: "أقراط تضيء الوجه، من التصاميم الرقيقة إلى الأقراط المتدلية الأنيقة.",
  },
  {
    slug: "sets",
    nameEn: "Jewelry Sets",
    nameAr: "أطقم الذهب",
    descriptionEn: "Coordinated gold sets for weddings and life's special occasions.",
    descriptionAr: "أطقم ذهبية متناسقة للأعراس والمناسبات الخاصة.",
  },
  {
    slug: "pendants",
    nameEn: "Pendants",
    nameAr: "القلادات",
    descriptionEn: "Pendants with meaning, designed to be worn close to the heart.",
    descriptionAr: "قلادات تحمل معنى خاصاً، صُممت لتبقى قريبة من القلب.",
  },
  {
    slug: "exclusive",
    nameEn: "Exclusive Pieces",
    nameAr: "قطع مميزة",
    descriptionEn: "Distinctive pieces for those who seek something truly exceptional.",
    descriptionAr: "قطع مميزة لمن يبحث عن التفرّد الحقيقي.",
  },
] as const;
