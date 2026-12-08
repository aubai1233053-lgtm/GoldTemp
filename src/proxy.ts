import { NextResponse, type NextRequest } from "next/server";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "@/i18n/config";
import { ADMIN_SEGMENT } from "@/lib/auth/admin-path";
import { SESSION_COOKIE } from "@/lib/auth/constants";

/**
 * 1. Every page lives under /ar or /en. Requests without a locale are redirected to the
 *    visitor's saved language (cookie), or Arabic by default.
 * 2. The dashboard answers only on its private address (ADMIN_PATH); the internal /admin
 *    address is reported as not found, exactly like any page that does not exist.
 * 3. Optimistic admin guard: without a session cookie, dashboard pages redirect to the login page.
 *    The session itself is always verified on the server (layout, actions, route handlers).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const segment = pathname.split("/")[1] ?? "";

  if (!isLocale(segment)) {
    const preferred = request.cookies.get(LOCALE_COOKIE)?.value;
    const locale = isLocale(preferred) ? preferred : defaultLocale;
    const url = request.nextUrl.clone();
    url.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
    url.search = search;
    return NextResponse.redirect(url);
  }

  const rest = pathname.slice(segment.length + 1);
  const under = (base: string) => rest === base || rest.startsWith(`${base}/`);
  const privateBase = `/${ADMIN_SEGMENT}`;

  if (ADMIN_SEGMENT !== "admin" && under("/admin")) {
    // Indistinguishable from a page that does not exist
    const url = request.nextUrl.clone();
    url.pathname = `/${segment}/page-not-found`;
    url.search = "";
    return NextResponse.rewrite(url);
  }

  if (under(privateBase)) {
    if (!under(`${privateBase}/login`) && !request.cookies.has(SESSION_COOKIE)) {
      const url = request.nextUrl.clone();
      url.pathname = `/${segment}${privateBase}/login`;
      url.search = `?next=${encodeURIComponent(pathname)}`;
      return NextResponse.redirect(url);
    }
    const url = request.nextUrl.clone();
    url.pathname = `/${segment}/admin${rest.slice(privateBase.length)}`;
    const response = ADMIN_SEGMENT === "admin" ? NextResponse.next() : NextResponse.rewrite(url);
    response.headers.set("X-Frame-Options", "DENY");
    response.headers.set("X-Robots-Tag", "noindex, nofollow");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    // Everything except API routes, Next internals, uploaded media, bundled samples and files with an extension
    "/((?!api|_next/static|_next/image|media|samples|.*\\..*).*)",
  ],
};
