import { describe, expect, it } from "vitest";
import {
  BOTONES_DEL_RECORDATORIO,
  decidirBoton,
  interpretarBoton,
} from "@/server/recordatorios/reglas";

/** Fork 903 — Los botones del recordatorio, sin IA y sin base de datos. */

describe("interpretarBoton", () => {
  it.each([
    ["Confirmar", "confirmar"],
    ["CONFIRMO", "confirmar"],
    ["Sí, confirmo", "confirmar"],
    ["✅ Confirmar asistencia", "confirmar"],
    ["Cancelar", "cancelar"],
    ["❌ Cancelar cita", "cancelar"],
  ])("«%s» ⇒ %s", (texto, esperado) => {
    expect(interpretarBoton(texto)).toBe(esperado);
  });

  it.each(["Reprogramar", "No confirmar", "¿Puedo cancelar?", "Cancelación gratis", "", null, undefined])(
    "«%s» no lo decide una regla: sigue al agente o al equipo",
    (texto) => {
      expect(interpretarBoton(texto)).toBeNull();
    }
  );

  it("de los botones que crea el CRM, solo Reprogramar va al agente", () => {
    expect(BOTONES_DEL_RECORDATORIO.map(interpretarBoton)).toEqual(["confirmar", null, "cancelar"]);
    // Meta corta en 25 caracteres el rótulo de un botón.
    for (const b of BOTONES_DEL_RECORDATORIO) expect(b.length).toBeLessThanOrEqual(25);
  });
});

describe("decidirBoton", () => {
  const CITA = new Date("2026-10-14T15:00:00.000Z");
  const base = {
    estado: "agendada",
    scheduledAt: CITA,
    avisadaPara: CITA,
    now: new Date("2026-10-13T16:00:00.000Z"),
  } as const;

  it("cita vigente: hace lo que pidió", () => {
    expect(decidirBoton({ ...base, boton: "confirmar" })).toBe("confirmar");
    expect(decidirBoton({ ...base, boton: "cancelar" })).toBe("cancelar");
  });

  it("un aviso viejo de una cita que se movió no cancela la nueva", () => {
    const scheduledAt = new Date("2026-10-16T15:00:00.000Z");
    expect(decidirBoton({ ...base, scheduledAt, boton: "cancelar" })).toBe("movida");
  });

  it("cancelar dos veces no rompe nada, y una cancelada no se confirma", () => {
    expect(decidirBoton({ ...base, estado: "cancelada", boton: "cancelar" })).toBe("ya-cancelada");
    expect(decidirBoton({ ...base, estado: "cancelada", boton: "confirmar" })).toBe("ya-cancelada");
  });

  it("una cita que ya pasó, o ya atendida, no se toca", () => {
    expect(decidirBoton({ ...base, now: CITA, boton: "cancelar" })).toBe("pasada");
    expect(decidirBoton({ ...base, estado: "realizada", boton: "cancelar" })).toBe("pasada");
    expect(decidirBoton({ ...base, estado: "no_show", boton: "confirmar" })).toBe("pasada");
  });
});
