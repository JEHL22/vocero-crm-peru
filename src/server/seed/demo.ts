import { asc, like } from "drizzle-orm";
import type { getDb } from "@/lib/db";
import { schema } from "@/lib/db";
import { newId } from "@/lib/db/ids";
import { scoped } from "@/lib/db/tenant";
import {
  addDaysISO,
  todayInTz,
  weekdayKeyOf,
  zonedWallClockToUtc,
} from "@/lib/time/slots";
import { negocioDemo, type NegocioDemo } from "@/server/seed/demos";
import type { CitaDemo } from "@/server/seed/demos/tipos";
import { RESPUESTAS_DEMO } from "@/server/quick-replies";

/**
 * Motor del negocio de demostración (FR-075). Los DATOS de cada rubro viven
 * en `src/server/seed/demos/`; aquí solo se cargan.
 *
 * Idempotente: borra lo demo previo de la organización y reinserta, todo en
 * una transacción (o se carga entero, o no se toca nada).
 *
 * Seguridad — un demo jamás le escribe a una persona real. Sus contactos no
 * tienen teléfono ni BSUID: su identidad es `demo:<negocio>:<slug>`, y sin
 * teléfono ni BSUID todo envío (texto, adjunto, plantilla, recordatorio) se
 * corta en `destinatarioMeta` ANTES de llamar a Meta. Esto importa porque el
 * botón «Cargar datos de demostración» está en una instancia de producción.
 */

type Db = ReturnType<typeof getDb>;
type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

const HOURS = 60 * 60 * 1000;

/** Prefijo reservado de la identidad de los contactos demo. */
export const PREFIJO_DEMO = "demo:";

export function identidadDemo(negocioId: string, slug: string): string {
  return `${PREFIJO_DEMO}${negocioId}:${slug}`;
}

export function esIdentidadDemo(waIdentity: string): boolean {
  return waIdentity.startsWith(PREFIJO_DEMO);
}

