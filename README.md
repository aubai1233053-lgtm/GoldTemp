# Mohammed Al-Khafaji Jewelry — مجوهرات محمد الخفاجي

A bilingual (Arabic default RTL / English LTR) luxury portfolio website for a jewelry store in Al-Mansour, Baghdad,
with a secure admin dashboard for managing the collections, pieces, photographs, page texts, opening hours and
contact details.

The site is a **portfolio, not a shop**: there is no cart, checkout, online payment, delivery or customer account.
Visitors browse the pieces and contact the store by WhatsApp, phone or in person.

---

## Features

**Public website** (`/ar/…` and `/en/…`)

- Home: announcement bar, cinematic hero, brand introduction, eight collections in an editorial layout,
  featured pieces, editorial section, store introduction, visit-the-store section with live opening status and map.
- Collections with filter chips, Arabic-aware search and shareable URLs (`?collection=rings&q=…`).
- Collection pages, and piece pages with a photo gallery, bilingual names, optional details (karat, weight and
  reference are only shown when the store has entered them), previous/next, related pieces and a pre-filled
  WhatsApp inquiry ("استفسر عن هذه القطعة").
- Gallery wall with a lightbox: zoom, keyboard, swipe, thumbnails and focus management.
- About, Contact (the form opens WhatsApp with the composed message — there is no hidden e-mail backend), Credits
  (attribution for the bundled sample photographs).
- Opening hours in Baghdad time (`Asia/Baghdad`), with an "open now" badge and today's row highlighted.
- Language preference remembered in a cookie; `/` redirects to the saved language (Arabic by default).
- SEO: per-language metadata, canonical and `hreflang` alternates, Open Graph, `sitemap.xml`, `robots.txt`,
  `JewelryStore` and breadcrumb JSON-LD (no invented coordinates, ratings or prices).
- Accessibility: skip link, landmarks, visible focus, keyboard-operable menus and lightbox, reduced-motion support.

**Admin dashboard** (`/ar/<ADMIN_PATH>`, `/en/<ADMIN_PATH>` — a private address set in `.env`; `/admin` answers "not found")

- Overview with counts, recently added pieces and warnings (sample photos still in use, pieces without photos).
- Jewelry pieces: create, edit, delete, publish/draft, feature, reorder, filter and search; multi-photo upload
  (drag and drop), primary photo, reorder, bilingual alt text and captions.
- Collections: create, edit, delete (refused while it still contains pieces), cover photo, publish, feature, reorder.
- Homepage texts and photographs, the homepage selection of collections and pieces, About page (including the
  "philosophy" values), business settings (phone, WhatsApp, e-mail, addresses, Google Maps link and embed,
  weekly opening hours, social links, sample-photo notice) and the account (password change, sign out other devices).
- Every change is visible on the website immediately (cache tags are invalidated on save).

**Security**

- Passwords hashed with scrypt; database-backed sessions (only a SHA-256 of the random token is stored) in an
  `httpOnly`, `SameSite=Lax`, `Secure` (in production) cookie with a 7-day lifetime.
- Every admin page, server action and the upload endpoint verifies the session on the server. The proxy only
  performs an early redirect for convenience.
- Login throttling per e-mail and per IP, constant-time comparison and a dummy hash for unknown e-mails.
- Uploads are decoded and re-encoded with `sharp` (never trusted by extension or MIME type), metadata is stripped,
  the size is limited and only same-origin requests are accepted.
- No secrets in the code or in client bundles; admin pages are `noindex`. The dashboard address (`ADMIN_PATH`) is not in `robots.txt`, the sitemap, any public page or any script. Set `ADMIN_PATH` in Vercel too.

## Tech stack

Next.js 16 (App Router, Cache Components, `proxy.ts`), React 19, TypeScript (strict), Tailwind CSS 4, Motion,
Lucide icons, Prisma 7 with PostgreSQL (`@prisma/adapter-pg`), sharp, Vercel Blob (production image storage), zod.

## Local development

Requirements: **Node.js 22+** and **Docker** (for the local PostgreSQL database).

```bash
npm install                 # also generates the Prisma client
cp .env.example .env        # then edit the values (database password, admin e-mail and password)
npm run db:up               # starts PostgreSQL 17 on localhost:5442
npm run db:deploy           # applies the migrations
npm run db:seed             # store details, 8 collections, sample pieces and the first administrator
npm run dev                 # http://localhost:3100
```

Sign in at `http://localhost:3100/ar/<ADMIN_PATH>` (the private address from `.env`) with `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`.

### Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Development server on port 3100 |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` / `npm run typecheck` | ESLint / route types + TypeScript |
| `npm run db:up` / `db:down` | Start / stop the local PostgreSQL container |
| `npm run db:migrate` | Create and apply a migration after changing `prisma/schema.prisma` |
| `npm run db:deploy` | Apply pending migrations (production) |
| `npm run db:seed` | Idempotent seed (see below) |
| `npm run db:reset` | **Deletes all data**, re-applies migrations and seeds again |
| `npm run db:studio` | Prisma Studio |
| `npm run admin:create -- owner@example.com` | Create an administrator or reset their password (prints a generated password once; or set `NEW_ADMIN_PASSWORD`) |

