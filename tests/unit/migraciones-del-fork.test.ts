import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { REGION_AGENT_TONE } from "@/lib/region";

/**
 * Guardarraíl del fork: las migraciones propias viven en `drizzle-fork/`, con
 * su propio registro, y `drizzle/` queda como la del original.
 *
 * Por qué importa: el migrador de Drizzle aplica solo lo que tiene fecha
 * posterior a la última migración registrada. Con migraciones del fork
 * metidas entre las del original, una del original con fecha anterior se
 * saltaría en silencio en la base de un cliente ya instalado.
 */
const RAIZ = path.resolve(import.meta.dirname, "..", "..");
const TABLAS_DEL_FORK = ["booking_reminder", "reminder_settings"];

function sqlDe(carpeta: string): { archivo: string; sql: string }[] {
  const dir = path.join(RAIZ, carpeta);
  return readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .map((f) => ({ archivo: f, sql: readFileSync(path.join(dir, f), "utf8") }));
}

describe("migraciones del fork", () => {
  it("drizzle/ no crea ni toca las tablas del fork", () => {
    for (const { archivo, sql } of sqlDe("drizzle")) {
      for (const tabla of TABLAS_DEL_FORK) {
        expect(sql, `${archivo} menciona ${tabla}`).not.toContain(`"${tabla}"`);
      }
    }
  });

  it("schema.ts es el del original: las tablas del fork van en schema-fork.ts", () => {
    const original = readFileSync(path.join(RAIZ, "src/lib/db/schema.ts"), "utf8");
    const fork = readFileSync(path.join(RAIZ, "src/lib/db/schema-fork.ts"), "utf8");
    for (const tabla of TABLAS_DEL_FORK) {
      expect(original).not.toContain(`"${tabla}"`);
      expect(fork).toContain(`"${tabla}"`);
    }
  });

  it("el SQL de drizzle-fork/ es idempotente", () => {
    const archivos = sqlDe("drizzle-fork");
    expect(archivos.length).toBeGreaterThan(0);
    for (const { archivo, sql } of archivos) {
      const sinComentarios = sql.replace(/^--.*$/gm, "");
      expect(sinComentarios, archivo).not.toMatch(/CREATE TABLE (?!IF NOT EXISTS)/);
      expect(sinComentarios, archivo).not.toMatch(/CREATE (UNIQUE )?INDEX (?!IF NOT EXISTS)/);
      // Un ADD CONSTRAINT suelto falla la segunda vez: va dentro de un bloque
      // DO que traga `duplicate_object`.
      const constraints = sinComentarios.match(/ADD CONSTRAINT/g)?.length ?? 0;
      const protegidos = sinComentarios.match(/EXCEPTION WHEN duplicate_object/g)?.length ?? 0;
      expect(protegidos, archivo).toBe(constraints);
    }
  });

  it("el migrador del contenedor aplica las del fork con su propio registro", () => {
    const migrador = readFileSync(path.join(RAIZ, "scripts/migrate.mjs"), "utf8");
    expect(migrador).toContain("__drizzle_migrations_fork");
    const dockerfile = readFileSync(path.join(RAIZ, "Dockerfile"), "utf8");
    expect(dockerfile).toContain("/app/drizzle-fork ./drizzle-fork");
  });

  it("el agente de una organización nueva nace escribiendo como en Perú", () => {
    expect(REGION_AGENT_TONE).toMatch(/Perú/);
    const alta = readFileSync(path.join(RAIZ, "src/server/auth/on-signup.ts"), "utf8");
    expect(alta).toContain("tone: REGION_AGENT_TONE");
  });
});
