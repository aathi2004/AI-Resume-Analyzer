// Prisma 7+ config. Used by the CLI for migrations.
//
// At runtime the app uses DATABASE_URL (defined in schema.prisma → datasource).
// For migrations we prefer DIRECT_URL (a non-pooled connection) when set,
// otherwise we fall back to DATABASE_URL so codegen still works in CI / dev.
//
// Loads .env.local first (Next.js convention), then .env as a fallback.
import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

import { defineConfig } from "prisma/config";

const url = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? "postgresql://placeholder";

export default defineConfig({
  schema: "prisma/schema.prisma",
  datasource: { url },
});