### What the seed does

- Creates the administrator from `ADMIN_EMAIL` / `ADMIN_PASSWORD` if that e-mail does not exist yet
  (an existing password is never changed).
- Creates the site settings from the store details (only if they do not exist yet).
- Creates the eight collections if they are missing.
- **Only in an empty catalogue**, creates illustrative sample pieces from the licensed photographs in
  `public/samples` (see `src/data/sample-images.json`). Sample pieces have no karat, weight, reference number,
  price or availability. Set `SEED_SAMPLE_CONTENT=false` to skip sample content entirely.

## Images

- Uploaded photographs are converted to WebP (max. 2560 px) and stored outside the database:
  - `STORAGE_DRIVER=local` — files in `UPLOAD_DIR` (default `.uploads/`), served from `/media/…`
    (development and self-hosting with a persistent disk).
  - Vercel Blob — used automatically when a Blob store is connected (`BLOB_READ_WRITE_TOKEN` or `BLOB_STORE_ID`).
    The store must be **public**.
- Very large photos are reduced in the browser before upload, so they fit the platform's request size limit.
- **Sample photographs**: `public/samples` contains openly licensed photographs (Wikimedia Commons / Openverse)
  used only as placeholders. They do **not** show the store's inventory. Their authors and licences are listed in
  `src/data/sample-images.json` and on the `/credits` page, which disappears automatically once no sample image is
  referenced any more. Replace them in the admin with the store's own photographs, then switch off
  "Show a notice that the photographs are illustrative samples" in Business settings.

## Deployment on Vercel

1. **Database** — create a PostgreSQL database (for example Neon, Supabase or Prisma Postgres from the Vercel
   Marketplace) and connect it to the project so `DATABASE_URL` is set. If that URL goes through a connection
   pooler, also set `DIRECT_DATABASE_URL` to the direct connection (used only for migrations).
2. **Images** — create a **public** Vercel Blob store and connect it to the project.
3. **Environment variables** (Production and Preview):
   - `DATABASE_URL` (and optionally `DIRECT_DATABASE_URL`)
   - `NEXT_PUBLIC_SITE_URL` — the final domain, e.g. `https://www.example.com` (no trailing slash)
   - Blob credentials are added automatically when the store is connected.
   - Do **not** add `ADMIN_PASSWORD` to Vercel; the administrator is created once from your machine (step 5).
4. **Deploy** — `vercel.json` runs `npm run vercel-build`, which generates the Prisma client, applies pending
   migrations (`prisma migrate deploy`) and builds the site. Public pages are prerendered at build time, so the
   database must be reachable during the build.
5. **First administrator and content** — from your machine, pointing at the production database:

   ```bash
   # PowerShell: $env:DATABASE_URL="postgres://…"; npm run db:seed
   DATABASE_URL="postgres://…" ADMIN_EMAIL="owner@example.com" ADMIN_PASSWORD="…" npm run db:seed
   # or, without sample content:
   DATABASE_URL="postgres://…" SEED_SAMPLE_CONTENT=false ADMIN_EMAIL="owner@example.com" ADMIN_PASSWORD="…" npm run db:seed
   ```

   Then sign in at `https://your-domain/ar/admin` and change the password under **Account**.
6. **Domain** — add the domain in Vercel and make sure `NEXT_PUBLIC_SITE_URL` matches it (canonical URLs,
   sitemap and Open Graph use it). Redeploy after changing it.

Self-hosting elsewhere works the same way (`npm run build && npm start`) with `STORAGE_DRIVER=local` and a
persistent `UPLOAD_DIR`, or with Vercel Blob credentials.

## Project structure

```
prisma/                 schema, migrations, seed
scripts/create-admin.ts administrator creation / password reset
public/samples/         licensed sample photographs (placeholders)
src/app/[locale]/(site) public pages
src/app/[locale]/admin  login and dashboard (server-side session checks)
src/app/api/admin/upload authenticated image upload
src/app/media/          serves locally stored uploads
src/components/         site, home, catalog, gallery, piece and admin components
src/i18n/               Arabic and English dictionaries (public and admin), formatting helpers
src/lib/actions/        server actions (auth, pieces, collections, site content)
src/lib/data/           cached public queries and uncached admin queries
src/lib/auth/           password hashing, sessions, login throttling
src/lib/storage/        storage drivers and image processing
src/proxy.ts            locale redirect and early admin redirect
```

## To confirm with the store before launch

- **Arabic address** — "بناية رواد، شارع المنصور، بغداد، العراق" is a transliteration of the English address
  "Building Rowad, Al Mansur Street"; please confirm the preferred Arabic wording.
- **Opening hours** — Saturday–Thursday 10:00–22:00, Friday 14:00–22:00 (Baghdad time) were provided as the
  initial hours; confirm and adjust in Business settings.
- **Map** — the map finds the store by name. For an exact pin, paste the official embed URL
  (Google Maps → Share → Embed a map) into Business settings.
- **Photographs and texts** — replace the sample photographs and review every text; do not publish karats,
  weights, prices, certifications or history unless the store confirms them.
- **Social links and e-mail** — empty by default; add them in Business settings if the store has them.
