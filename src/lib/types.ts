/** Image reference stored in JSON columns (settings, collection covers). */
export type StoredImage = {
  url: string;
  /** Storage key for deletion; null for bundled sample images. */
  key: string | null;
  width: number;
  height: number;
  altAr?: string;
  altEn?: string;
};

export type ImageDTO = {
  id: string;
  url: string;
  width: number;
  height: number;
  altAr: string;
  altEn: string;
  captionAr: string;
  captionEn: string;
  isPrimary: boolean;
  sortOrder: number;
};

export type CollectionRef = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
};

export type CollectionDTO = CollectionRef & {
  descriptionAr: string;
  descriptionEn: string;
  cover: StoredImage | null;
  sortOrder: number;
  isFeatured: boolean;
  itemCount: number;
};

export type PieceDTO = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  collection: CollectionRef | null;
  referenceNumber: string | null;
  goldKarat: number | null;
  /** Decimal serialised as a string (e.g. "12.50") */
  weightGrams: string | null;
  isFeatured: boolean;
  images: ImageDTO[];
  createdAt: string;
  updatedAt: string;
};

export type OpeningHour = {
  /** 0 = Sunday … 6 = Saturday */
  day: number;
  open: string; // "HH:MM" 24h
  close: string; // "HH:MM" 24h
  closed: boolean;
};

export const SOCIAL_NETWORKS = ["instagram", "facebook", "tiktok", "snapchat", "youtube", "x"] as const;
export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number];
export type SocialLinks = Partial<Record<SocialNetwork, string>>;

export type AboutValue = {
  titleAr: string;
  titleEn: string;
  textAr: string;
  textEn: string;
};

export type SiteSettingsDTO = {
  announcementAr: string;
  announcementEn: string;
  showAnnouncement: boolean;

  heroTitleAr: string;
  heroTitleEn: string;
  heroDescriptionAr: string;
  heroDescriptionEn: string;
  heroImage: StoredImage | null;

  introTitleAr: string;
  introTitleEn: string;
  introTextAr: string;
  introTextEn: string;
  introImage: StoredImage | null;

  editorialTitleAr: string;
  editorialTitleEn: string;
  editorialTextAr: string;
  editorialTextEn: string;
  editorialImage: StoredImage | null;

  storeTitleAr: string;
  storeTitleEn: string;
  storeTextAr: string;
  storeTextEn: string;
  storeImage: StoredImage | null;

  aboutTitleAr: string;
  aboutTitleEn: string;
  aboutTextAr: string;
  aboutTextEn: string;
  aboutValues: AboutValue[];
  aboutClosingAr: string;
  aboutClosingEn: string;
  aboutImage: StoredImage | null;
  aboutImage2: StoredImage | null;

  phone: string;
  whatsapp: string;
  email: string;
  addressAr: string;
  addressEn: string;
  googleMapsUrl: string;
  mapEmbedUrl: string;
  openingHours: OpeningHour[];
  socialLinks: SocialLinks;
  showSampleNotice: boolean;
};
