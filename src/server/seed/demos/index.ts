import { REGION_DEMO } from "@/lib/region";
import { FERRETERIA } from "./ferreteria";
import { FISIOTERAPIA } from "./fisioterapia";
import type { NegocioDemo } from "./tipos";

/**
 * Catálogo de negocios demo. Un rubro nuevo = un archivo de datos en esta
 * carpeta + una línea aquí; el motor (`../demo.ts`) no cambia.
 */
export const NEGOCIOS_DEMO: Readonly<Record<string, NegocioDemo>> = {
  [FISIOTERAPIA.id]: FISIOTERAPIA,
  [FERRETERIA.id]: FERRETERIA,
};

/** El demo de la región (`REGION_DEMO`), o el pedido si existe. */
export function negocioDemo(id: string = REGION_DEMO): NegocioDemo | null {
  return Object.hasOwn(NEGOCIOS_DEMO, id) ? NEGOCIOS_DEMO[id]! : null;
}

export type { NegocioDemo } from "./tipos";
