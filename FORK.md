# Fork Perú de Vocero CRM

Base: [kevinrivm/vocero-crm](https://github.com/kevinrivm/vocero-crm) v1.5.0
(MIT, © 2026 Kevin Belier; el aviso de copyright de `LICENSE` se conserva).
Rama de trabajo: `peru/base`.

## Qué cambia respecto del original

| Cambio | Dónde | Por qué |
|---|---|---|
| Región Perú: locale `es-PE`, zona `America/Lima`, moneda `PEN`, plantillas `es_PE`, código 51 | `src/lib/region.ts` (un solo lugar) · migración `0017_zona_lima` | Con `es-MX` los soles salían «PEN 1,234.50»; la agenda y Resultados cortaban los días en hora de México |
| Prompt en español de Perú | `src/server/ai/prompts.ts` | Clientes peruanos |
| Configuración solo para el dueño (`withConfigAuth`) | `src/lib/api.ts` + rutas de `settings/*` y `calendar/*` | Un miembro del equipo podía cambiar o desconectar el número por la API |
| Firma del webhook obligatoria en producción | `src/server/inbox/webhook.ts` (`faltaFirmaObligatoria`) · `pnpm doctor` | Sin `META_APP_SECRET`, quien conozca la URL podía inyectar mensajes |
| Imagen propia `vocero-crm-peru` + respaldo diario | `docker-compose.yml` (servicio `backup` → `./backups`) | Que nunca corra la imagen oficial sin el fork; el original no respalda nada |
| Recordatorios de cita 24 h / 2 h | `src/server/recordatorios/` · migración `0018` · spec `specs/900-recordatorios` | Lo que más vende a consultorios: menos citas perdidas |
| README propio (el del original queda en `README-original.md`, con el crédito a Kevin) | `README.md` · `README-original.md` | Quien abre el repo ve el producto del fork; la guía de despliegue y de conexión del número de WhatsApp sigue disponible |
| Negocio demo peruano «Fisioterapia Equilibrio» (soles, Yape, citas) | `src/server/seed/demos/` (datos por rubro) · motor `src/server/seed/demo.ts` · `REGION_DEMO` · spec `specs/901-demo-peru` | La demo y el video de venta tienen que parecerse al cliente; los contactos demo no tienen teléfono, así que el demo nunca le escribe a nadie |

Guardarraíles del fork (si una actualización del upstream los rompe, fallan):
`tests/unit/region.test.ts`, `rutas-de-configuracion.test.ts`,
`firma-obligatoria.test.ts`, `recordatorios-reglas.test.ts`, `demos.test.ts`
y los E2E `pnpm test:e2e:recordatorios` y `pnpm test:e2e:demo`.

## Traer cambios del original

```bash
git fetch origin
git merge origin/main        # en la rama peru/base
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

Ojo con: la 2.0 planea retirar el agente incluido (issue #106 del upstream).
No actualizar a 2.x sin revisar qué rompe.

Al traer el upstream, su README llega como conflicto en `README.md`: quédate
con el tuyo y pasa lo nuevo de Kevin a `README-original.md`.

## Pendiente

- Notas de voz: hoy la IA ignora los audios (`src/server/ai/pipeline.ts` solo
  pasa `m.text`).
- Botones Confirmar / Cancelar en el recordatorio.
- `render.yaml`, `fly.toml`, `railway.toml` e `INSTALL-IA.md` siguen apuntando
  a la imagen oficial: para el fork, construir desde este repo.
