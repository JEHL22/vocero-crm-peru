import { describe, expect, it } from "vitest";
import { DEFAULT_CURRENCY, formatMoneyCents } from "@/lib/money";
import { LOCALE, REGION_TIMEZONE } from "@/lib/region";
import { DEFAULT_TIMEZONE } from "@/server/agenda/settings";
import { DEFAULT_TEMPLATE_LANGUAGE } from "@/lib/template-languages";
import { labelInTz } from "@/lib/time/slots";

describe("región Perú (fork)", () => {
  it("una organización nace en soles, hora de Lima y plantillas es_PE", () => {
    expect(LOCALE).toBe("es-PE");
    expect(DEFAULT_CURRENCY).toBe("PEN");
    expect(DEFAULT_TIMEZONE).toBe(REGION_TIMEZONE);
    expect(DEFAULT_TIMEZONE).toBe("America/Lima");
    expect(DEFAULT_TEMPLATE_LANGUAGE).toBe("es_PE");
  });

  it("los soles se escriben con S/, no con el código PEN", () => {
    expect(formatMoneyCents(123450, "PEN")).toBe("S/ 1,234.50"); // Intl separa con espacio no separable
  });

  it("las etiquetas de la agenda salen en hora de Lima (UTC-5)", () => {
    // 15:30 UTC = 10:30 en Lima, todo el año (Perú no cambia de horario).
    expect(labelInTz("2026-10-14T15:30:00.000Z", "America/Lima")).toBe(
      "mié 14 oct, 10:30"
    );
  });
});
