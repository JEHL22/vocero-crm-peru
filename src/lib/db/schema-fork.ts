import {
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { booking, message, organization, template } from "./schema";

/**
 * Tablas propias del fork Perú.
 *
 * Viven APARTE de `schema.ts` a propósito: así `schema.ts` y la carpeta
 * `drizzle/` quedan idénticos a los del original y traer una versión nueva no
 * choca en las migraciones. Las de aquí se generan con
 * `pnpm db:generate:fork` hacia `drizzle-fork/` y se aplican DESPUÉS de las del
 * original, con su propio registro (`__drizzle_migrations_fork`). Ver FORK.md.
 *
 * `getDb()` las une con las del original: en el código se usan igual,
 * `schema.reminderSettings`.
 */

/**
 * Fork 900 — Recordatorios de cita: qué plantilla aprobada se manda y cuántas
 * horas antes. Una fila por organización. Sin plantilla elegida, apagados: así
 * una instancia con agenda no le escribe a nadie hasta que el dueño lo decide.
 */
export const reminderSettings = pgTable(
  "reminder_settings",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    /** Plantilla aprobada (utility). Borrarla apaga los recordatorios. */
    templateId: text("template_id").references(() => template.id, {
      onDelete: "set null",
    }),
    /** Horas antes de la cita; subconjunto de `REMINDER_OFFSETS`. */
    hoursBefore: integer("hours_before")
      .array()
      .notNull()
      .default(sql`'{24}'::integer[]`),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("reminder_settings_org_uq").on(t.organizationId)]
);

/**
 * Fork 900 — Bitácora e idempotencia de los recordatorios: uno por (cita,
 * horas antes, hora de la cita). La UNIQUE es la garantía: la fila se RESERVA antes de llamar a
 * Meta, así que dos barridos cruzados o un reinicio a mitad nunca mandan el
 * mismo aviso dos veces. Si el proceso muere entre reservar y enviar, el aviso
 * se pierde (queda `pending`): preferible a duplicarlo.
 */
export const bookingReminder = pgTable(
  "booking_reminder",
  {
    id: text("id").primaryKey(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    bookingId: text("booking_id")
      .notNull()
      .references(() => booking.id, { onDelete: "cascade" }),
    hoursBefore: integer("hours_before").notNull(),
    /**
     * 903 — La hora que tenía la cita cuando salió el aviso. En la clave única:
     * si la cita se mueve, la fecha nueva recibe su propio recordatorio.
     */
    scheduledFor: timestamp("scheduled_for").notNull(),
    status: text("status", {
      enum: ["pending", "sent", "failed", "skipped"],
    }).notNull(),
    messageId: text("message_id").references(() => message.id, {
      onDelete: "set null",
    }),
    /** Por qué falló o se saltó, en palabras para el dueño. */
    detail: text("detail"),
    /** 903 — Lo que el cliente contestó con el botón; null si no lo tocó. */
    response: text("response", { enum: ["confirmada", "cancelada"] }),
    respondedAt: timestamp("responded_at"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("booking_reminder_booking_hours_when_uq").on(
      t.bookingId,
      t.hoursBefore,
      t.scheduledFor
    ),
    index("booking_reminder_message_idx").on(t.messageId),
    index("booking_reminder_org_created_idx").on(t.organizationId, t.createdAt),
  ]
);
