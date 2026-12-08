-- CreateTable
CREATE TABLE "Admin" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "passwordHash" TEXT NOT NULL,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Admin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LoginAttempt" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LoginAttempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Collection" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nameAr" TEXT NOT NULL,
    "nameEn" TEXT NOT NULL,
    "descriptionAr" TEXT NOT NULL DEFAULT '',
    "descriptionEn" TEXT NOT NULL DEFAULT '',
    "coverImage" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JewelryItem" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "titleAr" TEXT NOT NULL,
    "titleEn" TEXT NOT NULL,
    "descriptionAr" TEXT NOT NULL DEFAULT '',
    "descriptionEn" TEXT NOT NULL DEFAULT '',
    "collectionId" TEXT,
    "referenceNumber" TEXT,
    "goldKarat" INTEGER,
    "weightGrams" DECIMAL(8,2),
    "isFeatured" BOOLEAN NOT NULL DEFAULT false,
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JewelryItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JewelryImage" (
    "id" TEXT NOT NULL,
    "jewelryItemId" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "storageKey" TEXT,
    "width" INTEGER NOT NULL,
    "height" INTEGER NOT NULL,
    "altAr" TEXT NOT NULL DEFAULT '',
    "altEn" TEXT NOT NULL DEFAULT '',
    "captionAr" TEXT NOT NULL DEFAULT '',
    "captionEn" TEXT NOT NULL DEFAULT '',
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JewelryImage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSettings" (
    "id" TEXT NOT NULL DEFAULT 'site',
    "announcementAr" TEXT NOT NULL DEFAULT '',
    "announcementEn" TEXT NOT NULL DEFAULT '',
    "showAnnouncement" BOOLEAN NOT NULL DEFAULT true,
    "heroTitleAr" TEXT NOT NULL DEFAULT '',
    "heroTitleEn" TEXT NOT NULL DEFAULT '',
    "heroDescriptionAr" TEXT NOT NULL DEFAULT '',
    "heroDescriptionEn" TEXT NOT NULL DEFAULT '',
    "heroImage" JSONB,
    "introTitleAr" TEXT NOT NULL DEFAULT '',
    "introTitleEn" TEXT NOT NULL DEFAULT '',
    "introTextAr" TEXT NOT NULL DEFAULT '',
    "introTextEn" TEXT NOT NULL DEFAULT '',
    "introImage" JSONB,
    "editorialTitleAr" TEXT NOT NULL DEFAULT '',
    "editorialTitleEn" TEXT NOT NULL DEFAULT '',
    "editorialTextAr" TEXT NOT NULL DEFAULT '',
    "editorialTextEn" TEXT NOT NULL DEFAULT '',
    "editorialImage" JSONB,
    "storeTitleAr" TEXT NOT NULL DEFAULT '',
    "storeTitleEn" TEXT NOT NULL DEFAULT '',
    "storeTextAr" TEXT NOT NULL DEFAULT '',
    "storeTextEn" TEXT NOT NULL DEFAULT '',
    "storeImage" JSONB,
    "aboutTitleAr" TEXT NOT NULL DEFAULT '',
    "aboutTitleEn" TEXT NOT NULL DEFAULT '',
    "aboutTextAr" TEXT NOT NULL DEFAULT '',
    "aboutTextEn" TEXT NOT NULL DEFAULT '',
    "aboutValues" JSONB,
    "aboutClosingAr" TEXT NOT NULL DEFAULT '',
    "aboutClosingEn" TEXT NOT NULL DEFAULT '',
    "aboutImage" JSONB,
    "aboutImage2" JSONB,
    "phone" TEXT NOT NULL DEFAULT '',
    "whatsapp" TEXT NOT NULL DEFAULT '',
    "email" TEXT NOT NULL DEFAULT '',
    "addressAr" TEXT NOT NULL DEFAULT '',
    "addressEn" TEXT NOT NULL DEFAULT '',
    "googleMapsUrl" TEXT NOT NULL DEFAULT '',
    "mapEmbedUrl" TEXT NOT NULL DEFAULT '',
    "openingHours" JSONB,
    "socialLinks" JSONB,
    "showSampleNotice" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSettings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Admin_email_key" ON "Admin"("email");

-- CreateIndex
CREATE INDEX "Session_adminId_idx" ON "Session"("adminId");

-- CreateIndex
CREATE INDEX "Session_expiresAt_idx" ON "Session"("expiresAt");

-- CreateIndex
CREATE INDEX "LoginAttempt_key_createdAt_idx" ON "LoginAttempt"("key", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_slug_key" ON "Collection"("slug");

-- CreateIndex
CREATE INDEX "Collection_isPublished_sortOrder_idx" ON "Collection"("isPublished", "sortOrder");

-- CreateIndex
CREATE UNIQUE INDEX "JewelryItem_slug_key" ON "JewelryItem"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "JewelryItem_referenceNumber_key" ON "JewelryItem"("referenceNumber");

-- CreateIndex
CREATE INDEX "JewelryItem_collectionId_isPublished_sortOrder_idx" ON "JewelryItem"("collectionId", "isPublished", "sortOrder");

-- CreateIndex
CREATE INDEX "JewelryItem_isPublished_isFeatured_sortOrder_idx" ON "JewelryItem"("isPublished", "isFeatured", "sortOrder");

-- CreateIndex
CREATE INDEX "JewelryItem_createdAt_idx" ON "JewelryItem"("createdAt");

-- CreateIndex
CREATE INDEX "JewelryImage_jewelryItemId_sortOrder_idx" ON "JewelryImage"("jewelryItemId", "sortOrder");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_adminId_fkey" FOREIGN KEY ("adminId") REFERENCES "Admin"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JewelryItem" ADD CONSTRAINT "JewelryItem_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JewelryImage" ADD CONSTRAINT "JewelryImage_jewelryItemId_fkey" FOREIGN KEY ("jewelryItemId") REFERENCES "JewelryItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
