# Guion E2E — el par real en producción (fork Perú)

Automatizado en `scripts/e2e-par-real.mjs` (`pnpm test:e2e:par-real`).

**Historia.** Como instalador, antes de llevar una versión a un cliente quiero
ver la imagen de producción del fork y a Nea de verdad conversando, sin tocar
la API real de Meta ni gastar créditos de IA.

## Preparación

1. App de desarrollo con los simuladores en el puerto 3260
   (`WA_MOCK_ENABLED=true`): hace de Meta y de proveedor de IA.
2. `.env.par-real` con secretos de prueba (ver la cabecera del script).
3. `docker compose -p vocero-par --env-file .env.par-real -f docker-compose.yml
   -f tests/e2e/par-real.override.yml up -d --build postgres app nea`

## Qué se comprueba

| Paso | Resultado esperado |
|---|---|
| `/api/health` del CRM en Docker | `ok`, la versión de `package.json` |
| `/api/dev/*` en producción | 404 |
| La dueña se registra | El perfil del agente nace con el tono de Perú |
| Guardar la conexión de WhatsApp | 200 contra el Meta simulado |
| «Quién responde» | Nea 2.1.0 conectado y sano |
| Webhook sin firma, y con firma falsa | 401, y no se crea ninguna conversación |
| Webhook firmado con el agente apagado | La conversación aparece en la Bandeja y nadie contesta |
| Encender el agente y otro webhook firmado | Nea contesta por el CRM, marcado como IA, y sale hacia Meta |
| El mismo webhook otra vez | No se duplica el mensaje |

## Camino infeliz a mano: se cae el proveedor de IA

Con todo lo anterior en verde, detén la app de desarrollo (el proveedor de IA
deja de contestar) y manda otro webhook firmado. Esperado, en menos de un
minuto: Nea reintenta, **no le manda nada al cliente**, la conversación queda
con la IA pausada y motivo `error`, y `/api/health` sigue en `ok`.

Verificado el 13-nov-2026: 18 de 18, y el camino infeliz pasó a una persona a
los 10 segundos.
