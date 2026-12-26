import { and, desc, eq } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { newId } from "@/lib/db/ids";
import { scoped } from "@/lib/db/tenant";
import { countVariables } from "@/lib/templates";
import {
  BOTONES_DEL_RECORDATORIO,
  normalizarOffsets,
  type ReminderOffset,
} from "@/server/recordatorios/reglas";
import { createTemplate } from "@/server/whatsapp/templates";
import { REGION_TEMPLATE_LANGUAGE } from "@/lib/region";

/**
 * Fork 900 — Lo que el dueño elige en Ajustes → Agenda → Recordatorios.
 */

export type ReminderSettings = {
  /** null ⇒ recordatorios apagados. */
  templateId: string | null;
  hoursBefore: ReminderOffset[];
};

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  templateId: null,
  hoursBefore: [24],
};

export class ReminderSettingsError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ReminderSettingsError";
  }
}

export async function getReminderSettings(
  organizationId: string
): Promise<ReminderSettings> {
  const rows = await getDb()
    .select()
    .from(schema.reminderSettings)
    .where(scoped(schema.reminderSettings.organizationId, organizationId))
    .limit(1);
  const row = rows[0];
  if (!row) return DEFAULT_REMINDER_SETTINGS;
  return {
    templateId: row.templateId,
    hoursBefore: normalizarOffsets(row.hoursBefore),
  };
}

/**
 * Guarda la elección. La plantilla tiene que ser de esta organización y estar
 * APROBADA: una pendiente o rechazada haría que cada aviso fallara en Meta, y
 * el dueño se enteraría por un cliente que no llegó.
 */
export async function upsertReminderSettings(
  organizationId: string,
  input: { templateId: string | null; hoursBefore: readonly unknown[] }
): Promise<ReminderSettings> {
  const hoursBefore = normalizarOffsets(input.hoursBefore);
  if (input.templateId) {
    const tpl = (
      await getDb()
        .select({ status: schema.template.status })
        .from(schema.template)
        .where(
          scoped(
            schema.template.organizationId,
            organizationId,
            eq(schema.template.id, input.templateId)
          )
        )
        .limit(1)
    )[0];
    if (!tpl) throw new ReminderSettingsError("Plantilla no encontrada");
    if (tpl.status !== "approved") {
      throw new ReminderSettingsError(
        "La plantilla todavía no está aprobada por Meta"
      );
    }
    if (hoursBefore.length === 0) {
      throw new ReminderSettingsError("Elige cuándo mandar el recordatorio");
    }
  }

  const now = new Date();
  await getDb()
    .insert(schema.reminderSettings)
    .values({
      id: newId("reminderSettings"),
      organizationId,
      templateId: input.templateId,
      hoursBefore,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: schema.reminderSettings.organizationId,
      set: { templateId: input.templateId, hoursBefore, updatedAt: now },
    });
  return getReminderSettings(organizationId);
}

/** Las plantillas que se pueden elegir: aprobadas, con cuántas variables usan. */
export async function plantillasElegibles(organizationId: string) {
  const rows = await getDb()
    .select({
      id: schema.template.id,
      name: schema.template.name,
      language: schema.template.language,
      category: schema.template.category,
      body: schema.template.body,
    })
    .from(schema.template)
    .where(
      scoped(
        schema.template.organizationId,
        organizationId,
        eq(schema.template.status, "approved")
      )
    )
    .orderBy(schema.template.name);
  return rows.map((r) => ({ ...r, variables: countVariables(r.body) }));
}

/**
 * Fork 903 — Manda a aprobación de Meta la plantilla lista para usar, con sus
 * tres botones: escribirla a mano en el Administrador de WhatsApp es donde más
 * se equivoca quien instala.
 */
export async function crearPlantillaDeRecordatorio(organizationId: string) {
  return createTemplate(organizationId, {
    name: "recordatorio_de_cita",
    language: REGION_TEMPLATE_LANGUAGE,
    category: "UTILITY",
    body: "Hola {{1}}, le recordamos su cita {{2}} en {{3}}. ¿Podrá asistir?",
    examples: ["Ana", "mañana martes, 14 de octubre a las 10:00", "Fisioterapia Equilibrio"],
    quickReplies: [...BOTONES_DEL_RECORDATORIO],
  });
}

/** Los últimos avisos, para que el dueño vea que funcionan (o por qué no). */
export async function recordatoriosRecientes(organizationId: string, limit = 10) {
  return getDb()
    .select({
      id: schema.bookingReminder.id,
      hoursBefore: schema.bookingReminder.hoursBefore,
      status: schema.bookingReminder.status,
      detail: schema.bookingReminder.detail,
      response: schema.bookingReminder.response,
      createdAt: schema.bookingReminder.createdAt,
      scheduledAt: schema.bookingReminder.scheduledFor,
      contactName: schema.contact.name,
    })
    .from(schema.bookingReminder)
    .innerJoin(
      schema.booking,
      and(
        eq(schema.bookingReminder.bookingId, schema.booking.id),
        eq(schema.booking.organizationId, organizationId)
      )
    )
    .leftJoin(schema.contact, eq(schema.booking.contactId, schema.contact.id))
    .where(scoped(schema.bookingReminder.organizationId, organizationId))
    .orderBy(desc(schema.bookingReminder.createdAt))
    .limit(limit);
}
