# Fork Perú de Vocero CRM

Base: [kevinrivm/vocero-crm](https://github.com/kevinrivm/vocero-crm) **v2.18.0**
(MIT, © 2026 Kevin Belier; el aviso de copyright de `LICENSE` se conserva).
El agente es [Nea](https://github.com/kevinrivm/nea-agent) 2.1.0 (MIT), sin
modificar: se usa su imagen publicada.

Rama de trabajo: `peru/v2.18`. Quedan como historia `peru/v2` (sobre la 2.7.0) y
`peru/base` (sobre la 1.5.0).

## Qué cambia respecto del original

| Cambio | Dónde | Por qué |
|---|---|---|
| Región Perú: locale `es-PE`, zona `America/Lima`, moneda `PEN`, plantillas `es_PE`, código 51 | `src/lib/region.ts` (un solo lugar) · `intlLocale` en `src/lib/i18n/locale.ts` · textos en `src/lib/i18n/catalogs/peru.ts` | Con `es-MX` los soles salían «PEN 1,234.50»; la agenda y Resultados cortaban los días en hora de México |
| El agente habla como en Perú | `REGION_AGENT_TONE` en `src/lib/region.ts`, puesto como tono inicial en `src/server/auth/on-signup.ts` · `AGENT_TIMEZONE=America/Lima` para Nea en `docker-compose.yml` | Desde la 2.0 el prompt vive en Nea, que habla español neutro y obedece el tono del negocio. El dueño lo puede cambiar en la pantalla Agente |
| Firma del webhook obligatoria en producción | `src/server/inbox/webhook.ts` (`faltaFirmaObligatoria`) · `pnpm doctor` | Sin `META_APP_SECRET`, quien conozca la URL podía inyectar mensajes |
| Imagen propia `vocero-crm-peru` + respaldo diario | `docker-compose.yml` (servicio `backup` → `./backups`) | Que nunca corra la imagen oficial sin el fork; el original no respalda nada |
| Montos con el símbolo de su moneda en las automatizaciones | `monto()` en `src/server/automatizaciones/variables.ts` | El original escribía «$1,500 PEN»: un cliente lo lee como dólares |
| Botones Confirmar / Reprogramar / Cancelar en el recordatorio | `src/server/recordatorios/botones.ts` · un gancho (`esBoton`) en `src/server/inbox/ingest.ts` · `quickReplies` en `createTemplate` · spec `specs/903-botones-recordatorio` | Se sabe quién confirmó sin leer mensajes, y sin gastar en IA |
| Recordatorios de cita 24 h / 2 h | `src/server/recordatorios/` · tablas en `src/lib/db/schema-fork.ts` · spec `specs/900-recordatorios` | Lo que más vende a consultorios: menos citas perdidas |
| README propio (el del original queda en `README-original.md`, con el crédito a Kevin) | `README.md` · `README-original.md` | Quien abre el repo ve el producto del fork |
| Negocio demo peruano «Fisioterapia Equilibrio» (soles, Yape, citas, respuestas rápidas) | `src/server/seed/demos/` · motor `src/server/seed/demo.ts` · `REGION_DEMO` · spec `specs/901-demo-peru` | La demo y el video de venta tienen que parecerse al cliente; los contactos demo no tienen teléfono, así que el demo nunca le escribe a nadie |
| Guías para vender e instalar | `docs/plan-de-implementacion.md` · `docs/instalar-en-cliente.md` · `docs/limites.md` | El original explica el software; esto explica cómo llevarlo a un negocio de Lima |

Guardarraíles del fork (si una actualización del original los rompe, fallan):
`tests/unit/region.test.ts`, `rutas-de-configuracion.test.ts`,
`firma-obligatoria.test.ts`, `recordatorios-reglas.test.ts`,
`recordatorios-botones.test.ts`, `demos.test.ts`,
`licencia-credito.test.ts`, `migraciones-del-fork.test.ts` y los E2E
`pnpm test:e2e:recordatorios`, `pnpm test:e2e:demo` y
`pnpm test:e2e:par-real`.

## Las migraciones del fork van aparte

El migrador de Drizzle aplica solo las migraciones con **fecha posterior** a la
última que la base registró. Si las del fork van mezcladas con las del
original, una migración del original con fecha anterior se salta en silencio
en la base de un cliente ya instalado. Por eso:

| Qué | Dónde | Registro en la base |
|---|---|---|
| Tablas y migraciones del original | `src/lib/db/schema.ts` · `drizzle/` | `drizzle.__drizzle_migrations` |
| Tablas y migraciones del fork | `src/lib/db/schema-fork.ts` · `drizzle-fork/` | `drizzle.__drizzle_migrations_fork` |

- `drizzle/` y `schema.ts` son **idénticos a los del original**. No los edites.
- Una tabla nueva del fork: agrégala en `schema-fork.ts` y corre
  `pnpm db:generate:fork`. Después **vuelve idempotente el SQL generado**
  (`IF NOT EXISTS`; los `ADD CONSTRAINT`, dentro de un bloque `DO` que trague
  `duplicate_object`): la prueba `migraciones-del-fork.test.ts` lo exige.
- `pnpm db:migrate` y el arranque del contenedor aplican primero las del
  original y luego las del fork.
- Una base creada con la 1.5 del fork ya tenía las tablas de recordatorios:
  por eso la primera migración del fork es idempotente. Probado: esa base sube
  a la 2.7 sin perder nada.

## Traer cambios del original

```bash
git fetch upstream --tags
git checkout -b peru/vX.Y peru/v2.18      # nunca directo sobre la rama que usan los clientes
git merge upstream/main                # o el tag: git merge vX.Y.Z
```

Conflictos que van a volver a salir, y cómo se resuelven:

| Archivo | Qué hacer |
|---|---|
| `README.md` | Quédate con el tuyo. Copia el del original a `README-original.md` y vuelve a poner el encabezado «guía original» |
| `docker-compose.yml` | La imagen es `vocero-crm-peru`; conserva el servicio `backup`, `WEBHOOK_FIRMA` y `AGENT_TIMEZONE` |
| `drizzle/`, `src/lib/db/schema.ts` | Siempre los del original (`git checkout --theirs`) |
| `src/lib/db/index.ts`, `scripts/migrate.mjs`, `Dockerfile`, `package.json` | Conserva las líneas del fork (unión de esquemas, segunda pasada de migraciones, copia de `drizzle-fork`, scripts `db:*`) |
| Rutas de `settings/*` | Siempre las del original (`--theirs`): desde la 2.15 ya exigen poder configurar |
| Pantallas con fechas o montos | Las del original: el idioma de Perú entra solo por `intlLocale` |
| `src/server/inbox/ingest.ts`, `src/server/agenda/queries.ts` | Conserva las líneas marcadas «Fork 903» |

Después del merge:

```bash
pnpm install
grep -rn '"es-MX"\|Mexico_City' src --include=*.ts --include=*.tsx   # lo nuevo que asuma México → region.ts
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm test:e2e && pnpm test:e2e:demo && pnpm test:e2e:recordatorios
pnpm test:e2e:par-real      # antes de llevarlo a un cliente
```

Si el original sube la versión de Nea, cámbiala en `docker-compose.yml`
(`NEA_VERSION`) y vuelve a correr `pnpm test:e2e:par-real`.

## Cómo se trajo la 2.18 (25-dic-2026)

139 commits del original, de la 2.7.0 a la 2.18.0. Lo que cambió para el fork:

- **La seguridad de Ajustes ya es del original** (2.15 y 2.17, `api-config.ts`).
  El fork soltó su copia; queda la prueba que lo vigila. Diferencia: un miembro
  puede leer el estado de una conexión, nunca cambiarla ni ver el secreto.
- **El idioma de fechas y números ya pasa por un solo lugar** (`intlLocale`).
  Once pantallas volvieron a ser idénticas a las del original.
- **Next.js 16, React 19.3, Better Auth 1.7**: cierran una vulnerabilidad
  crítica y dos altas.
- Probado: una copia de la base de la 2.7 sube sin perder datos, y su esquema
  queda igual al de una base nueva.

Lo que trae de nuevo: seguimientos automáticos, reacciones, la IA que vuelve
sola, «Esperando a una persona», buscar dentro de los mensajes, reglas de
cuidado para salud y estética, administradores, y conectar un número que ya vive
en la app WhatsApp Business.

## Cómo se trajo la 2.7 (13-nov-2026)

173 commits del original, de la 1.5.0 a la 2.7.0. Lo que cambió para el fork:

- **El agente salió del CRM** (2.0). El prompt en español de Perú que tenía
  `src/server/ai/prompts.ts` ya no existe: ahora es el tono inicial del perfil.
- Las migraciones `0017_zona_lima` y `0018_recordatorios_de_cita` del fork
  chocaban en número con las del original. La de recordatorios pasó a
  `drizzle-fork/`. La de zona se quitó: el código ya escribe la zona de
  `region.ts` al crear la agenda, y el valor por defecto de la columna no se
  usa.
- Tres pantallas nuevas del original traían `es-MX`; ahora usan `LOCALE`.
- Los guiones E2E del fork esperaban la conversación en el instante: desde la
  2.2 el webhook se guarda y se procesa un momento después.

Lo que trae de nuevo para vender: notas de voz, app en el celular, respuestas
rápidas, notas internas, avisos, reintento de webhooks, plantillas compatibles
con el cambio de Meta de 2026, «Conectar con Meta» y parches de seguridad.

## Pendiente

- Probar con una llave real de IA: notas de voz, imágenes y una conversación
  completa de agendar con Nea.
- Varias agendas en paralelo (hoy es una por negocio).
- `render.yaml`, `fly.toml`, `railway.toml`, `deploy/hostinger` e `INSTALL-IA.md` siguen apuntando
  a la imagen oficial: para el fork, construir desde este repo.
- Páginas legales (privacidad, términos, eliminación de datos).
- Pantalla para cambiar la contraseña.
