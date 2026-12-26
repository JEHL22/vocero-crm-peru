import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guardarraíl del fork: escribir en las rutas que guardan credenciales o
 * cambian cómo opera el negocio es solo de quien puede configurar.
 *
 * El fork lo cerró en octubre de 2026 y el original lo adoptó en su 2.15 y
 * 2.17 (`@/lib/api-config`), con una diferencia que se respeta: un miembro sí
 * puede LEER el estado de una conexión (nunca trae el secreto).
 */
const RUTAS = [
  "settings/ai",
  "settings/ai/models",
  "settings/ai/test",
  "settings/capi",
  "settings/google",
  "settings/google/test",
  "settings/instagram",
  "settings/webhook",
  "settings/whatsapp",
  "settings/whatsapp/test",
  "settings/zoom",
  "settings/zoom/test",
  "calendar/settings",
  "calendar/reminders",
  "seed/demo",
];

const leer = (ruta: string) =>
  readFileSync(join(process.cwd(), "src/app/api", ruta, "route.ts"), "utf8");

describe("rutas de configuración", () => {
  it.each(RUTAS)("%s: escribir exige rol de configuración", (ruta) => {
    const puertas = [...leer(ruta).matchAll(/export const (POST|PUT|PATCH|DELETE) = (\w+)\(/g)];
    expect(puertas.length).toBeGreaterThan(0);
    for (const [, verbo, puerta] of puertas) {
      expect(puerta, `${verbo} ${ruta}`).toBe("withConfigAuth");
    }
  });

  it.each(["settings/webhook", "calendar/reminders"])(
    "%s: leer también (enseña el token del webhook, o nombres de clientes)",
    (ruta) => {
      expect(leer(ruta)).not.toMatch(/\bwithAuth\(/);
    }
  );
});
