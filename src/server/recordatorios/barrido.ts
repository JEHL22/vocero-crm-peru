import { and, desc, eq, gt, inArray, isNotNull, lte } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { newId } from "@/lib/db/ids";
import { scoped } from "@/lib/db/tenant";
import { dayLabelInTz, timeInTz } from "@/lib/time/slots";
import { getSettings } from "@/server/agenda/settings";
import { getBranding } from "@/server/branding";
import {
  decidirRecordatorio,
  MINUTOS_MINIMOS,
  normalizarOffsets,
  variablesDelRecordatorio,
} from "@/server/recordatorios/reglas";
import { sendTemplate } from "@/server/whatsapp/templates";

/**
 * Fork 900 — Un barrido de recordatorios: mira las citas próximas de cada
 * organización con recordatorios encendidos y manda lo que toca.
 *
 * Idempotente por diseño: la fila de `booking_reminder` se RESERVA (insert con
 * `on conflict do nothing`) antes de llamar a Meta. Solo quien la reservó
 * envía; un barrido cruzado o un reinicio nunca duplican el aviso.
 */

const HORA_MS = 60 * 60 * 1000;

export type ResultadoBarrido = { enviados: number; fallidos: number; saltados: number };

export async function barrerRecordatorios(now = new Date()): Promise<ResultadoBarrido> {
  const total: ResultadoBarrido = { enviados: 0, fallidos: 0, saltados: 0 };
  // Lectura de sistema (sin sesión): qué organizaciones los tienen encendidos.
  // Todo lo que sigue va con scoped() a esa organización.
  const configs = await getDb()
    .select()
    .from(schema.reminderSettings)
    .where(isNotNull(schema.reminderSettings.templateId));

  for (const config of configs) {
    try {
      const r = await barrerOrganizacion(config, now);
      total.enviados += r.enviados;
      total.fallidos += r.fallidos;
      total.saltados += r.saltados;
    } catch (err) {
      // Una organización rota no deja sin recordatorios a las demás.
      console.error(`[recordatorios] barrido de ${config.organizationId} falló:`, err);
    }
  }
  return total;
}

async function barrerOrganizacion(
  config: typeof schema.reminderSettings.$inferSelect,
  now: Date
): Promise<ResultadoBarrido> {
  const r: ResultadoBarrido = { enviados: 0, fallidos: 0, saltados: 0 };
  const org = config.organizationId;
  const offsets = normalizarOffsets(config.hoursBefore);
  if (!config.templateId || offsets.length === 0) return r;
  const db = getDb();

  const desde = new Date(now.getTime() + MINUTOS_MINIMOS * 60 * 1000);
  const hasta = new Date(now.getTime() + offsets[0]! * HORA_MS);
  const citas = await db
    .select({ booking: schema.booking, contact: schema.contact })
    .from(schema.booking)
    .innerJoin(schema.contact, eq(schema.booking.contactId, schema.contact.id))
    .where(
      scoped(
        schema.booking.organizationId,
        org,
        eq(schema.booking.kind, "session"),
        eq(schema.booking.status, "agendada"),
        eq(schema.booking.isTest, false),
        gt(schema.booking.scheduledAt, desde),
        lte(schema.booking.scheduledAt, hasta)
      )
    );
  if (citas.length === 0) return r;

  const registrados = await db
    .select({
      bookingId: schema.bookingReminder.bookingId,
      hoursBefore: schema.bookingReminder.hoursBefore,
      scheduledFor: schema.bookingReminder.scheduledFor,
    })
    .from(schema.bookingReminder)
    .where(
      scoped(
        schema.bookingReminder.organizationId,
        org,
        inArray(
          schema.bookingReminder.bookingId,
          citas.map((c) => c.booking.id)
        )
      )
    );
  // 903: un aviso de una hora ANTERIOR de la cita no cuenta: se movió.
  const horaActual = new Map(citas.map((c) => [c.booking.id, c.booking.scheduledAt.getTime()]));
  const porCita = new Map<string, Set<number>>();
  for (const fila of registrados) {
    if (fila.scheduledFor.getTime() !== horaActual.get(fila.bookingId)) continue;
    const set = porCita.get(fila.bookingId) ?? new Set<number>();
    set.add(fila.hoursBefore);
    porCita.set(fila.bookingId, set);
  }

  const { timezone } = await getSettings(org);
  const negocio = (await getBranding(org)).name;

  for (const { booking, contact } of citas) {
    const decision = decidirRecordatorio({
      scheduledAt: booking.scheduledAt,
      // 903: `updatedAt` y no `createdAt`: a quien le acaban de mover la cita
      // a dentro de 5 h tampoco se le manda «le recordamos su cita».
      sabidaDesde: booking.updatedAt,
      offsets,
      yaRegistrados: porCita.get(booking.id) ?? new Set(),
      now,
    });

    for (const s of decision.saltar) {
      const reservada = await reservar(org, booking, s.horas, "skipped", s.motivo);
      if (reservada) r.saltados++;
    }
    if (decision.enviar === null) continue;

    const filaId = await reservar(org, booking, decision.enviar, "pending", null);
    if (!filaId) continue; // otro barrido se la llevó

    const conversationId = await conversacionDeLaCita(org, booking, contact.id);
    if (!conversationId) {
      await cerrar(filaId, "skipped", null, "El cliente no tiene una conversación de WhatsApp");
      r.saltados++;
      continue;
    }

    const iso = booking.scheduledAt.toISOString();
    const cuando = `${dayLabelInTz(iso, timezone, now)} a las ${timeInTz(iso, timezone)}`;
    try {
      const { messageId } = await sendTemplate({
        organizationId: org,
        conversationId,
        templateId: config.templateId,
        variables: variablesDelRecordatorio({
          nombreCliente: contact.name,
          cuando,
          negocio,
        }),
      });
      await cerrar(filaId, "sent", messageId, null);
      r.enviados++;
    } catch (err) {
      const detalle = err instanceof Error ? err.message : "Error desconocido";
      await cerrar(filaId, "failed", null, detalle);
      console.error(`[recordatorios] cita ${booking.id} (${decision.enviar} h): ${detalle}`);
      r.fallidos++;
    }
  }
  return r;
}

