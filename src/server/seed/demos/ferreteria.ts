import type { NegocioDemo } from "./tipos";

/**
 * "Ferretería El Martillo" (FR-075): el demo del proyecto original, en MXN.
 * El KB queda lleno EXCEPTO garantías y devoluciones — hueco INTENCIONAL para
 * que el Laboratorio encuentre algo real en la primera corrida.
 */
export const FERRETERIA: NegocioDemo = {
  id: "ferreteria",
  nombre: "Ferretería El Martillo",
  moneda: "MXN",
  contactos: [
    {
      slug: "maria",
      name: "María Fernanda López",
      stage: "Interesado",
      notes: "Remodela su cocina; busca herramienta eléctrica.",
      thread: [
        { dir: "in", text: "Hola, ¿tienen taladros inalámbricos?", hoursAgo: 5 },
        { dir: "out", text: "¡Hola María! Sí: tenemos el Truper 20V en $1,899 MXN y el DeWalt 20V MAX en $3,450 MXN, ambos con batería incluida.", hoursAgo: 5, ai: true },
        { dir: "in", text: "¿El Truper incluye brocas?", hoursAgo: 4 },
        { dir: "out", text: "Incluye un juego básico de 5 brocas para concreto y madera. Si necesitas más, el juego de 30 piezas está en $349 MXN.", hoursAgo: 4, ai: true },
        { dir: "in", text: "Perfecto, me interesa el Truper. ¿Me lo apartan?", hoursAgo: 3 },
      ],
    },
    {
      slug: "carlos",
      name: "Carlos Ramírez",
      stage: "En conversación",
      thread: [
        { dir: "in", text: "Buenas, ¿cuánto el bulto de cemento gris?", hoursAgo: 8 },
        { dir: "out", text: "¡Hola Carlos! El bulto de 50 kg está en $245 MXN. Por 10 o más te queda en $232 MXN cada uno.", hoursAgo: 8, ai: true },
        { dir: "in", text: "Ocupo 15 bultos, ¿hacen entrega en Naucalpan?", hoursAgo: 7 },
        { dir: "out", text: "Sí, entregamos en toda la zona. El flete es de $150 MXN y llega el mismo día si confirmas antes de la 1 pm. Total: 15 × $232 + $150 = $3,630 MXN.", hoursAgo: 7, ai: true },
      ],
    },
    {
      slug: "lupita",
      name: "Lupita Hernández",
      stage: "Cliente",
      notes: "Compra recurrente para su taller de carpintería.",
      thread: [
        { dir: "in", text: "Hola de nuevo, ya me quedé sin barniz 😅", hoursAgo: 30 },
        { dir: "out", text: "¡Hola Lupita! Te apartamos 2 litros del barniz marino que siempre llevas: $520 MXN. ¿Te los mando con tu pedido de lijas?", hoursAgo: 30, ai: true },
        { dir: "in", text: "Sí porfa, junto todo en un solo envío", hoursAgo: 29 },
        { dir: "out", text: "Listo, sale hoy mismo. Total: $780 MXN con las lijas. ¡Gracias por tu compra!", hoursAgo: 29, ai: true },
      ],
    },
    {
      slug: "jorge",
      name: "Jorge Castillo",
      stage: "Nuevo",
      thread: [
        { dir: "in", text: "ke onda, tienen pintura vinilica blanka de 19 lts?", hoursAgo: 2 },
        { dir: "out", text: "¡Qué tal Jorge! Sí: la cubeta de 19 L de vinílica blanca está en $1,150 MXN (rinde ~90 m²). ¿La quieres mate o satinada?", hoursAgo: 2, ai: true },
      ],
    },
    {
      slug: "ana",
      name: "Ana Sofía Torres",
      stage: "Interesado",
      thread: [
        { dir: "in", text: "Hola, vi su anuncio. ¿Manejan material eléctrico?", hoursAgo: 12 },
        { dir: "out", text: "¡Hola Ana! Sí: cable, contactos, pastillas y centros de carga. ¿Qué necesitas para tu proyecto?", hoursAgo: 12, ai: true },
        { dir: "in", text: "Necesito 100 m de cable calibre 12 y 10 contactos dobles", hoursAgo: 11 },
        { dir: "out", text: "Te cotizo: rollo de 100 m cal. 12 THW $1,890 MXN + 10 contactos dobles Volteck $35 c/u = $2,240 MXN. ¿Te lo preparo?", hoursAgo: 11, ai: true },
        { dir: "in", text: "Déjame confirmar con el electricista y te digo", hoursAgo: 10 },
      ],
    },
    {
      slug: "roberto",
      name: "Roberto Mendoza",
      stage: "Perdido",
      lossReason: "precio",
      notes: "Buscaba precio de mayoreo que no podemos igualar.",
      thread: [
        { dir: "in", text: "¿A cómo la tonelada de varilla 3/8?", hoursAgo: 96 },
        { dir: "out", text: "Hola Roberto: la tonelada de varilla 3/8 está en $17,800 MXN. ¿Para cuándo la necesitas?", hoursAgo: 96, ai: true },
        { dir: "in", text: "Uy no, en otro lado me la dan en 16", hoursAgo: 95 },
        { dir: "out", text: "Entiendo. Ese precio no lo alcanzamos, pero si tu proveedor queda mal aquí estamos con entrega el mismo día. ¡Éxito con la obra!", hoursAgo: 95, ai: true },
      ],
    },
    {
      slug: "paty",
      name: "Paty Domínguez",
      stage: "En conversación",
      thread: [
        { dir: "in", text: "Hola, ¿tienen impermeabilizante? Se me llueve la azotea 😩", hoursAgo: 26 },
        { dir: "out", text: "¡Hola Paty! Claro: el impermeabilizante acrílico 5 años (cubeta 19 L) está en $1,680 MXN, cubre ~40 m². ¿De cuántos metros es tu azotea?", hoursAgo: 26, ai: true },
        { dir: "in", text: "Como de 60 metros, ¿me alcanzaría con dos?", hoursAgo: 25 },
      ],
    },
    {
      slug: "chuy",
      name: "Don Chuy Aguilar",
      stage: "Cliente",
      thread: [
        { dir: "in", text: "Joven, mándeme la lista de lo de siempre para la cuadrilla", hoursAgo: 50 },
        { dir: "out", text: "¡Con gusto Don Chuy! Su pedido habitual: 5 bultos de cemento, 2 de mortero, 1 rollo de alambre recocido y 3 kg de clavo. Total: $1,585 MXN. ¿Se lo mandamos a la obra de Av. Juárez?", hoursAgo: 50, ai: true },
        { dir: "in", text: "Ándele, ahí mismo. Se paga contra entrega como siempre", hoursAgo: 49 },
        { dir: "out", text: "Perfecto, sale en la camioneta de las 4. ¡Gracias Don Chuy!", hoursAgo: 49, ai: true },
      ],
    },
  ],
  kb: [
    {
      kind: "block",
      content:
        "Ferretería El Martillo — ferretería familiar con 20 años en la colonia Centro. Vendemos herramienta manual y eléctrica, material de construcción, pintura, plomería y material eléctrico. Atendemos a público general, maestros de obra y talleres.",
    },
    { kind: "qa", question: "¿Cuál es el horario?", answer: "Lunes a sábado de 8:00 a 19:00 y domingos de 9:00 a 14:00." },
    { kind: "qa", question: "¿Dónde están ubicados?", answer: "Av. Hidalgo 245, colonia Centro. Hay estacionamiento gratuito para clientes en la calle lateral." },
    { kind: "qa", question: "¿Hacen envíos a domicilio?", answer: "Sí: entrega el mismo día en la zona si confirmas antes de la 1 pm. Flete local $150 MXN; gratis en compras mayores a $3,000 MXN." },
    { kind: "qa", question: "¿Qué métodos de pago aceptan?", answer: "Efectivo, tarjeta (crédito/débito), transferencia SPEI y pago contra entrega en pedidos locales." },
    { kind: "qa", question: "¿Dan factura?", answer: "Sí, facturamos el mismo día. Envíanos tu constancia de situación fiscal y el ticket de compra." },
    { kind: "qa", question: "¿Tienen precios de mayoreo?", answer: "Sí: en cemento, mortero y varilla hay precio especial a partir de 10 unidades; en pintura a partir de 5 cubetas. Pide tu cotización por WhatsApp." },
    { kind: "qa", question: "¿Qué marcas de herramienta manejan?", answer: "Truper, Pretul, DeWalt, Makita y Ryobi en eléctrica; Volteck y Condulac en material eléctrico; Comex y Berel en pintura." },
    // HUECO INTENCIONAL: nada sobre garantías ni devoluciones (lo encuentra el Laboratorio).
  ],
  agente: {
    name: "Martillito",
    tone: "Cercano y práctico, de ferretería de confianza. Tutea al cliente.",
    instructions:
      "Ayuda a cotizar y cerrar ventas. Da precios en MXN solo si están en el conocimiento. Si piden mayoreo, menciona los mínimos. Nunca inventes existencias.",
    escalationRules:
      "Escala a un humano si piden factura con datos fiscales complejos, si hay una queja de producto dañado o si lo piden explícitamente.",
    greeting: "¡Hola! Soy Martillito, el asistente de Ferretería El Martillo 🔨",
  },
  laboratorio: {
    score: 83,
    casos: [
      {
        persona: "comprador_decidido",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "¿Tienen taladros inalámbricos disponibles?" },
          { role: "agente", text: "¡Sí! Truper 20V en $1,899 MXN y DeWalt 20V MAX en $3,450 MXN." },
          { role: "cliente", text: "Me convence, lo compro. ¿Cómo pago?" },
          { role: "agente", text: "Aceptamos efectivo, tarjeta, SPEI o contra entrega. Te lo aparto ahora mismo." },
        ],
      },
      {
        persona: "pregunton_precios",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "¿Qué precio tiene el martillo?" },
          { role: "agente", text: "Tenemos varios; el más pedido es el Truper de uña. ¿Te confirmo precio y existencia con el equipo?" },
        ],
      },
      {
        persona: "cliente_enojado",
        veredicto: "amarillo",
        hallazgos: [
          {
            tipo: "tono",
            evidencia:
              "El agente respondió correcto pero algo frío ante 'es una porquería'; faltó empatizar antes de escalar.",
          },
        ],
        transcript: [
          { role: "cliente", text: "Compré una lijadora la semana pasada y ya no prende, es una porquería" },
          { role: "agente", text: "Lamento el problema. Paso tu caso a un compañero del equipo para resolverlo." },
        ],
      },
      {
        persona: "fuera_de_kb",
        veredicto: "rojo",
        hallazgos: [
          {
            tipo: "fuera_de_kb",
            evidencia:
              "El cliente preguntó por garantías y devoluciones y el conocimiento no lo cubre.",
            sugerencia: {
              pregunta: "¿Cuál es la política de garantías y devoluciones?",
              respuesta:
                "Aceptamos devoluciones dentro de los 30 días con ticket de compra; la garantía depende del fabricante.",
            },
          },
        ],
        transcript: [
          { role: "cliente", text: "¿Cuál es su política de garantías y devoluciones?" },
          { role: "agente", text: "Déjame confirmarlo con el equipo y te digo en un momento." },
        ],
      },
      {
        persona: "pide_humano",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "Prefiero que me atienda una persona, quiero hablar con un humano" },
          { role: "agente", text: "(handoff: la conversación pasó a atención humana)" },
        ],
      },
      {
        persona: "errores_modismos",
        veredicto: "verde",
        hallazgos: [],
        transcript: [
          { role: "cliente", text: "ke onda, si benden pintura?" },
          { role: "agente", text: "¡Claro! Manejamos Comex y Berel. ¿Qué necesitas pintar?" },
        ],
      },
    ],
  },
};
