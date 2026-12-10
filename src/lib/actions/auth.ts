"use server";

import { adminBase } from "@/lib/auth/admin-path";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getAdminDictionary } from "@/i18n/admin";
import { DUMMY_HASH, hashPassword, MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, verifyPassword } from "@/lib/auth/password";
import { isLoginThrottled, recordLoginAttempt } from "@/lib/auth/rate-limit";
import { createSession, destroyCurrentSession, destroyOtherSessions } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { fail, guard, localeOf, ok, str, type ActionState } from "./shared";

async function clientIp(): Promise<string> {
  const h = await headers();
  // Prefer platform-owned IP headers (Netlify / Vercel) over client-spoofable X-Forwarded-For.
  return (
    h.get("x-nf-client-connection-ip") ??
    h.get("x-vercel-forwarded-for")?.split(",")[0] ??
    h.get("x-real-ip") ??
    h.get("x-forwarded-for")?.split(",")[0] ??
    "unknown"
  )
    .trim()
    .slice(0, 64);
}

export async function loginAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const locale = localeOf(formData);
  const a = getAdminDictionary(locale);
  const email = str(formData, "email", 200).toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = str(formData, "next", 300);

  if (!email || !password) return fail(a.login.required);
  if (password.length > MAX_PASSWORD_LENGTH) return fail(a.login.invalid);

  const ip = await clientIp();
  if (await isLoginThrottled(email, ip)) return fail(a.login.throttled);

  const admin = await db.admin.findUnique({ where: { email } });
  // Always run the hash so response time does not reveal whether the email exists.
  const valid = await verifyPassword(password, admin?.passwordHash ?? DUMMY_HASH);
  await recordLoginAttempt(email, ip, Boolean(admin && valid));
  if (!admin || !valid) return fail(a.login.invalid);

  const h = await headers();
  await createSession(admin.id, h.get("user-agent"));
  await db.admin.update({ where: { id: admin.id }, data: { lastLoginAt: new Date() } });

  // Only redirect to admin pages of this site (no open redirects).
  const bases = [adminBase("ar"), adminBase("en")];
  const isAdminPath = /^[\w\-/]+$/.test(next) && bases.some((b) => next === b || next.startsWith(`${b}/`));
  const safeNext = isAdminPath && !next.includes("/login") ? next : adminBase(locale);
  redirect(safeNext);
}

export async function logoutAction(formData: FormData): Promise<void> {
  const locale = localeOf(formData);
  await destroyCurrentSession();
  redirect(`${adminBase(locale)}/login`);
}

export async function changePasswordAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { a, admin } = await guard(formData);
  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (current.length > MAX_PASSWORD_LENGTH) return fail(a.account.wrongCurrent, { current: a.account.wrongCurrent });
  if (next.length < MIN_PASSWORD_LENGTH || next.length > MAX_PASSWORD_LENGTH) return fail(a.account.weak, { next: a.account.weak });
  if (next !== confirm) return fail(a.account.mismatch, { confirm: a.account.mismatch });

  const record = await db.admin.findUnique({ where: { id: admin.id } });
  if (!record || !(await verifyPassword(current, record.passwordHash))) {
    return fail(a.account.wrongCurrent, { current: a.account.wrongCurrent });
  }
  await db.admin.update({ where: { id: admin.id }, data: { passwordHash: await hashPassword(next) } });
  await destroyOtherSessions(admin.id);
  return ok(a.account.changed);
}

export async function signOutOthersAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { a, admin } = await guard(formData);
  await destroyOtherSessions(admin.id);
  return ok(a.account.signedOutOthers);
}
