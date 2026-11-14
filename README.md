# Vocero CRM — Fork Perú

CRM de WhatsApp con agente de IA para negocios de Lima: consultorios,
dentistas, fisioterapia, salones y veterinarias. La dueña o el dueño **ve y
controla** todo: bandeja en tiempo real, pipeline de ventas, agenda con citas,
recordatorios por WhatsApp y un Laboratorio donde clientes simulados evalúan al
agente antes de que hable con pacientes reales.

Una instancia = un negocio, en su propio servidor, con sus datos.

> Este proyecto es un fork de [Vocero CRM](https://github.com/kevinrivm/vocero-crm)
> (v1.5.0), creado por **Kevin Belier** y publicado con licencia MIT. Sin su
> trabajo esto no existiría. La guía completa del proyecto original está en
> [`README-original.md`](README-original.md).

## Qué cambia en este fork

Región Perú (soles, hora de Lima, trato de usted), configuración solo para el
dueño, firma del webhook obligatoria en producción, respaldo diario,
recordatorios de cita 24 h / 2 h y un negocio demo peruano. El detalle, con el
motivo de cada cambio y cómo traer actualizaciones del original, está en
[`FORK.md`](FORK.md).

## Probarlo en tu máquina

En corto:

Necesitas Node 20 o más, pnpm (`corepack enable`) y Docker.

```bash
pnpm install
pnpm init-env      # crea el .env con los secretos ya generados
docker compose -f docker-compose.dev.yml up -d   # Postgres local
pnpm db:migrate    # crea las tablas
pnpm doctor        # valida el .env y prueba la base de datos
pnpm dev           # http://localhost:3000
```

Entra, **regístrate** (el primer registro crea la organización) y, en la
Bandeja vacía, pulsa **«Cargar datos de demostración»**: carga *Fisioterapia
Equilibrio* con pacientes, citas, montos en soles y una corrida del
Laboratorio. Desde la terminal, `pnpm seed:demo --force`.

Para probar sin WhatsApp ni IA reales existe el modo de pruebas con mocks:
[`specs/001-vocero-core/quickstart.md`](specs/001-vocero-core/quickstart.md).
Los contactos del demo no tienen teléfono a propósito: **nunca reciben un
mensaje real**.

## Desplegar en un servidor

```bash
git clone https://github.com/JEHL22/vocero-crm-peru.git vocero && cd vocero
pnpm install && pnpm init-env --domain crm.tudominio.com
pnpm doctor
docker compose up -d --build
```

Paso a paso, como instalación real en el servidor de un cliente:
[`docs/instalar-en-cliente.md`](docs/instalar-en-cliente.md).

Usa **siempre `--build`**: la imagen del fork (`vocero-crm-peru`) no existe en
ningún registro y se construye desde este código. Caddy emite el HTTPS solo, y
el servicio `backup` deja un respaldo diario en `./backups` (cópialo fuera del
servidor). Verifica con `https://crm.tudominio.com/api/health`.

Las plataformas administradas (`render.yaml`, `fly.toml`, `railway.toml`) y
`INSTALL-IA.md` todavía instalan la imagen del original: no las uses para este
fork hasta que se adapten (pendiente en [`FORK.md`](FORK.md)).

## Antes de dar algo por hecho

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm test:e2e:demo && pnpm test:e2e:recordatorios   # con la app viva y los mocks encendidos
```

## Para quien modifique el código

[`AGENTS.md`](AGENTS.md) tiene el mapa del código y las reglas de modificación;
[`CLAUDE.md`](CLAUDE.md), lo específico de Claude Code; [`specs/`](specs/), el
porqué de cada función.

## Licencia

[MIT](LICENSE). El aviso de copyright de Kevin Belier se conserva: es lo único
que la licencia exige a cambio de poder usar, modificar y vender este software.
