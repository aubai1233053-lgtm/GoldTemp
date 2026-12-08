import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Migrations prefer a direct connection when the runtime URL goes through a pooler.
    // (Neon on Vercel provides the direct one as DATABASE_URL_UNPOOLED.)
    url: process.env["DIRECT_DATABASE_URL"] || process.env["DATABASE_URL_UNPOOLED"] || process.env["DATABASE_URL"],
  },
});
