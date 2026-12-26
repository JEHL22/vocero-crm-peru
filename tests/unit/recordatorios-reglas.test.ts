import { describe, expect, it } from "vitest";
import {
  decidirRecordatorio,
  normalizarOffsets,
  variablesDelRecordatorio,
} from "@/server/recordatorios/reglas";

// Cita: miércoles 14 de octubre de 2026, 10:00 en Lima = 15:00 UTC.
const CITA = new Date("2026-10-14T15:00:00.000Z");
const h = (horas: number) => new Date(CITA.getTime() - horas * 3_600_000);
const CREADA_HACE_DIAS = new Date("2026-10-10T12:00:00.000Z");
const NADA = new Set<number>();

describe("decidirRecordatorio", () => {
  it("antes de la hora no manda nada", () => {
    const d = decidirRecordatorio({
      scheduledAt: CITA,
      sabidaDesde: CREADA_HACE_DIAS,
      offsets: [24, 2],
      yaRegistrados: NADA,
      now: h(30),
    });
    expect(d).toEqual({ enviar: null, saltar: [] });
  });

  it("a las 24 h manda el de 24", () => {
    const d = decidirRecordatorio({
      scheduledAt: CITA,
      sabidaDesde: CREADA_HACE_DIAS,
      offsets: [24, 2],
      yaRegistrados: NADA,
      now: h(23.9),
    });
    expect(d.enviar).toBe(24);
    expect(d.saltar).toEqual([]);
  });

  it("a las 2 h, con el de 24 ya enviado, manda el de 2", () => {
    const d = decidirRecordatorio({
      scheduledAt: CITA,
      sabidaDesde: CREADA_HACE_DIAS,
      offsets: [24, 2],
      yaRegistrados: new Set([24]),
      now: h(1.9),
    });
    expect(d.enviar).toBe(2);
  });

  it("si se juntan los dos, manda solo el más cercano y salta el otro", () => {
    const d = decidirRecordatorio({
      scheduledAt: CITA,
      sabidaDesde: CREADA_HACE_DIAS,
      offsets: [24, 2],
      yaRegistrados: NADA,
      now: h(1.5),
    });
    expect(d.enviar).toBe(2);
    expect(d.saltar.map((s) => s.horas)).toEqual([24]);
  });

  it("una cita reservada 3 h antes no recibe el de 24, sí el de 2", () => {
    const createdAt = h(3);
    expect(
      decidirRecordatorio({ scheduledAt: CITA, sabidaDesde: createdAt, offsets: [24, 2], yaRegistrados: NADA, now: h(2.5) })
        .enviar
    ).toBeNull();
    const d = decidirRecordatorio({ scheduledAt: CITA, sabidaDesde: createdAt, offsets: [24, 2], yaRegistrados: NADA, now: h(1.9) });
    expect(d.enviar).toBe(2);
    expect(d.saltar).toEqual([]);
  });

  it("a menos de 30 minutos de la cita ya no manda nada", () => {
    const d = decidirRecordatorio({
      scheduledAt: CITA,
      sabidaDesde: CREADA_HACE_DIAS,
      offsets: [24, 2],
      yaRegistrados: NADA,
      now: h(0.4),
    });
    expect(d).toEqual({ enviar: null, saltar: [] });
  });

  it("lo ya registrado no se repite", () => {
    const d = decidirRecordatorio({
      scheduledAt: CITA,
      sabidaDesde: CREADA_HACE_DIAS,
      offsets: [24],
      yaRegistrados: new Set([24]),
      now: h(10),
    });
    expect(d.enviar).toBeNull();
  });
});

describe("normalizarOffsets", () => {
  it("descarta lo inválido y los repetidos, de mayor a menor", () => {
    expect(normalizarOffsets([2, 24, 24, 5, "x", null])).toEqual([24, 2]);
    expect(normalizarOffsets([])).toEqual([]);
  });
});

describe("variablesDelRecordatorio", () => {
  it("{{1}} nombre, {{2}} cuándo, {{3}} negocio", () => {
    expect(
      variablesDelRecordatorio({ nombreCliente: "María", cuando: "mañana a las 10:00", negocio: "Fisiosalud" })
    ).toEqual(["María", "mañana a las 10:00", "Fisiosalud"]);
  });

  it("un contacto sin nombre (guarda su número) se saluda como «cliente»", () => {
    expect(
      variablesDelRecordatorio({ nombreCliente: "51987654321", cuando: "x", negocio: "y" })[0]
    ).toBe("cliente");
    expect(
      variablesDelRecordatorio({ nombreCliente: "+51 987 654 321", cuando: "x", negocio: "y" })[0]
    ).toBe("cliente");
  });
});
