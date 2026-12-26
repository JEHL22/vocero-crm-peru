# Guion E2E — Recordatorios de cita (fork 900)

Arnés: `node --env-file=.env scripts/e2e-recordatorios.mjs` contra la app viva
con `WA_MOCK_ENABLED=true` y `AGENDA=on`. El barrido se dispara con
`POST /api/dev/recordatorios {"ahora":"<ISO>"}` (404 en producción).

## Criterios de aceptación

1. Ajustes → Agenda → Recordatorios lista SOLO plantillas aprobadas y dice
   cuántas variables usa cada una.
2. Guardar con una plantilla inexistente o no aprobada ⇒ 422 con el motivo.
   Las horas se guardan limpias (sin repetidos, de mayor a menor).
3. Una cita creada con días de anticipación:
   - a 30 h no sale nada;
   - a 23 h sale UNA plantilla con `{{1}}` nombre del cliente, `{{2}}` día y
     hora en la zona del negocio («mañana … a las 10:00») y `{{3}}` el negocio;
   - repetir el barrido no la duplica;
   - a 1.5 h sale la de 2 h;
   - a menos de 30 min no sale nada más.
4. Los avisos quedan como mensajes de plantilla en la conversación (la Bandeja
   los ve y el agente los tiene de contexto si el cliente responde).
5. Una cita agendada 3 h antes no recibe el de 24 h; sí el de 2 h.
6. Si se juntan los dos avisos (servidor caído), sale solo el más cercano y el
   otro queda `skipped` en la bitácora.
7. Un `member` del equipo recibe 403 en `/api/calendar/reminders` y al intentar
   desconectar WhatsApp; la Bandeja le sigue abierta.

8. (903) «Crear plantilla con botones» manda a Meta Confirmar, Reprogramar y
   Cancelar.
9. (903) Confirmar deja la cita agendada, la marca en el calendario y manda UN
   acuse. Cancelar la libera. Reprogramar no cambia nada.
10. (903) El botón tocado desde OTRO número no cancela la cita ajena; el de una
    cita que se movió tampoco cancela la hora nueva.
11. (903) Una cita que se mueve recibe el aviso de su fecha nueva, sin duplicar.

## Camino infeliz

- Cliente sin conversación de WhatsApp ⇒ `skipped` con el motivo, sin enviar.
- Meta rechaza el envío ⇒ `failed` con el mensaje de Meta; no se reintenta
  (un reintento automático podría duplicar un aviso que sí llegó).
- Citas del Laboratorio (`is_test`) jamás reciben recordatorios.
