/**
 * Fork 900 — Qué recordatorio le toca a una cita. Puro (sin BD ni reloj
 * propio) para poder probar cada borde con fechas fijas.
 *
 * Las reglas, en el orden en que importan:
 *
 * 1. Un aviso de `h` horas solo vale si la cita YA EXISTÍA cuando tocaba
 *    mandarlo. Una cita reservada 3 h antes no recibe el "le recordamos su cita
 *    de mañana": el cliente acaba de agendar, no se le olvidó.
 * 2. Nada a menos de `MINUTOS_MINIMOS` de la hora: un recordatorio que llega
 *    cuando el cliente ya debería ir en camino solo estorba.
 * 3. Si se juntan dos avisos (el servidor estuvo caído, o se encendió tarde),
 *    sale SOLO el más cercano a la cita y los demás se saltan: dos plantillas
 *    seguidas sobre la misma cita parecen un error, y cada una cuesta.
 */

/** Las anticipaciones que el dueño puede elegir en Ajustes → Agenda. */
export const REMINDER_OFFSETS = [24, 2] as const;
export type ReminderOffset = (typeof REMINDER_OFFSETS)[number];

export const MINUTOS_MINIMOS = 30;

const HORA_MS = 60 * 60 * 1000;

export function isReminderOffset(n: unknown): n is ReminderOffset {
  return (REMINDER_OFFSETS as readonly unknown[]).includes(n);
}

/** Lo elegido, limpio: sin repetidos, solo valores válidos, de mayor a menor. */
export function normalizarOffsets(raw: readonly unknown[]): ReminderOffset[] {
  const set = new Set(raw.filter(isReminderOffset));
  return [...set].sort((a, b) => b - a);
}

export type Decision = {
  /** El aviso que se manda ahora (o null si no toca ninguno). */
  enviar: ReminderOffset | null;
  /** Avisos vencidos que ya no se mandan, con su motivo. */
  saltar: { horas: ReminderOffset; motivo: string }[];
};

export function decidirRecordatorio(input: {
  scheduledAt: Date;
  /** Desde cuándo la cita tiene ESTA hora (se creó o se movió por última vez). */
  sabidaDesde: Date;
  offsets: readonly ReminderOffset[];
  /** Horas para las que ya hay fila en la bitácora (enviado, fallido o saltado). */
  yaRegistrados: ReadonlySet<number>;
  now: Date;
}): Decision {
  const cita = input.scheduledAt.getTime();
  const ahora = input.now.getTime();
  const limite = cita - MINUTOS_MINIMOS * 60 * 1000;

  if (ahora >= limite) return { enviar: null, saltar: [] };

  const vencidos: ReminderOffset[] = [];
  for (const h of normalizarOffsets(input.offsets)) {
    if (input.yaRegistrados.has(h)) continue;
    const tocaba = cita - h * HORA_MS;
    if (ahora < tocaba) continue; // todavía no es hora
    if (input.sabidaDesde.getTime() > tocaba) continue; // regla 1
    vencidos.push(h);
  }
  if (vencidos.length === 0) return { enviar: null, saltar: [] };

  // regla 3: el más cercano a la cita es el de MENOS horas.
  const enviar = vencidos.reduce((a, b) => (b < a ? b : a));
  return {
    enviar,
    saltar: vencidos
      .filter((h) => h !== enviar)
      .map((horas) => ({
        horas,
        motivo: `Se pasó la hora de este aviso; se mandó el de ${enviar} h.`,
      })),
  };
}

/**
 * Los valores de la plantilla, en orden fijo y documentado en Ajustes:
 *   {{1}} nombre del cliente · {{2}} día y hora de la cita · {{3}} el negocio.
 * `sendTemplate` toma solo los que la plantilla usa, así que una plantilla de
 * una o dos variables también sirve.
 */
export function variablesDelRecordatorio(input: {
  nombreCliente: string;
  cuando: string;
  negocio: string;
}): string[] {
  const nombre = input.nombreCliente.trim();
  // Un contacto sin nombre guarda su número: "Hola 51987654321" se lee mal.
  const nombreUsable = nombre && !/^\+?\d[\d\s-]*$/.test(nombre) ? nombre : "cliente";
  return [nombreUsable, input.cuando, input.negocio.trim() || "nosotros"];
}

/** Fork 903 — Los botones de la plantilla que crea Ajustes → Agenda. */
export const BOTONES_DEL_RECORDATORIO = ["Confirmar", "Reprogramar", "Cancelar"] as const;

export type Boton = "confirmar" | "cancelar";

/**
 * Qué pidió con el botón. Vale también para plantillas hechas en Meta con otro
 * rótulo («Confirmo», «Cancelar cita»). «Reprogramar» da null a propósito:
 * elegir otra hora es una conversación, y esa la lleva el agente o el equipo.
 */
export function interpretarBoton(texto: string | null | undefined): Boton | null {
  const t = (texto ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (/^(si )?confirm(ar|o)\b/.test(t)) return "confirmar";
  if (/^cancel(ar|o)\b/.test(t)) return "cancelar";
  return null;
}

/**
 * Qué hacer con el botón, según cómo está HOY la cita. El mensaje se queda en
 * el teléfono del cliente para siempre: puede tocarlo cuando la cita ya se
 * canceló, ya pasó o se movió a otra hora. En esos casos no se cambia nada.
 */
export function decidirBoton(input: {
  boton: Boton;
  estado: "agendada" | "realizada" | "no_show" | "cancelada";
  scheduledAt: Date;
  /** La hora de la cita cuando salió el aviso. */
  avisadaPara: Date;
  now: Date;
}): "confirmar" | "cancelar" | "ya-cancelada" | "movida" | "pasada" {
  if (input.estado === "cancelada") return "ya-cancelada";
  if (input.estado !== "agendada" || input.scheduledAt <= input.now) return "pasada";
  if (input.scheduledAt.getTime() !== input.avisadaPara.getTime()) return "movida";
  return input.boton;
}
