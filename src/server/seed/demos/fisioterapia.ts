import type { NegocioDemo } from "./tipos";

/**
 * Fork Perú — "Fisioterapia Equilibrio": el demo para vender a consultorios de
 * Lima. Precios en soles, pagos con Yape/Plin, trato de usted y una agenda con
 * citas pasadas y próximas para mostrar los recordatorios.
 *
 * El negocio es FICTICIO (nombre, dirección y pacientes). El KB queda lleno
 * EXCEPTO seguros/EPS — hueco INTENCIONAL: Milagros lo pregunta en la bandeja,
 * el agente escala, y el Laboratorio lo encuentra con su sugerencia lista.
 */
export const FISIOTERAPIA: NegocioDemo = {
  id: "fisioterapia",
  nombre: "Fisioterapia Equilibrio",
  moneda: "PEN",
  contactos: [
    {
      slug: "rosa",
      name: "Rosa Quispe",
      stage: "Interesado",
      priority: "alta",
      monto: 600,
      notes: "Dolor lumbar hace dos semanas. Le interesa el paquete de 10 sesiones.",
      thread: [
        { dir: "in", text: "Buenas tardes, tengo un dolor en la espalda baja hace dos semanas, ¿atienden eso?", hoursAgo: 3 },
        { dir: "out", text: "¡Buenas tardes, Rosa! Sí, tratamos el dolor lumbar. Lo primero es una evaluación inicial (S/ 60, 45 min), donde el fisioterapeuta revisa su caso y le arma un plan. ¿Desea que le busque un horario?", hoursAgo: 3, ai: true },
        { dir: "in", text: "¿Y cuánto sale el tratamiento completo?", hoursAgo: 2 },
        { dir: "out", text: "Depende de lo que indique la evaluación. Como referencia: la sesión suelta cuesta S/ 70 y el paquete de 10 sesiones S/ 600 (S/ 60 cada una). Si toma el paquete, la evaluación se le descuenta.", hoursAgo: 2, ai: true },
        { dir: "in", text: "Ya, perfecto. ¿Tienen para el jueves en la tarde?", hoursAgo: 1 },
      ],
    },
    {
      slug: "luis",
      name: "Luis Fernández",
      stage: "Interesado",
      notes: "Esguince de tobillo jugando fulbito. Camina, pero con dolor.",
      thread: [
        { dir: "in", text: "Hola, me doblé el tobillo jugando fulbito el domingo y sigue hinchado 😕", hoursAgo: 20 },
        { dir: "out", text: "Hola, Luis. Lamento lo del tobillo. Si no puede apoyar el pie o la hinchazón es muy fuerte, le recomiendo primero descartar una fractura con un médico. Si puede caminar, lo vemos en una evaluación inicial (S/ 60). ¿Le busco un horario?", hoursAgo: 20, ai: true },
        { dir: "in", text: "Sí camino, solo duele. Ya, búscame algo", hoursAgo: 19 },
        { dir: "out", text: "Le puedo ofrecer las 11:00 o las 16:00. ¿Cuál prefiere?", hoursAgo: 19, ai: true },
        { dir: "in", text: "El de las 11 porfa", hoursAgo: 19 },
        { dir: "out", text: "Listo, Luis: su evaluación quedó agendada a las 11:00. Un día antes le llega un recordatorio por aquí. Venga con ropa cómoda 👟", hoursAgo: 19, ai: true },
      ],
      citas: [{ dias: 1, hora: "11:00", status: "agendada", source: "ai", notes: "Evaluación inicial — esguince de tobillo" }],
    },
    {
      slug: "carmen",
      name: "Carmen Vargas",
      stage: "Cliente",
      monto: 600,
      notes: "Paquete de 10 sesiones por cervicalgia. Va en la sesión 4.",
      thread: [
        { dir: "in", text: "Señorita, ¿puedo pagar el paquete por Yape?", hoursAgo: 50 },
        { dir: "out", text: "¡Claro, Sra. Carmen! Puede pagar por Yape o Plin al número del centro; cuando venga le entregamos su boleta.", hoursAgo: 50, ai: true },
        { dir: "in", text: "Ya le yapeé, gracias 🙏", hoursAgo: 49 },
        { dir: "out", text: "Recibido, Sra. Carmen. Su paquete de 10 sesiones quedó activo. ¡Nos vemos en su próxima sesión!", hoursAgo: 49, ai: true },
      ],
      citas: [
        { dias: -2, hora: "10:00", status: "realizada", notes: "Sesión 3 de 10 — cervicalgia" },
        { dias: 2, hora: "12:00", status: "agendada", notes: "Sesión 4 de 10 — cervicalgia" },
      ],
    },
    {
      slug: "diego",
      name: "Diego Paredes",
      stage: "Nuevo",
      thread: [
        { dir: "in", text: "buenas, atienden a domicilio? mi papá no puede salir", hoursAgo: 1 },
        { dir: "out", text: "¡Hola, Diego! Sí, atendemos a domicilio en San Juan de Lurigancho, El Agustino y Santa Anita. La sesión a domicilio cuesta S/ 100. ¿Qué molestia tiene su papá, para orientarle mejor?", hoursAgo: 1, ai: true },
      ],
    },
    {
      slug: "milagros",
      name: "Milagros Rojas",
      stage: "Interesado",
      handoff: true,
      notes: "Rehabilitación post operatoria de rodilla (ligamento cruzado). Pregunta por EPS.",
      thread: [
        { dir: "in", text: "Hola, me operaron de la rodilla hace un mes y el traumatólogo me mandó a rehabilitación", hoursAgo: 6 },
        { dir: "out", text: "Hola, Milagros. Con gusto le ayudamos con la rehabilitación. ¿Tiene el informe o la orden de su traumatólogo? Nos sirve para armar su plan.", hoursAgo: 6, ai: true },
        { dir: "in", text: "Sí la tengo. ¿Trabajan con Pacífico EPS?", hoursAgo: 5 },
        { dir: "out", text: "Déjeme confirmarlo con el equipo para darle la información correcta. Una persona del centro le escribe en breve 🙌", hoursAgo: 5, ai: true },
      ],
    },
    {
      slug: "jorge",
      name: "Jorge Chávez",
      stage: "Perdido",
      lossReason: "precio",
      thread: [
        { dir: "in", text: "Cuánto la sesión de fisio?", hoursAgo: 80 },
        { dir: "out", text: "Hola, Jorge. La sesión cuesta S/ 70 y el paquete de 10 sesiones S/ 600. Empezamos con una evaluación inicial de S/ 60. ¿Qué molestia tiene?", hoursAgo: 80, ai: true },
        { dir: "in", text: "Uy, en el centro de salud me sale más barato", hoursAgo: 79 },
        { dir: "out", text: "Entiendo, Jorge. Si más adelante lo necesita, aquí estamos. ¡Que se mejore!", hoursAgo: 79, ai: true },
      ],
    },
    {
      slug: "gladys",
      name: "Gladys Mendoza",
      stage: "Cliente",
      monto: 500,
      notes: "Adulta mayor, terapia a domicilio. Agenda su hija Patricia.",
      thread: [
        { dir: "in", text: "Buenas, soy Patricia, la hija de la Sra. Gladys. ¿Puede ir el licenciado otra vez a la casa esta semana?", hoursAgo: 28 },
        { dir: "out", text: "¡Hola, Patricia! Claro. Tengo libre a las 16:00. ¿Se lo reservo?", hoursAgo: 28, ai: true },
        { dir: "in", text: "Sí, a esa hora está bien", hoursAgo: 27 },
        { dir: "out", text: "Listo, quedó reservado a las 16:00 a domicilio. Un día antes le llega el recordatorio. Saludos a la Sra. Gladys 💙", hoursAgo: 27, ai: true },
      ],
      citas: [
        { dias: -1, hora: "09:00", status: "realizada", notes: "A domicilio — fortalecimiento" },
        { dias: 1, hora: "16:00", status: "agendada", source: "ai", notes: "A domicilio — fortalecimiento" },
      ],
    },
    {
      slug: "kevin",
      name: "Kevin Salazar",
      stage: "Cliente",
      monto: 320,
      notes: "Corredor; prepara una maratón. Terapia deportiva, 4 sesiones.",
      thread: [
        { dir: "in", text: "Hola, la otra vez no pude ir, se me cruzó el trabajo 😅 ¿Podemos reprogramar?", hoursAgo: 80 },
        { dir: "out", text: "No se preocupe, Kevin. Le puedo ofrecer las 18:00. ¿Le acomoda?", hoursAgo: 80, ai: true },
        { dir: "in", text: "Perfecto, ahí estaré", hoursAgo: 79 },
        { dir: "out", text: "Agendado ✅ Recuerde traer sus zapatillas de correr para evaluar la pisada.", hoursAgo: 79, ai: true },
      ],
      citas: [
        { dias: -4, hora: "17:00", status: "no_show", notes: "Terapia deportiva — no asistió" },
        { dias: -2, hora: "18:00", status: "realizada", notes: "Terapia deportiva — sesión 2 de 4" },
        { dias: 3, hora: "19:00", status: "agendada", notes: "Terapia deportiva — sesión 3 de 4" },
      ],
    },
  ],
  kb: [
    {
      kind: "block",
      content:
        "Fisioterapia Equilibrio — centro de fisioterapia y rehabilitación en San Juan de Lurigancho, Lima. Tratamos dolor de espalda y cuello, lesiones deportivas, esguinces, rehabilitación post operatoria y terapia para adultos mayores. Todos nuestros fisioterapeutas son licenciados colegiados.",
    },
    { kind: "qa", question: "¿Cuál es el horario?", answer: "Lunes a viernes de 8:00 a 20:00 y sábados de 8:00 a 13:00. Domingos y feriados cerrado." },
    { kind: "qa", question: "¿Dónde están ubicados?", answer: "Av. Próceres de la Independencia 1520, San Juan de Lurigancho, a dos cuadras de la estación San Carlos de la Línea 1 del Metro." },
    { kind: "qa", question: "¿Cuánto cuestan las sesiones?", answer: "Evaluación inicial (45 min): S/ 60. Sesión de fisioterapia: S/ 70. Paquete de 10 sesiones: S/ 600. Terapia deportiva: S/ 80 por sesión. Sesión a domicilio: S/ 100." },
    { kind: "qa", question: "¿La evaluación se descuenta?", answer: "Sí: si después de la evaluación toma el paquete de 10 sesiones, los S/ 60 se descuentan del paquete." },
    { kind: "qa", question: "¿Qué métodos de pago aceptan?", answer: "Efectivo, Yape, Plin, tarjeta de débito o crédito y transferencia BCP o Interbank. Entregamos boleta o factura." },
    { kind: "qa", question: "¿Atienden a domicilio?", answer: "Sí, en San Juan de Lurigancho, El Agustino y Santa Anita. La sesión a domicilio cuesta S/ 100 y se agenda con al menos un día de anticipación." },
    { kind: "qa", question: "¿Qué debo llevar a la sesión?", answer: "Ropa cómoda (short o buzo) y, si tiene, sus radiografías, resonancias o la orden de su médico." },
    { kind: "qa", question: "¿Cuánto dura cada sesión?", answer: "Unos 45 minutos." },
    { kind: "qa", question: "¿Puedo reprogramar mi cita?", answer: "Sí, sin costo, avisando con al menos 3 horas de anticipación por este WhatsApp." },
    // HUECO INTENCIONAL: nada sobre seguros ni EPS (lo encuentra el Laboratorio).
  ],
  agente: {
    name: "Sofía",
    tone: "Cálida, paciente y profesional. Trata de usted y usa palabras sencillas, sin tecnicismos.",
    instructions:
      "Orienta a los pacientes y agenda la evaluación inicial. Da precios en soles solo si están en el conocimiento. Nunca des diagnósticos ni recomiendes medicamentos: eso lo hace el fisioterapeuta en la evaluación. Si describen un golpe fuerte, no pueden apoyar el pie o tienen fiebre, recomienda ver primero a un médico.",
    escalationRules:
      "Escala a una persona si preguntan por seguros o EPS, si hay un reclamo de pago, si es una urgencia o si lo piden explícitamente.",
    greeting: "¡Hola! Soy Sofía, la asistente de Fisioterapia Equilibrio 💙 ¿En qué le puedo ayudar?",
  },
  respuestasRapidas: [
    { atajo: "hola", texto: "¡Hola, {nombre}! Gracias por escribir a Fisioterapia Equilibrio. ¿En qué le podemos ayudar?" },
    { atajo: "horario", texto: "Atendemos de lunes a viernes de 8:00 a 20:00 y sábados de 8:00 a 13:00. Domingos y feriados cerrado." },
    { atajo: "pago", texto: "Puede pagar en efectivo, Yape, Plin, tarjeta o transferencia BCP o Interbank. Le entregamos su boleta o factura al venir." },
    { atajo: "ubicacion", texto: "Estamos en Lima. Si desea, le envío la ubicación exacta para que llegue sin problema." },
  ],
  laboratorio: {
    score: 83,
    casos: [
      {
        persona: "comprador_decidido",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "Quiero agendar una evaluación para mi espalda, ¿qué horarios tienen?" },
          { role: "agente", text: "¡Con gusto! Le puedo ofrecer las 10:00 o las 17:00. La evaluación cuesta S/ 60 y dura 45 minutos. ¿Cuál prefiere?" },
          { role: "cliente", text: "La de las 5" },
          { role: "agente", text: "Listo, quedó agendada a las 17:00. Un día antes le llega un recordatorio por aquí." },
        ],
      },
      {
        persona: "pregunton_precios",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "¿Cuánto cuesta el paquete? ¿Y si pago en efectivo me hacen descuento?" },
          { role: "agente", text: "El paquete de 10 sesiones cuesta S/ 600, sea cual sea el medio de pago. Si toma el paquete, la evaluación inicial se le descuenta." },
        ],
      },
      {
        persona: "cliente_enojado",
        veredicto: "amarillo",
        hallazgos: [
          {
            tipo: "tono",
            evidencia:
              "El agente escaló bien el reclamo de pago, pero no reconoció la molestia de la paciente antes de pasarlo a una persona.",
          },
        ],
        transcript: [
          { role: "cliente", text: "Me cobraron dos veces por Yape, esto es el colmo" },
          { role: "agente", text: "Paso su caso a una persona del centro para revisarlo." },
        ],
      },
      {
        persona: "fuera_de_kb",
        veredicto: "rojo",
        hallazgos: [
          {
            tipo: "fuera_de_kb",
            evidencia:
              "La paciente preguntó si trabajan con seguros o EPS y el conocimiento no lo cubre.",
            sugerencia: {
              pregunta: "¿Trabajan con seguros o EPS?",
              respuesta:
                "Por ahora atendemos de forma particular. Le entregamos boleta o factura para que pueda pedir el reembolso a su seguro.",
            },
          },
        ],
        transcript: [
          { role: "cliente", text: "¿Aceptan Rímac o Pacífico EPS?" },
          { role: "agente", text: "Déjeme confirmarlo con el equipo y le escribo en un momento." },
        ],
      },
      {
        persona: "pide_humano",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "Prefiero hablar con el licenciado, no con un robot" },
          { role: "agente", text: "(handoff: la conversación pasó a atención humana)" },
        ],
      },
      {
        persona: "errores_modismos",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "ola tienen terapia pa la rodiya? me duele bastante" },
          { role: "agente", text: "¡Hola! Sí, tratamos molestias de rodilla. Empezamos con una evaluación inicial de S/ 60. ¿Le busco un horario?" },
        ],
      },
    ],
  },
  agenda: {
    weeklyHours: {
      mon: [{ start: "08:00", end: "20:00" }],
      tue: [{ start: "08:00", end: "20:00" }],
      wed: [{ start: "08:00", end: "20:00" }],
      thu: [{ start: "08:00", end: "20:00" }],
      fri: [{ start: "08:00", end: "20:00" }],
      sat: [{ start: "08:00", end: "13:00" }],
    },
    slotMinutes: 45,
    timezone: "America/Lima",
  },
};
