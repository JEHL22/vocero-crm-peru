import { eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { scoped } from "@/lib/db/tenant";
import { dayLabelInTz, timeInTz } from "@/lib/time/slots";
import { cancelBooking } from "@/server/agenda/service";
import { getSettings } from "@/server/agenda/settings";
import { publish } from "@/server/events/bus";
import { sendText } from "@/server/inbox/send";
import { decidirBoton, interpretarBoton } from "@/server/recordatorios/reglas";

/**
 * Fork 903 — El cliente tocó un botón del recordatorio.
 *
 * Confirmar y cancelar NO pasan por la IA: son dos decisiones cerradas, y una
 * regla fija no se equivoca, contesta al instante y no cuesta tokens. Lo demás
 * («Reprogramar», otra plantilla, texto libre) sigue su camino de siempre.
 *
 * La cita se identifica por el mensaje que el cliente contestó (`context.id`
 * del webhook), no por el rótulo ni por «su próxima cita»: con dos citas en la
 * semana, el botón vale para la del aviso que tocó. El aviso tiene que ser de
 * ESTA conversación: nadie cancela la cita de otro.
 *
 * Devuelve true si quedó atendido (no hay que despertar al agente).
 */
export async function atenderBotonDeRecordatorio(input: {
  organizationId: string;
  conversationId: string;
  texto: string | null;
  /** `wamid` del mensaje cuyo botón tocó. */
  citado: string | null;
  now?: Date;
}): Promise<boolean> {
  const { organizationId, conversationId, citado } = input;
  const boton = interpretarBoton(input.texto);
  if (!boton || !citado) return false;

  const db = getDb();
  const [fila] = await db
    .select({ aviso: schema.bookingReminder, cita: schema.booking })
    .from(schema.bookingReminder)
    .innerJoin(schema.message, eq(schema.bookingReminder.messageId, schema.message.id))
    .innerJoin(schema.booking, eq(schema.bookingReminder.bookingId, schema.booking.id))
    .where(
      scoped(
        schema.bookingReminder.organizationId,
        organizationId,
        eq(schema.message.waMessageId, citado),
        eq(schema.message.conversationId, conversationId)
      )
    )
    .limit(1);
  if (!fila) return false;

  const now = input.now ?? new Date();
  const { aviso, cita } = fila;
  const decision = decidirBoton({
    boton,
    estado: cita.status,
    scheduledAt: cita.scheduledAt,
    avisadaPara: aviso.scheduledFor,
    now,
  });

  if (decision === "cancelar") {
    await cancelBooking({ organizationId, bookingId: cita.id });
  }
  if (decision === "cancelar" || decision === "confirmar") {
    await db
      .update(schema.bookingReminder)
      .set({
        response: decision === "confirmar" ? "confirmada" : "cancelada",
        respondedAt: now,
        updatedAt: now,
      })
      .where(
        scoped(
          schema.bookingReminder.organizationId,
          organizationId,
          eq(schema.bookingReminder.id, aviso.id)
        )
      );
    publish(organizationId, { type: "booking.updated", data: { bookingId: cita.id } });
  }

  const { timezone } = await getSettings(organizationId);
  const iso = cita.scheduledAt.toISOString();
  const cuando = `${dayLabelInTz(iso, timezone, now)} a las ${timeInTz(iso, timezone)}`;
  try {
    await sendText({ organizationId, conversationId, text: RESPUESTA[decision](cuando) });
  } catch (err) {
    // La decisión ya está guardada: que falle el acuse no la deshace.
    console.error(
      `[recordatorios] no salió el acuse del botón (cita ${cita.id}):`,
      err instanceof Error ? err.message : err
    );
  }
  return true;
}

const RESPUESTA: Record<ReturnType<typeof decidirBoton>, (cuando: string) => string> = {
  confirmar: (c) => `¡Gracias! Su cita queda confirmada: ${c}. Lo esperamos.`,
  cancelar: (c) =>
    `Listo, su cita del ${c.replace(/^(hoy|mañana) /, "")} quedó cancelada. Si desea otra fecha, escríbanos por aquí.`,
  "ya-cancelada": () => "Esa cita ya estaba cancelada. Si desea otra fecha, escríbanos por aquí.",
  movida: (c) =>
    `Ese aviso era de la hora anterior: su cita ahora es ${c}. No cambiamos nada; si necesita cancelarla, escríbanos por aquí.`,
  pasada: () => "Esa cita ya pasó. Si desea otra fecha, escríbanos por aquí.",
};