function minutos(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

/**
 * El instante UTC de una cita demo: el día hábil más cercano a HOY + `dias`
 * (hacia adelante si `dias >= 0`, hacia atrás si no) en que la cita cabe
 * completa en el horario. Una cita futura nunca cae antes de `now`.
 * null si en dos semanas no hay día que la acepte (dato mal escrito).
 */
export function instanteDeCita(
  cita: CitaDemo,
  agenda: NonNullable<NegocioDemo["agenda"]>,
  now: Date
): Date | null {
  const paso = cita.dias >= 0 ? 1 : -1;
  const inicio = minutos(cita.hora);
  const fin = inicio + agenda.slotMinutes;
  const hoy = todayInTz(now, agenda.timezone);

  for (let i = 0; i < 14; i++) {
    const dia = addDaysISO(hoy, cita.dias + paso * i);
    const clave = weekdayKeyOf(dia, agenda.timezone);
    const intervalos = (clave && agenda.weeklyHours[clave]) || [];
    const cabe = intervalos.some(
      (iv) => minutos(iv.start) <= inicio && fin <= minutos(iv.end)
    );
    if (!cabe) continue;
    const instante = zonedWallClockToUtc(dia, cita.hora, agenda.timezone);
    if (!instante) continue;
    if (paso > 0 && instante <= now) continue;
    return instante;
  }
  return null;
}

/**
 * El instante de cada mensaje del hilo. Una pregunta y su respuesta suelen
 * compartir `hoursAgo`; con la misma marca de tiempo la bandeja podía pintar
 * la respuesta ANTES que la pregunta. Se separan por un minuto en el orden
 * del hilo, hacia el pasado: el último mensaje nunca queda en el futuro.
 */
export function momentosDelHilo(
  thread: readonly { hoursAgo: number }[],
  now: Date
): Date[] {
  const n = thread.length;
  return thread.map(
    (m, i) => new Date(now.getTime() - m.hoursAgo * HOURS - (n - 1 - i) * 60_000)
  );
}

export type ResultadoSeed = {
  negocio: string;
  contacts: number;
  kbEntries: number;
  bookings: number;
};

export async function seedDemo(
  db: Db,
  organizationId: string,
  negocio: NegocioDemo = negocioDemo()!
): Promise<ResultadoSeed> {
  return db.transaction((tx) => cargar(tx, organizationId, negocio, new Date()));
}

async function cargar(
  tx: Tx,
  organizationId: string,
  negocio: NegocioDemo,
  now: Date
): Promise<ResultadoSeed> {
  // --- Limpieza: SOLO lo demo de ESTA organización. El borrado del contacto
  // arrastra en cascada conversación, mensajes, lead, bitácora y citas. ---
  await tx
    .delete(schema.contact)
    .where(
      scoped(
        schema.contact.organizationId,
        organizationId,
        like(schema.contact.waIdentity, `${PREFIJO_DEMO}%`)
      )
    );
  // KB y corridas del Laboratorio no tienen marca demo: el CLI con --force
  // las reemplaza; la API solo siembra una organización vacía.
  await tx
    .delete(schema.kbEntry)
    .where(scoped(schema.kbEntry.organizationId, organizationId));
  await tx
    .delete(schema.agentTestCase)
    .where(scoped(schema.agentTestCase.organizationId, organizationId));
  await tx
    .delete(schema.agentTestRun)
    .where(scoped(schema.agentTestRun.organizationId, organizationId));

  // --- Etapas (por nombre; la primera por posición es donde nace un lead) ---
  const stages = await tx
    .select()
    .from(schema.pipelineStage)
    .where(scoped(schema.pipelineStage.organizationId, organizationId))
    .orderBy(asc(schema.pipelineStage.position));
  const primera = stages[0];
  if (!primera) throw new Error("La organización no tiene etapas");
  const stageByName = new Map(stages.map((s) => [s.name, s]));

  // --- Agenda: el horario del demo, para que sus citas caigan en él ---
  if (negocio.agenda) {
    const { weeklyHours, slotMinutes, timezone } = negocio.agenda;
    await tx
      .insert(schema.calendarSettings)
      .values({
        id: newId("calendarSettings"),
        organizationId,
        weeklyHours,
        slotMinutes,
        timezone,
      })
      .onConflictDoUpdate({
        target: schema.calendarSettings.organizationId,
        set: { weeklyHours, slotMinutes, timezone, updatedAt: now },
      });
  }

  // --- Contactos + conversaciones + mensajes + leads + bitácora + citas ---
  let position = 0;
  let bookings = 0;
  for (const demo of negocio.contactos) {
    const at = (hoursAgo: number) => new Date(now.getTime() - hoursAgo * HOURS);
    const momentos = momentosDelHilo(demo.thread, now);
    const primerMensaje = momentos[0]!;
    const ultimoMensaje = momentos[momentos.length - 1]!;
    const iEntrante = demo.thread.findLastIndex((t) => t.dir === "in");
    const ultimoEntrante = iEntrante >= 0 ? momentos[iEntrante]! : null;

    const contactId = newId("contact");
    await tx.insert(schema.contact).values({
      id: contactId,
      organizationId,
      waIdentity: identidadDemo(negocio.id, demo.slug),
      phone: null,
      waUserId: null,
      name: demo.name,
      notes: demo.notes ?? null,
      createdAt: primerMensaje,
    });

    const conversationId = newId("conversation");
    await tx.insert(schema.conversation).values({
      id: conversationId,
      organizationId,
      contactId,
      lastInboundAt: ultimoEntrante,
      lastMessageAt: ultimoMensaje,
      unreadCount: demo.thread[demo.thread.length - 1]?.dir === "in" ? 1 : 0,
      handoffAt: demo.handoff ? ultimoMensaje : null,
      handoffReason: demo.handoff ? "modelo" : null,
      createdAt: primerMensaje,
    });

    for (const [i, msg] of demo.thread.entries()) {
      const cuando = momentos[i]!;
      await tx.insert(schema.message).values({
        id: newId("message"),
        organizationId,
        conversationId,
        waMessageId: `wamid.demo.${newId("message")}`,
        direction: msg.dir,
        type: "text",
        text: msg.text,
        status: msg.dir === "in" ? "delivered" : "read",
        aiGenerated: msg.ai ?? false,
        origin: msg.ai ? "ai" : "operator",
        waTimestamp: cuando,
        createdAt: cuando,
      });
    }

    const stage = stageByName.get(demo.stage) ?? primera;
    const leadId = newId("lead");
    await tx.insert(schema.lead).values({
      id: leadId,
      organizationId,
      contactId,
      stageId: stage.id,
      position: position++,
      amountCents: demo.monto === undefined ? null : Math.round(demo.monto * 100),
      currency: demo.monto === undefined ? null : negocio.moneda,
      priority: demo.priority ?? null,
      priorityUpdatedAt: demo.priority ? primerMensaje : null,
      lastActivityAt: ultimoMensaje,
      createdAt: primerMensaje,
    });

    // Bitácora: sin ella, Resultados no vería ventas ni embudo en el demo.
    await tx.insert(schema.leadStageEvent).values(
      eventoDeEtapa({ organizationId, leadId, contactId, de: null, a: primera, cuando: primerMensaje })
    );
    if (stage.id !== primera.id) {
      await tx.insert(schema.leadStageEvent).values(
        eventoDeEtapa({
          organizationId,
          leadId,
          contactId,
          de: primera,
          a: stage,
          cuando: ultimoMensaje,
          lossReason: stage.kind === "lost" ? demo.lossReason ?? "otro" : null,
        })
      );
    }

    if (negocio.agenda) {
      for (const cita of demo.citas ?? []) {
        const scheduledAt = instanteDeCita(cita, negocio.agenda, now);
        if (!scheduledAt) continue;
        // Agendada "cuando se habló", no ahora: los recordatorios deciden con
        // `createdAt` si el de 24 h todavía tiene sentido.
        const creada = scheduledAt < ultimoMensaje ? at(24 * 7) : ultimoMensaje;
        const inserted = await tx
          .insert(schema.booking)
          .values({
            id: newId("booking"),
            organizationId,
            kind: "session",
            status: cita.status,
            source: cita.source ?? "manual",
            contactId,
            conversationId,
            leadId,
            scheduledAt,
            durationMinutes: negocio.agenda.slotMinutes,
            notes: cita.notes ?? null,
            createdAt: creada,
            updatedAt: creada,
          })
          // Una cita real del negocio a la misma hora gana: el demo no la pisa.
          .onConflictDoNothing()
          .returning({ id: schema.booking.id });
        bookings += inserted.length;
      }
    }
  }

  // --- Knowledge base (con su hueco intencional) ---
  for (const entry of negocio.kb) {
    await tx.insert(schema.kbEntry).values({
      id: newId("kbEntry"),
      organizationId,
      kind: entry.kind,
      question: entry.kind === "qa" ? entry.question : null,
      answer: entry.kind === "qa" ? entry.answer : null,
      content: entry.kind === "block" ? entry.content : null,
    });
  }

  // --- Comportamiento del agente ---
  await tx
    .update(schema.agentProfile)
    .set({ ...negocio.agente, updatedAt: now })
    .where(scoped(schema.agentProfile.organizationId, organizationId));

  // --- Corrida de Laboratorio de ejemplo (con el hueco encontrado) ---
  const runId = newId("testRun");
  await tx.insert(schema.agentTestRun).values({
    id: runId,
    organizationId,
    status: "done",
    score: negocio.laboratorio.score,
    startedAt: new Date(now.getTime() - 24 * HOURS),
    finishedAt: new Date(now.getTime() - 24 * HOURS + 3 * 60 * 1000),
  });
  for (const c of negocio.laboratorio.casos) {
    await tx.insert(schema.agentTestCase).values({
      id: newId("testCase"),
      organizationId,
      runId,
      persona: c.persona,
      status: "done",
      veredicto: c.veredicto,
      hallazgos: c.hallazgos,
      transcript: c.transcript,
    });
  }

  // 049 — Respuestas rápidas para probar el «/» del compositor. Las del rubro
  // si las trae; si no, las genéricas del original. No pisa ni duplica las que
  // el negocio ya tenga con el mismo atajo.
  await tx
    .insert(schema.quickReply)
    .values(
      (negocio.respuestasRapidas ?? RESPUESTAS_DEMO).map((r) => ({
        id: newId("quickReply"),
        organizationId,
        ...r,
      }))
    )
    .onConflictDoNothing({
      target: [schema.quickReply.organizationId, schema.quickReply.atajo],
    });

  return {
    negocio: negocio.nombre,
    contacts: negocio.contactos.length,
    kbEntries: negocio.kb.length,
    bookings,
  };
}

type Etapa = typeof schema.pipelineStage.$inferSelect;

function eventoDeEtapa(input: {
  organizationId: string;
  leadId: string;
  contactId: string;
  de: Etapa | null;
  a: Etapa;
  cuando: Date;
  lossReason?: typeof schema.leadStageEvent.$inferInsert.lossReason;
}): typeof schema.leadStageEvent.$inferInsert {
  return {
    id: newId("leadStageEvent"),
    organizationId: input.organizationId,
    leadId: input.leadId,
    contactId: input.contactId,
    fromStageId: input.de?.id ?? null,
    fromStageName: input.de?.name ?? null,
    toStageId: input.a.id,
    toStageName: input.a.name,
    toStageKind: input.a.kind,
    occurredAt: input.cuando,
    actorUserId: null,
    source: "sistema",
    approximate: false,
    lossReason: input.lossReason ?? null,
    lossNote: null,
  };
}

/** true si la organización aún no tiene datos de dominio (para el botón). */
export async function isDomainEmpty(
  db: Db,
  organizationId: string
): Promise<boolean> {
  const rows = await db
    .select({ id: schema.contact.id })
    .from(schema.contact)
    .where(scoped(schema.contact.organizationId, organizationId))
    .limit(1);
  return rows.length === 0;
}
