# Plan de implementación en un cliente

Del «sí» del cliente al agente contestando solo, y lo que sigue después. Los
pasos técnicos de cada etapa están en
[`instalar-en-cliente.md`](instalar-en-cliente.md); aquí va el **calendario**,
quién hace qué y qué se le pide al cliente.

**Plazo que se promete: 2 a 3 semanas desde que arrancamos.** Nunca «esta
semana»: la verificación del negocio y la aprobación de la plantilla dependen
de Meta, no de nosotros.

## Resumen

| Etapa | Días | Qué queda listo | Quién |
|---|---|---|---|
| 0. Arranque | 1 | Acuerdo, primer pago, lista de datos entregada | Tú y el dueño |
| 1. Cuentas | 1 a 5 | Meta Business verificado, número, tarjeta, servidor y dominio | El dueño, contigo al lado |
| 2. Instalación | 1 | CRM y agente arriba, https, dueño registrado | Tú |
| 3. Contenido | 2 a 3 | Agente, conocimiento, horarios, marca, plantilla enviada a Meta | Tú, con los datos del dueño |
| 4. Pruebas | 2 a 3 | Laboratorio sin rojos, prueba real en modo prueba | Tú, y el dueño revisa |
| 5. Encendido | 1 | Agente contestando a todos, equipo capacitado, entrega firmada | Tú y el dueño |
| 6. Acompañamiento | 30 | Ajustes semanales con conversaciones reales | Tú |

Las etapas 1 y 3 se solapan: mientras Meta verifica, se carga el contenido.

## Etapa 0 — Arranque (el día del sí)

1. **Acuerdo por escrito** (un mensaje de WhatsApp basta): qué incluye, precio
   de instalación, mensualidad, que no hay permanencia y qué no hace el sistema
   ([`limites.md`](limites.md)).
2. **Primer pago:** la mitad de la instalación. La otra mitad, el día del
   encendido. La mensualidad empieza a correr desde el encendido.
3. **Decidir el número.** Hay dos caminos; el tercero todavía no existe:

   | Opción | Qué pasa | Cuándo conviene |
   |---|---|---|
   | **Número nuevo para el asistente** (recomendado) | Un chip nuevo. El WhatsApp de siempre del negocio no se toca | Casi siempre: es lo más rápido y no hay riesgo |
   | **Pasar el número actual al asistente** | Ese número deja de funcionar en la app del celular; se atiende desde el CRM (también desde el teléfono, con la app instalada) | Si el número ya está en volantes, letreros y Google Maps |
   | Mismo número en el celular y en el asistente a la vez | **No disponible** | — |

4. **Entregarle la lista de datos** (abajo) y poner fecha para recibirla.

### Lista de datos que entrega el cliente

- Nombre comercial, dirección, referencias para llegar, distritos que atiende.
- Servicios con precio, duración y qué incluye cada uno.
- Horario de atención por día, feriados y vacaciones.
- Formas de pago: efectivo, Yape, Plin, tarjeta, transferencia. Si pide
  adelanto para separar la cita, cuánto y cómo.
- Las 15 a 20 preguntas que más le hacen por WhatsApp, con su respuesta.
- Qué casos quiere atender él en persona (reclamos, casos médicos delicados,
  convenios, precios especiales).
- Cómo quiere que hable el asistente: de usted o de tú, nombre del asistente.
- Quiénes del equipo van a entrar al sistema: nombre y correo de cada uno.
- Logo y color del negocio.

## Etapa 1 — Cuentas (días 1 a 5)

Se hace **con el dueño al lado**, en su computadora o por videollamada, porque
las cuentas tienen que ser suyas.

| Paso | Detalle | Ojo |
|---|---|---|
| Cuenta de Meta Business | business.facebook.com, con el Facebook del dueño | Si ya tiene una, se usa esa |
| Verificación del negocio | Con RUC y un documento que muestre nombre y dirección | Es lo que más tarda: de 1 a 5 días hábiles. **Empezar el primer día** |
| App de Meta y cuenta de WhatsApp | developers.facebook.com → crear app → agregar WhatsApp | De aquí salen el WABA ID, el Phone Number ID, el token permanente y el App Secret |
| Registrar el número | Con el chip en la mano para recibir el código por SMS o llamada | El número no puede estar activo en la app de WhatsApp |
| Tarjeta y moneda | En la cuenta de WhatsApp, moneda **PEN** | La moneda no se cambia después. Sin tarjeta, los recordatorios no salen |
| Servidor y dominio | VPS de 4 GB y un subdominio apuntando a su IP | Lo contratas tú o el cliente; define quién paga |
| Llave de IA | OpenRouter, con saldo cargado | La llave es tuya si la mensualidad incluye la IA |

**Quién le paga a Meta** se decide aquí y casi no se puede cambiar después:
o tu tarjeta (todo incluido en la mensualidad, con un tope de mensajes) o la
del cliente (Meta le cobra directo).

