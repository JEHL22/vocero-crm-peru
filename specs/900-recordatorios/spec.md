# 900 — Recordatorios de cita (fork Perú)

## Por qué

Para un consultorio, una clínica o un salón, la cita que no llega es dinero
perdido. Un recordatorio por WhatsApp antes de la cita es lo que más pesa en la
decisión de compra, y Vocero 1.5 no lo trae.

## Qué

- El dueño elige en **Ajustes → Agenda → Recordatorios** una plantilla aprobada
  (categoría Utilidad) y cuándo mandarla: 24 h y/o 2 h antes.
- Un barrido en el proceso (cada 5 min, `src/server/recordatorios/worker.ts`)
  manda la plantilla a cada cita `agendada` (no de prueba) que la necesite.
- Variables fijas: `{{1}}` nombre del cliente · `{{2}}` día y hora en la zona
  del negocio · `{{3}}` nombre del negocio (Ajustes → Marca).
- Si el cliente responde, entra a la Bandeja como cualquier mensaje; el agente
  tiene el recordatorio como contexto. Cancelar sigue siendo un handoff.

## Reglas (`src/server/recordatorios/reglas.ts`)

1. Un aviso de `h` horas solo si la cita ya existía cuando tocaba mandarlo.
2. Nada a menos de 30 min de la cita.
3. Si se juntan dos avisos, solo el más cercano; los demás quedan `skipped`.

## Datos

- `reminder_settings` (una fila por organización): `template_id` (null ⇒
  apagados), `hours_before integer[]`.
- `booking_reminder`: bitácora e idempotencia, UNIQUE `(booking_id,
  hours_before)`. La fila se reserva ANTES de llamar a Meta.
- Migración `0018_recordatorios_de_cita` (aditiva).

## Fuera de alcance (siguiente iteración)

- Botones de respuesta rápida (Confirmar / Reprogramar / Cancelar) en la
  plantilla: hoy el cliente responde con texto.
- Marcar la cita como «confirmada» automáticamente cuando responde «sí».