/** Reserva la fila (cita, horas, hora de la cita). Devuelve su id, o null si ya existía. */
async function reservar(
  organizationId: string,
  booking: { id: string; scheduledAt: Date },
  hoursBefore: number,
  status: "pending" | "skipped",
  detail: string | null
): Promise<string | null> {
  const filas = await getDb()
    .insert(schema.bookingReminder)
    .values({
      id: newId("bookingReminder"),
      organizationId,
      bookingId: booking.id,
      hoursBefore,
      scheduledFor: booking.scheduledAt,
      status,
      detail,
    })
    .onConflictDoNothing({
      target: [
        schema.bookingReminder.bookingId,
        schema.bookingReminder.hoursBefore,
        schema.bookingReminder.scheduledFor,
      ],
    })
    .returning({ id: schema.bookingReminder.id });
  return filas[0]?.id ?? null;
}

async function cerrar(
  id: string,
  status: "sent" | "failed" | "skipped",
  messageId: string | null,
  detail: string | null
): Promise<void> {
  await getDb()
    .update(schema.bookingReminder)
    .set({ status, messageId, detail, updatedAt: new Date() })
    .where(eq(schema.bookingReminder.id, id));
}

/**
 * Por dónde se manda: la conversación donde se agendó o, si la cita se creó a
 * mano, la conversación de WhatsApp más reciente del cliente. Las plantillas
 * solo existen en WhatsApp y nunca en una conversación del Laboratorio.
 */
async function conversacionDeLaCita(
  organizationId: string,
  booking: typeof schema.booking.$inferSelect,
  contactId: string
): Promise<string | null> {
  const db = getDb();
  if (booking.conversationId) {
    const propia = (
      await db
        .select({ id: schema.conversation.id })
        .from(schema.conversation)
        .where(
          scoped(
            schema.conversation.organizationId,
            organizationId,
            eq(schema.conversation.id, booking.conversationId),
            eq(schema.conversation.channel, "whatsapp"),
            eq(schema.conversation.isTest, false)
          )
        )
        .limit(1)
    )[0];
    if (propia) return propia.id;
  }
  const otra = (
    await db
      .select({ id: schema.conversation.id })
      .from(schema.conversation)
      .where(
        scoped(
          schema.conversation.organizationId,
          organizationId,
          and(
            eq(schema.conversation.contactId, contactId),
            eq(schema.conversation.channel, "whatsapp"),
            eq(schema.conversation.isTest, false)
          )
        )
      )
      .orderBy(desc(schema.conversation.lastMessageAt))
      .limit(1)
  )[0];
  return otra?.id ?? null;
}
