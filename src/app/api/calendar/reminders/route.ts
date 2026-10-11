import { z } from "zod";
import { apiError, parseBody, withConfigAuth } from "@/lib/api";
import { agendaDisabledResponse, agendaEnabled } from "@/server/agenda/flag";
import { REMINDER_OFFSETS } from "@/server/recordatorios/reglas";
import {
  getReminderSettings,
  plantillasElegibles,
  recordatoriosRecientes,
  ReminderSettingsError,
  upsertReminderSettings,
} from "@/server/recordatorios/settings";

export const dynamic = "force-dynamic";

/**
 * Fork 900 — Recordatorios de cita: la elección del dueño, las plantillas que
 * puede elegir y los últimos avisos (para ver que funcionan o por qué no).
 */
export const GET = withConfigAuth(async (session) => {
  if (!agendaEnabled()) return agendaDisabledResponse();
  const [settings, templates, recientes] = await Promise.all([
    getReminderSettings(session.organizationId),
    plantillasElegibles(session.organizationId),
    recordatoriosRecientes(session.organizationId),
  ]);
  return Response.json({
    settings,
    offsets: REMINDER_OFFSETS,
    templates,
    recientes: recientes.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      scheduledAt: r.scheduledAt.toISOString(),
    })),
  });
});

const putSchema = z.object({
  templateId: z.string().min(1).nullable(),
  // Tope holgado: repetidos y valores fuera del catálogo los limpia
  // `normalizarOffsets`; aquí solo se corta un cuerpo absurdo.
  hoursBefore: z.array(z.number().int()).max(10),
});

export const PUT = withConfigAuth(async (session, req: Request) => {
  if (!agendaEnabled()) return agendaDisabledResponse();
  const body = await parseBody(req, putSchema);
  if (!body.ok) return body.response;
  try {
    const settings = await upsertReminderSettings(session.organizationId, body.data);
    return Response.json({ settings });
  } catch (err) {
    if (err instanceof ReminderSettingsError) {
      return apiError(422, "invalid_body", err.message);
    }
    throw err;
  }
});
