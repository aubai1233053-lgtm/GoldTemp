import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db } from "@/lib/db";
import { adminBase } from "./admin-path";
import { SESSION_COOKIE, SESSION_TTL_MS } from "./constants";

export type AdminUser = { id: string; email: string; name: string | null };

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a session row and sets the httpOnly cookie. */
export async function createSession(adminId: string, userAgent: string | null): Promise<void> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  await db.session.create({
    data: { id: hashToken(token), adminId, expiresAt, userAgent: userAgent?.slice(0, 300) ?? null },
  });
  const jar = await cookies();
  // Signing in again replaces the previous session of this browser instead of leaving it valid.
  const previous = jar.get(SESSION_COOKIE)?.value;
  if (previous) await db.session.deleteMany({ where: { id: hashToken(previous) } });
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
    priority: "high",
  });
}

/** Validates a raw session token (also used by route handlers). */
export async function validateSessionToken(token: string | undefined): Promise<AdminUser | null> {
  if (!token || token.length > 200) return null;
  const session = await db.session.findUnique({
    where: { id: hashToken(token) },
    include: { admin: { select: { id: true, email: true, name: true } } },
  });
  if (!session) return null;
  if (session.expiresAt.getTime() <= Date.now()) {
    await db.session.delete({ where: { id: session.id } }).catch(() => undefined);
    return null;
  }
  return session.admin;
}

/** The signed-in administrator for this request, or null. Deduplicated per request. */
export const getCurrentAdmin = cache(async (): Promise<AdminUser | null> => {
  const jar = await cookies();
  return validateSessionToken(jar.get(SESSION_COOKIE)?.value);
});

/** Server-side authorization for admin pages and server actions. */
export async function requireAdmin(locale: string = "ar"): Promise<AdminUser> {
  const admin = await getCurrentAdmin();
  if (!admin) redirect(`${adminBase(locale)}/login`);
  return admin;
}

export async function destroyCurrentSession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

/** Signs out every other session of the admin (e.g. after a password change). */
export async function destroyOtherSessions(adminId: string): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  await db.session.deleteMany({
    where: { adminId, ...(token ? { NOT: { id: hashToken(token) } } : {}) },
  });
}