## Etapa 2 — Instalación (1 día)

Pasos 1 a 4 de [`instalar-en-cliente.md`](instalar-en-cliente.md). Termina
cuando:

- [ ] `https://su-dominio/api/health` responde con `"ok":true`.
- [ ] `pnpm doctor` termina con `0 ✗`.
- [ ] El **dueño** se registró con su correo y su contraseña.
- [ ] Guardaste una copia del `.env` fuera del servidor.

## Etapa 3 — Contenido (2 a 3 días)

Paso 5 de la guía. Es la etapa que decide si el agente sirve o no.

1. Llave de IA y conexión de WhatsApp.
2. Marca: nombre, color, logo, moneda PEN.
3. Agente: nombre, tono, instrucciones y **reglas de escalamiento** (qué casos
   pasan a una persona).
4. Conocimiento: una entrada por tema, con los datos de la lista. Precios
   exactos; lo que el dueño no quiere que se diga por WhatsApp, se deja fuera y
   se escribe en las reglas de escalamiento.
5. Agenda: horarios, duración de la cita, zona `America/Lima`.
6. Plantilla de recordatorio, enviada a aprobación de Meta.
7. Cuentas del equipo y respuestas rápidas.

## Etapa 4 — Pruebas (2 a 3 días)

1. **Laboratorio:** correrlo, corregir el conocimiento donde marque rojo,
   repetir hasta que no queden rojos.
2. **Modo prueba** (`ALLOWED_WA_IDS` con tu número y el del dueño): el agente
   solo le contesta a esos números. Probar texto, nota de voz, pedir cita,
   reprogramar, pedir hablar con una persona, y una pregunta que no esté en el
   conocimiento (debe decir que lo confirma, no inventar).
3. **El dueño lee las conversaciones de prueba** y dice qué cambiaría. Lo que
   diga se pasa al conocimiento o a las instrucciones.
4. Probar el recordatorio con una cita de verdad a tu número.

Criterio para pasar al encendido: el dueño dice «así sí lo dejo hablar con mis
clientes».

## Etapa 5 — Encendido y entrega (1 día)

1. Quitar el modo prueba y encender.
2. **Capacitación de 45 minutos** al dueño y a quien atienda:
   - Leer la Bandeja y contestar desde ahí.
   - Pausar la IA en una conversación y volver a activarla.
   - Ver y mover Citas; qué hace el recordatorio.
   - Mover un cliente de etapa en el embudo.
   - Instalar la app en el celular.
   - A quién llamar si algo falla (tú).
3. **Lista de entrega** firmada por mensaje (paso 7 de la guía).
4. Segundo pago de la instalación. Empieza la mensualidad.

## Etapa 6 — Acompañamiento (30 días)

Lo que justifica la mensualidad desde el primer mes:

| Cuándo | Qué haces |
|---|---|
| Día 1 a 3 | Revisar **todas** las conversaciones del agente. Corregir en el momento |
| Cada semana | 20 minutos: leer las conversaciones que pasaron a una persona y las que quedaron sin cita. Agregar al conocimiento lo que faltó. Volver a correr el Laboratorio |
| Cada semana | Copiar los respaldos fuera del servidor |
| Fin de mes | Mandar al dueño un resumen con **Resultados**: conversaciones atendidas, citas agendadas, cuántas atendió el agente solo |

## Después: cada mes

- Resumen mensual con Resultados (es el recibo de que el sistema trabaja).
- Revisar el consumo de mensajes de Meta contra el tope del plan.
- Actualizar el sistema cuando haya una versión nueva, **probándola antes en
  tu PC**.
- Cambios de precios, horarios o servicios: los pide el dueño por WhatsApp y
  se cargan el mismo día.

## Riesgos y qué hacer

| Riesgo | Qué hacer |
|---|---|
| Meta tarda o rechaza la verificación | Empezar el día 0. Si rechaza, casi siempre es que el nombre del documento no coincide con el de la cuenta: corregir y reenviar |
| Meta rechaza la plantilla de recordatorio | Quitar todo lo que suene a promoción; debe ser un aviso. Reenviar |
| El cliente no entrega los datos | No instalar sin datos. Ofrecer una llamada de 30 minutos para sacarlos tú |
| El agente responde algo equivocado a un cliente real | Pausar la IA en esa conversación, contestar a mano, corregir el conocimiento y correr el Laboratorio. Avisar al dueño el mismo día |
| Se acaba el saldo de la IA | El agente se pausa solo y la app lo avisa; los mensajes siguen llegando a la Bandeja. Recargar y volver a encender |
| Se cae el servidor | Los mensajes de Meta se reintentan durante horas. Levantar el servidor; si se perdió, restaurar desde el último respaldo copiado fuera |
| El cliente se va | Entregarle una copia de su base de datos. Si la tarjeta de Meta es tuya, quitarla |
