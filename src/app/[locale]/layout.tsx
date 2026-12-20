import type { Metadata, Viewport } from "next";
import { Aref_Ruqaa, Bodoni_Moda, Readex_Pro, Urbanist } from "next/font/google";
import { notFound } from "next/navigation";
import { Providers } from "@/components/providers";
import { ThemeGuard } from "@/components/theme/theme-guard";
import { ThemeScript } from "@/components/theme/theme-script";
import { getDictionary } from "@/i18n";
import { dirOf, isLocale, locales, ogLocale } from "@/i18n/config";
import { siteUrl } from "@/lib/utils";
import "../globals.css";

/** Latin display — high-contrast Didone; its hairlines read like engraved gold. */
const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  style: ["normal"],
  axes: ["opsz"],
  variable: "--font-bodoni",
  display: "swap",
});

/**
 * Bodoni italic, for *emphasis* only: the same family name, so `font-style: italic` on --font-bodoni
 * finds it. Not preloaded (50 KB that most first screens never draw; the English hero's emphasis
 * first shows under the intro loader); the browser fetches it when italic text appears.
 */
const bodoniItalic = Bodoni_Moda({
  subsets: ["latin"],
  style: ["italic"],
  axes: ["opsz"],
  variable: "--font-bodoni-italic",
  display: "swap",
  preload: false,
});

const urbanist = Urbanist({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-urbanist",
  display: "swap",
});

/**
 * Arabic display — Ruqaa calligraphy, the reed-pen counterpart of the brand's calligraphic wordmark.
 * Regular only: display type is set at 400 and nothing drew the 700 (46 KB). Preloaded, because the
 * default (Arabic) locale's headlines need it at first paint.
 */
const ruqaa = Aref_Ruqaa({
  subsets: ["arabic"],
  weight: ["400"],
  variable: "--font-ruqaa",
  display: "swap",
});

/**
 * Arabic body. Only its Arabic subset is preloaded: Latin body text is Urbanist in English, and the few
 * Latin characters in Arabic copy (phone numbers, names) fetch the Latin subset when they appear.
 */
const readex = Readex_Pro({
  subsets: ["arabic"],
  weight: ["300", "400", "500"],
  variable: "--font-readex",
  display: "swap",
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#170D14" },
    { media: "(prefers-color-scheme: light)", color: "#F7F3EB" },
  ],
  colorScheme: "dark light",
};

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: t.meta.homeTitle,
      template: `%s | ${t.brand.name}`,
    },
    description: t.meta.homeDescription,
    applicationName: t.brand.name,
    keywords: t.meta.keywords,
    icons: {
      icon: [
        { url: "/icon.svg", type: "image/svg+xml" },
        { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      ],
      apple: "/apple-touch-icon.png",
    },
    openGraph: {
      siteName: t.brand.name,
      locale: ogLocale[locale],
      alternateLocale: locale === "ar" ? ogLocale.en : ogLocale.ar,
      type: "website",
    },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false },
  };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = getDictionary(locale);

  return (
    <html
      lang={locale}
      dir={dirOf(locale)}
      className={`${bodoni.variable} ${bodoniItalic.variable} ${urbanist.variable} ${ruqaa.variable} ${readex.variable}`}
      suppressHydrationWarning
    >
      <body id="top">
        <ThemeScript />
        <ThemeGuard />
        <Providers locale={locale} dictionary={dictionary}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
