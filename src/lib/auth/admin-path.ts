/**
 * The dashboard is served at a private address chosen in ADMIN_PATH (e.g. "studio-7fk2q9").
 * The files live under /[locale]/admin, but that address answers "not found": the proxy only
 * lets requests through that arrive on the private one. Never import this from a client
 * component — the value must not reach any public script.
 */
const configured = (process.env.ADMIN_PATH ?? "").trim().toLowerCase();

export const ADMIN_SEGMENT = /^[a-z0-9][a-z0-9-]{5,63}$/.test(configured) && !configured.startsWith("choose-a-") ? configured : "admin";

export function adminBase(locale: string): string {
  return `/${locale === "en" ? "en" : "ar"}/${ADMIN_SEGMENT}`;
}
