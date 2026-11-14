/**
 * Región de la instancia (fork Perú). Un solo lugar para lo que el upstream
 * traía cableado a México: el idioma de formato, la zona horaria por defecto,
 * la moneda por defecto y el idioma de las plantillas.
 *
 * Vive en `lib/` porque lo usan los dos lados: los formatos de la UI (cliente)
 * y la agenda, Resultados y el prompt (servidor).
 *
 * El locale importa más de lo que parece: con "es-MX", `Intl` escribe los
 * soles como "PEN 1,234.50"; con "es-PE", como "S/ 1,234.50".
 */

/** Locale de `Intl` para fechas, horas, números y dinero. */
export const LOCALE = "es-PE";

/** Zona horaria cuando el negocio aún no eligió la suya en Ajustes → Agenda. */
export const REGION_TIMEZONE = "America/Lima";

/** Moneda con la que nace una organización (se cambia en Ajustes → Marca). */
export const REGION_CURRENCY = "PEN";

/** Código de idioma que Meta acepta para plantillas (`template-languages.ts`). */
export const REGION_TEMPLATE_LANGUAGE = "es_PE";

/** Negocio que carga «Cargar datos de demostración» (`server/seed/demos`). */
export const REGION_DEMO = "fisioterapia";

/** Para las ayudas de la UI: "incluye el código de país (51 para Perú)". */
export const REGION_COUNTRY = { name: "Perú", dialCode: "51" } as const;

/**
 * Tono con el que nace el agente de una organización nueva (se cambia en la
 * pantalla Agente). Desde la 2.0 quien conversa es el cerebro (Nea), que por
 * defecto habla un español neutro y obedece el tono del negocio: aquí es donde
 * el fork le pide escribir como se escribe en Perú.
 */
export const REGION_AGENT_TONE =
  "Español de Perú, claro y cordial, sin modismos de otros países.";
