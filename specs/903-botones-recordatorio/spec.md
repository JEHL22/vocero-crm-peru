# 903 — Botones en el recordatorio de cita (fork Perú)

Estado: hecho el 25-dic-2026. Continúa la spec 900.

## Por qué

Con texto libre, «sí», «ya» o «ahí estaré» los tenía que leer el agente o una
persona, y nadie veía en el calendario quién había confirmado. Además había un
fallo: el aviso era único por (cita, horas antes), así que una cita **movida**
después de su recordatorio no volvía a recibir ninguno.

## Qué

- Ajustes → Agenda → Recordatorios crea en Meta la plantilla
  `recordatorio_de_cita` (Utilidad, `es_PE`) con tres botones de respuesta
  rápida: **Confirmar**, **Reprogramar** y **Cancelar**.
- **Confirmar** y **Cancelar** se atienden con reglas fijas y un acuse de
  texto. No despiertan al agente.
- **Reprogramar** sigue el camino de cualquier mensaje: elegir hora es una
  conversación.
- La ficha de la cita dice «El cliente confirmó».
- Una cita que se mueve recibe el recordatorio de su fecha nueva.

## Decisiones

1. **La cita se identifica por el mensaje contestado** (`context.id`), no por
   el rótulo ni por «la próxima cita» del cliente. Funciona también con una
   plantilla hecha en Meta, y no hace falta guardar nada en el botón.
2. **El aviso tiene que ser de la misma conversación**: nadie cancela la cita
   de otro.
3. **El mensaje vive para siempre en el teléfono.** Si la cita ya se canceló,
   ya pasó o cambió de hora, se explica y no se cambia nada.
4. **Primero la decisión, después el acuse.** Si Meta no acepta el acuse, la
   confirmación o la cancelación ya quedó guardada.
5. **Si la regla falla, el mensaje pasa al agente o al equipo.** No se pierde.
6. **`updatedAt` en vez de `createdAt`** para saber desde cuándo la cita tiene
   esa hora: a quien le acaban de mover la cita a dentro de 5 h no se le manda
   el aviso de 24 h.

## Datos

Migración `drizzle-fork/0001_botones_del_recordatorio` (aditiva, idempotente):
`booking_reminder` gana `scheduled_for`, `response` y `responded_at`. La clave
única pasa a ser `(booking_id, hours_before, scheduled_for)`. A los avisos ya
enviados se les pone la hora actual de su cita.

## Pruebas

- `tests/unit/recordatorios-botones.test.ts` y `recordatorios-reglas.test.ts`.
- `pnpm test:e2e:recordatorios`: 46 de 46.

## Fuera de alcance

- Probar con un número de WhatsApp real.
- Avisar al equipo cuando alguien cancela (hoy se ve en la Bandeja y en Citas).
