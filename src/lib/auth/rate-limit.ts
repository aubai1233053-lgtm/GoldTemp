import "server-only";
import { db } from "@/lib/db";
import { LOGIN_WINDOW_MS, MAX_FAILED_PER_EMAIL, MAX_FAILED_PER_IP } from "./constants";

/** True when either the email or the IP has too many recent failed attempts. */
export async function isLoginThrottled(email: string, ip: string): Promise<boolean> {
  const since = new Date(Date.now() - LOGIN_WINDOW_MS);
  const [byEmail, byIp] = await Promise.all([
    db.loginAttempt.count({ where: { key: `email:${email}`, success: false, createdAt: { gte: since } } }),
    db.loginAttempt.count({ where: { key: `ip:${ip}`, success: false, createdAt: { gte: since } } }),
  ]);
  return byEmail >= MAX_FAILED_PER_EMAIL || byIp >= MAX_FAILED_PER_IP;
}

export async function recordLoginAttempt(email: string, ip: string, success: boolean): Promise<void> {
  await db.loginAttempt.createMany({
    data: [
      { key: `email:${email}`, success },
      { key: `ip:${ip}`, success },
    ],
  });
  if (success) {
    // A successful login clears the email's failure history.
    await db.loginAttempt.deleteMany({ where: { key: `email:${email}`, success: false } });
  }
  // Opportunistic cleanup of old rows
  if (Math.random() < 0.05) {
    await db.loginAttempt.deleteMany({ where: { createdAt: { lt: new Date(Date.now() - 24 * 60 * 60 * 1000) } } });
    await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  }
}
