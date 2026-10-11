# Guion E2E — Negocio demo peruano (fork 901)

Arnés: `pnpm test:e2e:demo` (`scripts/e2e-demo.mjs`) contra la app viva con
`WA_MOCK_ENABLED=true` y `AGENDA=on`. Recarga el demo en la organización de
pruebas con `seed:demo --force` (reemplaza su KB y sus corridas del Laboratorio).

## Criterios de aceptación

1. `seed:demo --negocio=xyz` sale distinto de cero, lista las opciones y no
   toca la base.
2. `seed:demo --force` carga «Fisioterapia Equilibrio»: 8 pacientes, 8 citas,
   10 entradas de KB. Ningún paciente tiene teléfono ni BSUID.
3. La bandeja muestra a los 8 pacientes; la agenda, sus 8 citas en
   `America/Lima`, las próximas en el futuro y ninguna en domingo.
4. El KB habla en soles y acepta Yape/Plin; no menciona EPS (hueco
   intencional). El agente se llama Sofía.
5. Tres clientes ganados suman S/ 1,420 en PEN; la bitácora de etapas existe y
   ningún perdido queda sin motivo.
6. Recargar no duplica nada.

## Camino infeliz (seguridad)

- Responder a un paciente demo con un número conectado ⇒ 422 `meta_error` y
  nada llega a la Graph API.
- Con recordatorios encendidos, el barrido no manda nada a una cita demo; el
  aviso queda `failed` con el motivo («sin teléfono…»).
