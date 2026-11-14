import base from "./drizzle.config";
import { defineConfig } from "drizzle-kit";

/**
 * Migraciones PROPIAS del fork Perú (tablas de `src/lib/db/schema-fork.ts`).
 *
 * Van en `drizzle-fork/`, con su propio registro (`__drizzle_migrations_fork`),
 * y se aplican después de las del original. Así `drizzle/` queda idéntica a
 * la del original: traer una versión nueva no choca, y ninguna migración se
 * salta por el orden de fechas (el migrador de Drizzle decide por fecha).
 *
 *   pnpm db:generate:fork   genera una migración nueva del fork
 *   pnpm db:migrate         aplica las del original y luego las del fork
 *
 * Regla: el SQL de `drizzle-fork/` es idempotente (IF NOT EXISTS), porque las
 * bases creadas con la 1.5 del fork ya traían estas tablas.
 */
export default defineConfig({
  ...base,
  schema: "./src/lib/db/schema-fork.ts",
  out: "./drizzle-fork",
  migrations: { table: "__drizzle_migrations_fork", schema: "drizzle" },
});
