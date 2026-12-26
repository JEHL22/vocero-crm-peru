/**
 * Fork Perú: textos del original que dan a México como ejemplo. La CLAVE es la
 * del original (así su código no cambia); aquí solo se cambia lo que se lee.
 * Va al final de la lista en `messages.ts`, por eso gana.
 */
export const es = {
  "52 555 000 1234": "51 987 654 321",
  "+52 462 123 4567": "+51 987 654 321",
  " (52 para México). Sin él, WhatsApp no lo reconoce como la misma persona que te escriba después.":
    " (51 para Perú). Sin él, WhatsApp no lo reconoce como la misma persona que te escriba después.",
  " en el primer renglón. El teléfono va con código de país (52 para México). A quien ya exista no se le duplica ni se le cambia el nombre.":
    " en el primer renglón. El teléfono va con código de país (51 para Perú). A quien ya exista no se le duplica ni se le cambia el nombre.",
} as const;
