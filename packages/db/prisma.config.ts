import { resolve } from "node:path";
import { config } from "dotenv";
import { defineConfig } from "prisma/config";

// Load .env from monorepo root
config({ path: resolve(import.meta.dirname, "../../.env") });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // `prisma generate` only reads the schema, not the database, so this
    // doesn't need to be a reachable connection string — just present, so
    // config loading (and therefore `generate`) doesn't hard-fail in
    // environments (like a fresh Vercel build) that haven't set a real
    // DATABASE_URL yet. Runtime queries go through src/client.ts, which
    // requires the real env var independently.
    url: process.env.DATABASE_URL ?? "postgresql://placeholder/placeholder",
  },
});
