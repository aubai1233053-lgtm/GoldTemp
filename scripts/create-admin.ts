/**
 * Creates an administrator, or resets the password of an existing one (signing out their sessions).
 *
 *   npm run admin:create -- owner@example.com              # generates a strong password and prints it once
 *   NEW_ADMIN_PASSWORD='…' npm run admin:create -- owner@example.com
 *
 * Without an argument, ADMIN_EMAIL from the environment is used.
 */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { hashPassword, MIN_PASSWORD_LENGTH } from "../src/lib/auth/password";

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set.");
  const email = (process.argv[2] ?? process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Usage: npm run admin:create -- owner@example.com");
  }

  // A dedicated variable, so the ADMIN_PASSWORD used by the seed (.env) is never applied to another account.
  let password = process.env.NEW_ADMIN_PASSWORD ?? "";
  const generated = !password;
  if (generated) password = randomBytes(18).toString("base64url");
  if (password.length < MIN_PASSWORD_LENGTH) throw new Error(`The password must be at least ${MIN_PASSWORD_LENGTH} characters.`);

  const db = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
  try {
    const passwordHash = await hashPassword(password);
    const existing = await db.admin.findUnique({ where: { email } });
    if (existing) {
      await db.$transaction([
        db.admin.update({ where: { id: existing.id }, data: { passwordHash } }),
        db.session.deleteMany({ where: { adminId: existing.id } }),
      ]);
      console.log(`Password reset for ${email}. Existing sessions were signed out.`);
    } else {
      await db.admin.create({ data: { email, passwordHash } });
      console.log(`Administrator ${email} created.`);
    }
    if (generated) {
      console.log(`\nGenerated password (shown once — store it in a password manager):\n\n  ${password}\n`);
    }
  } finally {
    await db.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
