# 902 — Traer el original 2.7.0 al fork Perú

Estado: hecho y verificado el 13-nov-2026, en la rama `peru/v2`.

## Por qué

El fork partía de la 1.5.0. El original iba por la 2.7.0, 173 commits después,
con tres cosas que un cliente real necesita:

- **Seguridad**: la 2.5.3 cierra una ejecución remota de código sin
  autenticación en el optimizador de imágenes de Next.js.
- **Meta**: desde 2026 Meta separa la cuenta de WhatsApp de la Cuenta de
  mensajes; sin la 2.6, crear la plantilla de recordatorio falla en cuentas
  nuevas.
- **Notas de voz**: era el primer pendiente del fork. Lo resuelve el agente
  Nea 2.0.2.

## Qué cambia para el fork

Desde la 2.0 el agente ya no vive en el CRM: es Nea, un servicio al lado. Todo
lo demás del fork (región, permisos, firma obligatoria, respaldo,
recordatorios, demo) se conserva. El detalle está en `FORK.md`.

## Decisiones

1. **Rama nueva** `peru/v2`; `peru/base` queda como estaba.
2. **Migraciones del fork aparte** (`drizzle-fork/`, registro propio). El
   migrador de Drizzle decide por fecha: mezcladas con las del original, una
   se podía saltar en una base ya instalada.
3. **Nea sin modificar**: se usa su imagen publicada. El español de Perú entra
   por el tono inicial del perfil y la zona horaria por `AGENT_TIMEZONE`.
4. **No se trae** nada que exija un servicio de terceros encendido por
   defecto: canales sociales, bucket y atribución siguen apagados.

## Criterios de aceptación y evidencia

| Criterio | Evidencia |
|---|---|
| Compuerta técnica | `typecheck`, `lint`, `build` limpios; 1517 pruebas unitarias en verde |
| Una base de la 1.5 del fork sube a la 2.7 | Copia de la base de desarrollo: 19 → 29 migraciones del original + 1 del fork, 38 tablas |
| Una base vacía se crea completa | 27 del original + 1 del fork, 38 tablas; el migrador del contenedor corre dos veces sin error |
| Comportamiento del CRM | `pnpm test:e2e`: 280 de 280 |
| Recordatorios del fork | `pnpm test:e2e:recordatorios`: 30 de 30 |
| Demo peruano | `pnpm test:e2e:demo`: 36 de 36 |
| El par real en producción | `pnpm test:e2e:par-real`: 23 de 23 (imagen del fork + Nea 2.0.2 en Docker) |
| Camino infeliz | Proveedor de IA caído: Nea reintenta 3 veces, no manda nada, traspaso con motivo `error` a los 10 s; `/api/health` sigue en `ok` |

Nota sobre los guiones: corren contra `pnpm dev`, que compila cada ruta la
primera vez. La primera corrida tras arrancar falla comprobaciones por tiempo
(los eventos se procesan, pero tarde); con la app caliente pasa completa.

## Fuera de alcance, pendiente

- Probar con una llave de IA real y un WhatsApp real (notas de voz, imágenes,
  agendar conversando). Se hace en la primera instalación, en modo prueba.
- Varias agendas en paralelo, botones en el recordatorio, páginas legales,
  pantalla de contraseña.
