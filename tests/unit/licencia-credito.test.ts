import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guardarraíl del fork: la licencia MIT del original pide conservar su aviso
 * de copyright, y es lo único que exige a cambio de poder vender el software.
 * Si un README nuevo o una actualización del upstream lo borra, esto lo dice.
 */
const RAIZ = path.resolve(import.meta.dirname, "..", "..");
const leer = (nombre: string) => readFileSync(path.join(RAIZ, nombre), "utf8");

describe("licencia y crédito al original", () => {
  it("LICENSE conserva el aviso de copyright de Kevin Belier", () => {
    expect(leer("LICENSE")).toMatch(/^Copyright \(c\) 2026 Kevin Belier$/m);
  });

  it("el README del fork da el crédito y enlaza la licencia", () => {
    const readme = leer("README.md");
    expect(readme).toContain("Kevin Belier");
    expect(readme).toContain("](LICENSE)");
  });

  it("la guía original sigue ahí y declara que es la del proyecto original", () => {
    expect(leer("README-original.md")).toMatch(/guía original/);
  });
});
