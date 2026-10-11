import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Guardarraíl del fork: las rutas que guardan credenciales o cambian cómo
 * opera el negocio solo atienden a quien puede configurar (owner/admin). Un
 * `member` del equipo atiende la Bandeja; con `withAuth` a secas podía cambiar
 * o desconectar el número de WhatsApp o la llave de IA desde la API.
 *
 * Al traer cambios del upstream, si una de estas rutas vuelve a `withAuth`,
 * esta prueba lo dice.
 */
const RUTAS = [
  "settings/ai",
  "settings/ai/models",
  "settings/ai/test",
  "settings/capi",
  "settings/capi/events",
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
  // Reescribe el perfil del agente y el KB.
  "seed/demo",
];

describe("rutas de configuración", () => {
  for (const ruta of RUTAS) {
    it(`${ruta} exige rol de configuración`, () => {
      const src = readFileSync(
        join(process.cwd(), "src/app/api", ruta, "route.ts"),
        "utf8"
      );
      expect(src).not.toMatch(/\bwithAuth\(/);
      expect(src).toMatch(/\bwithConfigAuth\(/);
    });
  }
});
