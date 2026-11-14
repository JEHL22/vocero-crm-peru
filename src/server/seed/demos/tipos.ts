import type { Interval, WeekdayKey } from "@/lib/time/slots";

/**
 * Un negocio de demostración es SOLO DATOS. El motor que los carga vive en
 * `src/server/seed/demo.ts` y no sabe de ferreterías ni de consultorios: para
 * sumar un rubro nuevo basta con un archivo más en esta carpeta y una línea en
 * el catálogo (`index.ts`). `tests/unit/demos.test.ts` valida cada uno.
 */

/** Las etapas con que nace toda organización (`auth/on-signup.ts`). */
export type EtapaDemo =
  | "Nuevo"
  | "En conversación"
  | "Interesado"
  | "Cliente"
  | "Perdido";

/** Mismos valores que `lead_stage_event.loss_reason`. */
export type MotivoPerdida =
  | "precio"
  | "no_es_perfil"
  | "sin_presupuesto"
  | "eligio_otro"
  | "nunca_contesto"
  | "otro";

export type MensajeDemo = {
  dir: "in" | "out";
  text: string;
  /** Antigüedad relativa a la carga: el demo siempre se ve reciente. */
  hoursAgo: number;
  ai?: boolean;
};

/**
 * Una cita relativa a HOY en la zona del negocio. El motor la corre al día
 * hábil más cercano (hacia el futuro si `dias >= 0`, hacia el pasado si no)
 * en el que `hora` cae dentro del horario semanal.
 */
export type CitaDemo = {
  dias: number;
  /** "HH:mm" de pared. Distinta en cada cita del negocio: dos citas a la
   *  misma hora podrían caer el mismo día y chocar con el índice anti
   *  doble-booking. */
  hora: string;
  status: "agendada" | "realizada" | "no_show" | "cancelada";
  source?: "manual" | "ai";
  notes?: string;
};

export type ContactoDemo = {
  /** Único dentro del negocio; forma la identidad `demo:<negocio>:<slug>`. */
  slug: string;
  name: string;
  notes?: string;
  stage: EtapaDemo;
  /** Obligatorio si `stage` es "Perdido": la base lo exige. */
  lossReason?: MotivoPerdida;
  /** Monto del trato en la moneda del negocio, en unidades (no centavos). */
  monto?: number;
  priority?: "alta" | "media" | "baja";
  /** La conversación quedó en manos de una persona (el agente escaló). */
  handoff?: boolean;
  thread: MensajeDemo[];
  citas?: CitaDemo[];
};

export type EntradaKbDemo =
  | { kind: "block"; content: string }
  | { kind: "qa"; question: string; answer: string };

export type CasoLaboratorioDemo = {
  /** Una `key` de `src/server/lab/personas.ts`. */
  persona: string;
  veredicto: "verde" | "amarillo" | "rojo";
  hallazgos: unknown[];
  transcript: { role: "cliente" | "agente"; text: string }[];
};

export type NegocioDemo = {
  /** Clave del catálogo y de la identidad de sus contactos. */
  id: string;
  /** Para los mensajes del CLI y de la API. */
  nombre: string;
  /** Moneda de `monto`. */
  moneda: string;
  contactos: ContactoDemo[];
  /** Debe dejar un hueco INTENCIONAL para que el Laboratorio lo encuentre. */
  kb: EntradaKbDemo[];
  agente: {
    name: string;
    tone: string;
    instructions: string;
    escalationRules: string;
    greeting: string;
  };
  laboratorio: { score: number; casos: CasoLaboratorioDemo[] };
  /**
   * 049 — Respuestas rápidas («/atajo» en el compositor) del rubro. Sin ellas
   * se cargan las genéricas del original.
   */
  respuestasRapidas?: { atajo: string; texto: string }[];
  /** Sin agenda, el negocio no siembra horario ni citas. */
  agenda?: {
    /** Hora de PARED, como `calendar_settings.weekly_hours`. */
    weeklyHours: Partial<Record<WeekdayKey, Interval[]>>;
    slotMinutes: number;
    timezone: string;
  };
};
