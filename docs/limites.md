# Límites del producto: qué hace y qué no

Versión 2.18 del fork (rama `peru/v2.18`), revisado el 25 de diciembre de 2026.
Sirve para no prometer en la venta algo que el sistema no hace.

Cada punto dice de dónde sale: **probado** (pasó en las pruebas de punta a
punta de esta versión, con simuladores de WhatsApp y de IA), **código** (está
en el código de esta versión, pero aquí no se corrió una prueba de eso) o
**documentación del original** (lo dice el autor y aquí no se probó).

Las pruebas usan simuladores: ninguna pasó todavía por un WhatsApp real ni por
un modelo de IA real con esta versión. Eso se hace en la primera instalación,
en modo prueba, antes de encender.

## Lo que sí hace

| Qué | Cómo se sabe |
|---|---|
| Recibe WhatsApp, lo guarda y lo muestra en la Bandeja; el agente de IA (Nea) contesta a través del CRM | Probado, con la imagen de producción y Nea de verdad |
| Si el proveedor de IA se cae, el agente no manda nada roto: pasa la conversación a una persona | Probado (tardó 10 segundos) |
| Bandeja: responder a mano, enviar y recibir adjuntos | Probado (guion principal, 280 de 280) |
| Agenda: horarios libres, reservar y reprogramar sin dobles reservas | Probado por la API del agente. Falta una conversación de agendar con un modelo real |
| Recordatorios de cita 24 h y 2 h antes, sin duplicar; si la cita se mueve, avisa de la fecha nueva | Probado (46 de 46) |
| Botones Confirmar, Reprogramar y Cancelar en el recordatorio; el calendario muestra quién confirmó | Probado con el simulador. Falta un WhatsApp real |
| Pasa la conversación a una persona cuando el cliente lo pide, y la IA se calla ahí | Probado |
| Laboratorio: clientes simulados le escriben al agente antes de encenderlo, sin tocar WhatsApp | Probado contra Nea de verdad |
| Equipo con cuentas propias; solo el dueño cambia la configuración | Probado |
| Demo «Fisioterapia Equilibrio» con pacientes, citas y montos en soles, que nunca le escribe a nadie | Probado (36 de 36) |
| Embudo de ventas con montos en soles y bitácora de etapas | Código; los datos del demo sí se probaron |
| Resultados: ventas, citas, trabajo del agente, origen de cada conversación | Código; los datos del demo sí se probaron |
| Citar, reenviar, emojis y grabar notas de voz desde el chat | Código (versiones 2.1 a 2.3 del original) |
| Respuestas rápidas con `/`, notas internas que el cliente no ve, borrador por conversación, filtros | Código (versión 2.2 del original) |
| App en el celular: se instala desde el navegador y abre en la Bandeja | Código (versión 2.2). Necesita https |
| Avisos de mensaje nuevo con sonido y notificación | Código. **Solo con la app abierta**: cerrada no avisa |
| Si Meta entrega un mensaje y algo falla, se reintenta solo | Código (versión 2.2) |
| Importar contactos desde un CSV (hasta 2000 por archivo) y marcarlos «sin agente» | Código (versión 1.6) |
| Respaldo diario de la base y los adjuntos | Código del fork |
| El agente entiende **notas de voz** del cliente y contesta por escrito | Documentación del original (Nea 2.0.2). **Falta probarlo con una llave real** antes de prometerlo |
| El agente ve imágenes y lee documentos que manda el cliente | Documentación del original. Falta probarlo |

## Lo que NO hace

### Dinero y comprobantes

| No hace | Qué decirle al cliente | ¿Se puede agregar? |
|---|---|---|
| **No emite boletas ni facturas electrónicas.** No tiene ninguna conexión con SUNAT ni con un facturador | «La boleta la sigues emitiendo con tu sistema de siempre. El asistente puede avisar que se entrega boleta, pero no la genera» | Sí, como módulo opcional conectado a un proveedor autorizado de facturación electrónica. Es trabajo de semanas y tiene costo mensual del proveedor. Solo si un cliente lo paga |
| **No cobra.** No tiene pasarela, link de pago ni verificación de Yape o Plin | «El asistente le pasa tu Yape o tu cuenta, y tú confirmas el pago como siempre» | Sí, con un proveedor de pagos que dé link de pago. Solo si varios clientes lo piden |
| No verifica que un pago llegó | «Si el cliente manda la captura del Yape, la ves en la Bandeja y la confirmas tú» | Depende del proveedor de pagos |

### Ventas con productos

| No hace | Qué decir |
|---|---|
| No tiene catálogo, carrito, pedidos, stock ni delivery | «Es para negocios de citas y consultas. Para una tienda con pedidos haría falta un módulo a medida, que se cotiza aparte» |
| No se conecta con un sistema de ventas, inventario o contabilidad | Igual: a medida, por la API del agente, y se cotiza aparte |

