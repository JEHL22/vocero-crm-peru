# 901 — Negocio demo peruano (fork Perú)

## Por qué

El demo del proyecto original es una ferretería mexicana en pesos. Para vender
a consultorios de Lima, la demo en vivo y el video tienen que verse como el
negocio del cliente: soles, Yape/Plin, trato de usted, citas y recordatorios.

## Qué

- «Cargar datos de demostración» (bandeja vacía) y `pnpm seed:demo` cargan
  **Fisioterapia Equilibrio** (ficticio, San Juan de Lurigancho): 8 pacientes en
  todas las etapas, montos en PEN, 8 citas pasadas y próximas en horario de
  Lima, KB de 10 entradas, agente «Sofía» y una corrida del Laboratorio.
- Hueco intencional del KB: **seguros / EPS**. Milagros lo pregunta en la
  bandeja (el agente escala) y el Laboratorio lo encuentra con su sugerencia.
- `pnpm seed:demo --negocio=ferreteria` sigue cargando el demo original.

## Diseño (mantenimiento)

- Datos y motor separados. Cada rubro es SOLO DATOS en
  `src/server/seed/demos/<rubro>.ts` (tipo `NegocioDemo` en `tipos.ts`) y una
  línea en el catálogo `demos/index.ts`. El motor `src/server/seed/demo.ts` no
  cambia al sumar un rubro.
- El demo por defecto lo fija la región: `REGION_DEMO` en `src/lib/region.ts`.
- Las citas se escriben relativas a hoy (`dias`, `hora`); el motor las corre
  al día hábil más cercano según el horario del demo.
- `tests/unit/demos.test.ts` valida cada rubro: etapas, perdidos con motivo,
  hilos en orden, personas del Laboratorio, citas en horario cualquier día.

## Seguridad

1. **Un demo jamás le escribe a una persona real.** Sus contactos no tienen
   teléfono ni BSUID: identidad `demo:<rubro>:<slug>`. Todo envío (respuesta,
   adjunto, plantilla, recordatorio) se corta en `destinatarioMeta` antes de
   llamar a Meta, con error claro. Importa porque el botón vive en producción.
2. La limpieza borra SOLO contactos `demo:%` de ESA organización (el original
   borraba por teléfono sin filtrar por organización).
3. Todo en una transacción: o se carga entero o no se toca nada.
4. `POST /api/seed/demo` pasa a `withConfigAuth`: reescribe el perfil del
   agente y el KB, así que solo el dueño (guardarraíl en
   `rutas-de-configuracion.test.ts`).
5. Una cita demo a la misma hora que una real no la pisa (`on conflict do
   nothing` contra el índice anti doble-booking).

## Fuera de alcance

- Rubros dental, veterinaria y salón: un archivo de datos cada uno.
- Que el demo se pueda borrar desde la UI.
