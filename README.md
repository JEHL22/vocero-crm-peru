# Vocero CRM — Fork Perú

CRM de WhatsApp con agente de IA para negocios que atienden con cita:
consultorios, dentistas, fisioterapia, salones y veterinarias. El negocio **ve
y controla** todo: bandeja en tiempo real, embudo de ventas, agenda,
recordatorios por WhatsApp y un Laboratorio donde clientes simulados evalúan al
agente antes de que hable con pacientes reales.

Next.js 16 · React 19 · TypeScript · PostgreSQL · Drizzle · Docker

> **Este proyecto es un fork de [Vocero CRM](https://github.com/kevinrivm/vocero-crm)
> (v2.18.0), creado por Kevin Belier** y publicado con licencia MIT. La base del
> CRM es suya, y también el agente, [Nea](https://github.com/kevinrivm/nea-agent).
> Aquí está lo que yo agregué y mantengo encima. La guía del proyecto original
> se conserva en [`README-original.md`](README-original.md).

![Agenda con las citas de la semana](docs/peru/agenda.png)

## Qué agregué yo

| Mejora | Qué resuelve | Dónde |
|---|---|---|
| **Recordatorios de cita** 24 h y 2 h antes, sin duplicar | Menos citas perdidas. La fila se reserva en la base **antes** de llamar a Meta: un reinicio o dos barridos cruzados no mandan el aviso dos veces | [`src/server/recordatorios`](src/server/recordatorios) |
| **Botones Confirmar / Reprogramar / Cancelar** | Confirmar y cancelar se deciden con reglas fijas, sin IA: responden al instante y no cuestan tokens. Un botón ajeno, o el de una cita que ya se movió, no cambia nada | [`botones.ts`](src/server/recordatorios/botones.ts) |
| **Firma del webhook obligatoria** en producción | Sin ella, quien conociera la URL podía inyectar mensajes falsos | [`webhook.ts`](src/server/inbox/webhook.ts) |
| **Configuración solo para quien administra** | Un miembro del equipo podía desconectar el número desde la API. El original lo cerró después, en su 2.15 | [prueba](tests/unit/rutas-de-configuracion.test.ts) |
| **Migraciones propias aparte** | Traer una versión nueva del original no choca ni salta migraciones en una base ya instalada | [`drizzle-fork`](drizzle-fork) |
| **Región Perú** en un solo archivo | Soles con `S/`, hora de Lima, plantillas `es_PE`, agente que escribe como en Perú | [`region.ts`](src/lib/region.ts) |
| **Respaldo diario** de la base y los adjuntos | El original no respalda nada | [`docker-compose.yml`](docker-compose.yml) |
| **Negocio demo peruano** | Un centro de fisioterapia inventado, con citas y montos en soles, que nunca le escribe a nadie | [`seed/demos`](src/server/seed/demos) |

El porqué de cada cambio y cómo traer versiones nuevas del original:
[`FORK.md`](FORK.md).

![Bandeja con el agente agendando una cita](docs/peru/bandeja.png)

## Cómo funciona un recordatorio

```mermaid
flowchart LR
  A[Barrido cada 5 min] --> B{¿Le toca aviso<br/>a esta cita?}
  B -- sí --> C[Reserva la fila<br/>en la base]
  C --> D[Plantilla de WhatsApp<br/>con 3 botones]
  D --> E{El cliente toca…}
  E -- Confirmar --> F[Queda confirmada<br/>en el calendario]
  E -- Cancelar --> G[Se libera la hora]
  E -- Reprogramar --> H[Agente de IA<br/>o una persona]
```

![Ajustes de los recordatorios](docs/peru/recordatorios.png)

## Probarlo en tu máquina

Necesitas Node 20.9 o más, pnpm (`corepack enable`) y Docker.

```bash
git clone https://github.com/JEHL22/vocero-crm-peru.git && cd vocero-crm-peru
pnpm install
pnpm init-env      # crea el .env con los secretos ya generados
docker compose -f docker-compose.dev.yml up -d   # Postgres local
pnpm db:migrate    # crea las tablas (las del original y las del fork)
pnpm doctor        # valida el .env y prueba la base de datos
pnpm dev           # http://localhost:3000
```

Entra, **regístrate** (el primer registro crea la organización) y, en la
Bandeja vacía, pulsa **«Cargar datos de demostración»**. Para ver la agenda,
agrega `AGENDA=on` al `.env`.

Así ves el CRM como bandeja manual. Para que conteste el agente hace falta Nea
al lado: lo más simple es el `docker compose` completo de la sección
siguiente. Para probar sin WhatsApp ni IA reales existe un modo con
simuladores: [`quickstart.md`](specs/001-vocero-core/quickstart.md).

## Desplegar en un servidor

```bash
git clone https://github.com/JEHL22/vocero-crm-peru.git vocero && cd vocero
pnpm install && pnpm init-env --domain crm.tudominio.com
pnpm doctor
docker compose up -d --build
```

Usa **siempre `--build`**: la imagen del fork no existe en ningún registro y se
construye desde este código. Caddy emite el HTTPS solo. Paso a paso:
[`docs/instalar-en-cliente.md`](docs/instalar-en-cliente.md).

`render.yaml`, `fly.toml`, `railway.toml`, `deploy/hostinger` e `INSTALL-IA.md`
todavía instalan la imagen del original: no las uses para este fork.

## Pruebas

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
pnpm test:e2e:recordatorios   # con la app viva y los simuladores encendidos
```

GitHub Actions corre la primera línea en cada cambio. **Aún no se ha probado con
un número de WhatsApp ni un modelo de IA reales**: las pruebas de punta a punta
usan simuladores. Qué hace y qué no, dicho sin adornos:
[`docs/limites.md`](docs/limites.md).

## Para quien modifique el código

[`AGENTS.md`](AGENTS.md) tiene el mapa del código; [`specs/`](specs/), el porqué
de cada función (las del fork empiezan en 900).

## Licencia

[MIT](LICENSE), © 2026 Kevin Belier. Los cambios del fork se publican con la
misma licencia.