### Agenda

| Límite | Detalle |
|---|---|
| **Una sola agenda por negocio.** No maneja varios profesionales, consultorios o salas en paralelo | En el código hay una regla que impide dos citas activas a la misma hora. Un centro con tres dentistas atendiendo a la vez **no cabe** tal como está |
| No lee Google Calendar ni otro calendario para saber si hay un hueco ocupado | Los compromisos de fuera se bloquean a mano en el CRM |
| El agente no cancela citas conversando: pasa el caso a una persona | Decisión del diseño. Reprogramar sí puede, y el botón Cancelar del recordatorio sí cancela |
| Todas las citas duran lo mismo | La duración se define una vez en Ajustes → Agenda |

### WhatsApp

| Límite | Detalle |
|---|---|
| **El número del asistente no puede usarse a la vez en la app de WhatsApp del celular** | Se usa un número nuevo, o se pasa el actual al asistente y se atiende desde el CRM |
| Un número de WhatsApp por instalación | Dos sedes con dos números son dos instalaciones |
| Fuera de las 24 horas desde el último mensaje del cliente, solo se le puede escribir con una plantilla aprobada por Meta | Regla de Meta, no del sistema |
| No manda mensajes masivos ni campañas | No tiene envío en lote. Además, en Perú la publicidad sin consentimiento previo está prohibida y Meta bloquea esos números |
| No atiende grupos ni llamadas | Solo chats uno a uno |
| El agente contesta con texto: no manda imágenes, audios ni archivos por su cuenta | Una persona sí puede mandarlos desde la Bandeja |
| Conectar el número exige cuenta de Meta Business verificada, y la conexión es manual | El botón «Conectar con Meta» existe, pero requiere una app de Meta propia con permisos avanzados aprobados |

### El agente de IA

| Límite | Detalle |
|---|---|
| Solo sabe lo que está cargado en el conocimiento | Lo que no está, lo confirma con el equipo o lo pasa a una persona. Por eso el conocimiento es el trabajo principal de la instalación |
| No da diagnósticos ni consejo médico, legal o financiero | Hay que escribirlo en las reglas de escalamiento de cada negocio |
| Puede equivocarse | Por eso existen el Laboratorio, el modo prueba y la revisión semanal |
| Depende de un proveedor de IA externo y de pago | Si se acaba el saldo o la llave falla, el agente se pausa solo y la app lo avisa; los mensajes siguen llegando a la Bandeja |
| Las notas de voz necesitan un proveedor de IA que tenga un modelo que oiga | Con OpenRouter funciona sin configurar nada, según el original |
| Habla español | No está probado en quechua ni en inglés |
| Manda un solo mensaje de seguimiento si el cliente se queda callado | No hace cadenas de seguimiento ni remarketing |

### Cuentas y seguridad

| Límite | Detalle |
|---|---|
| No hay «olvidé mi contraseña» ni pantalla para cambiarla | Se cambia desde el servidor; ver la guía de instalación |
| Tres roles: dueño, administrador y miembro del equipo | No hay permisos finos (por ejemplo, alguien que solo vea Resultados) |
| No hay verificación en dos pasos | — |
| Los respaldos quedan en el mismo servidor | Hay que copiarlos fuera cada semana |
| No tiene páginas de privacidad, términos ni eliminación de datos | Meta las pide para publicar una app propia |

### Otros canales

Instagram, Messenger y TikTok existen en el código, apagados por defecto.
**No se han probado en este fork y no se venden todavía.** TikTok, según el
propio original, solo se probó con un simulador.

## Capacidad

- Pensado para **un negocio por instalación**. No es una plataforma donde
  varios negocios comparten un mismo sistema.
- El original midió la Bandeja fluida con 40 000 mensajes y 300 conversaciones.
  Aquí no se hizo una prueba de carga.
- Un servidor de 4 GB para un cliente es una estimación, no una medida: hay que
  confirmarlo con el primero.

## Lo que cuesta además de la mensualidad

- **Meta** cobra por mensaje según su tabla para Perú; cada recordatorio se
  paga siempre. Los números están en `COSTOS-Y-PRECIOS.md` de la carpeta de
  ventas. No vender «ilimitado».
- **La IA** se paga por uso al proveedor.
- **Servidor y dominio.**

## Cómo responder «¿y eso lo puede hacer?»

1. Si está en «Lo que sí hace» y dice **probado**: sí.
2. Si dice **falta probarlo**: «sí, y te lo demuestro en la prueba antes de
   encenderlo». No prometerlo como hecho.
3. Si está en «Lo que NO hace» con «se puede agregar»: «hoy no; se puede hacer
   a medida y se cotiza aparte». Nunca incluirlo gratis en la instalación.
4. Si no está en ninguna lista: «lo reviso y te confirmo mañana».
