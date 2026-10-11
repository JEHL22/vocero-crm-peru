import { describe, expect, it } from "vitest";
import { REGION_DEMO } from "@/lib/region";
import { dayIsoInTz, weekdayKeyOf } from "@/lib/time/slots";
import { PERSONAS } from "@/server/lab/personas";
import {
  esIdentidadDemo,
  identidadDemo,
  instanteDeCita,
  momentosDelHilo,
} from "@/server/seed/demo";
import { NEGOCIOS_DEMO, negocioDemo } from "@/server/seed/demos";

/**
 * Guardarraíl de los negocios demo. Los datos se escriben a mano: este test
 * es lo que evita que un rubro nuevo rompa la carga (una etapa que no existe,
 * un perdido sin motivo, una cita fuera de horario) o, peor, que un contacto
 * demo tenga algo a lo que WhatsApp pueda escribirle.
 */

const ETAPAS = ["Nuevo", "En conversación", "Interesado", "Cliente", "Perdido"];
const PERSONA_KEYS = new Set(PERSONAS.map((p) => p.key));

/** Una semana completa de "ahoras", a varias horas del día (UTC). */
const AHORAS = Array.from({ length: 7 * 4 }, (_, i) =>
  new Date(Date.UTC(2026, 9, 5, 0, 0) + i * 6 * 3_600_000)
);

describe("catálogo de negocios demo", () => {
  it("el de la región es fisioterapia y existe", () => {
    expect(REGION_DEMO).toBe("fisioterapia");
    expect(negocioDemo()?.moneda).toBe("PEN");
  });

  it("un id desconocido no carga nada (ni claves heredadas)", () => {
    expect(negocioDemo("no-existe")).toBeNull();
    expect(negocioDemo("__proto__")).toBeNull();
    expect(negocioDemo("toString")).toBeNull();
  });

  it("la clave del catálogo es el id del negocio", () => {
    for (const [clave, negocio] of Object.entries(NEGOCIOS_DEMO)) {
      expect(negocio.id).toBe(clave);
    }
  });
});

describe("identidad demo", () => {
  it("nunca parece un teléfono ni un BSUID", () => {
    const id = identidadDemo("fisioterapia", "rosa");
    expect(id).toBe("demo:fisioterapia:rosa");
    expect(esIdentidadDemo(id)).toBe(true);
    expect(esIdentidadDemo("51987654321")).toBe(false);
    expect(esIdentidadDemo("bsuid:abc")).toBe(false);
  });
});

for (const negocio of Object.values(NEGOCIOS_DEMO)) {
  describe(`demo ${negocio.id}`, () => {
    it("slugs únicos y sin caracteres raros", () => {
      const slugs = negocio.contactos.map((c) => c.slug);
      expect(new Set(slugs).size).toBe(slugs.length);
      for (const s of slugs) expect(s).toMatch(/^[a-z0-9-]+$/);
    });

    it("cada contacto cae en una etapa sembrada; un perdido trae motivo", () => {
      for (const c of negocio.contactos) {
        expect(ETAPAS).toContain(c.stage);
        if (c.stage === "Perdido") expect(c.lossReason).toBeDefined();
      }
    });

    it("cada hilo tiene mensajes en orden cronológico y montos válidos", () => {
      for (const c of negocio.contactos) {
        expect(c.thread.length).toBeGreaterThan(0);
        const horas = c.thread.map((m) => m.hoursAgo);
        expect(horas).toEqual([...horas].sort((a, b) => b - a));
        if (c.monto !== undefined) expect(c.monto).toBeGreaterThan(0);
      }
    });

    it("en la bandeja, cada mensaje va después del anterior y ninguno en el futuro", () => {
      const now = new Date();
      for (const c of negocio.contactos) {
        const t = momentosDelHilo(c.thread, now).map((d) => d.getTime());
        for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]!);
        expect(t[t.length - 1]).toBeLessThanOrEqual(now.getTime());
      }
    });

    it("el KB no está vacío y el Laboratorio usa personas reales", () => {
      expect(negocio.kb.length).toBeGreaterThan(0);
      for (const caso of negocio.laboratorio.casos) {
        expect(PERSONA_KEYS.has(caso.persona)).toBe(true);
      }
    });

    it("sin agenda no hay citas", () => {
      if (negocio.agenda) return;
      for (const c of negocio.contactos) expect(c.citas ?? []).toEqual([]);
    });
  });

  const agenda = negocio.agenda;
  if (!agenda) continue;

  describe(`agenda del demo ${negocio.id}`, () => {
    const citas = negocio.contactos.flatMap((c) => c.citas ?? []);

    it("dos citas nunca comparten hora (no chocan con el anti doble-booking)", () => {
      const horas = citas.map((c) => c.hora);
      expect(new Set(horas).size).toBe(horas.length);
    });

    it("hay al menos una cita próxima agendada (para mostrar recordatorios)", () => {
      expect(citas.some((c) => c.dias > 0 && c.status === "agendada")).toBe(true);
    });

    it("cualquier día de la semana, cada cita cae en horario y del lado correcto de hoy", () => {
      for (const now of AHORAS) {
        for (const cita of citas) {
          const instante = instanteDeCita(cita, agenda, now);
          expect(instante, `${cita.hora} desde ${now.toISOString()}`).not.toBeNull();
          if (cita.dias >= 0) expect(instante!.getTime()).toBeGreaterThan(now.getTime());
          else expect(instante!.getTime()).toBeLessThan(now.getTime());

          const dia = dayIsoInTz(instante!, agenda.timezone);
          const intervalos = agenda.weeklyHours[weekdayKeyOf(dia, agenda.timezone)!];
          expect(intervalos, `${dia} sin horario`).toBeDefined();
        }
      }
    });
  });
}
