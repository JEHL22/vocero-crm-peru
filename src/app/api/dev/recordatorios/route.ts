import { mockGuard } from "@/lib/dev-guard";
import { barrerRecordatorios } from "@/server/recordatorios/barrido";

export const dynamic = "force-dynamic";

/**
 * Fork 900 — Solo self-test: corre un barrido de recordatorios YA, sin esperar
 * al temporizador de 5 minutos. `{"ahora":"<ISO>"}` simula la hora para
 * probar cada aviso sin esperar un día. 404 incondicional en producción.
 */
export async function POST(req: Request) {
  const guard = mockGuard();
  if (guard) return guard;
  const body = (await req.json().catch(() => ({}))) as { ahora?: unknown };
  const ahora =
    typeof body.ahora === "string" && !Number.isNaN(Date.parse(body.ahora))
      ? new Date(body.ahora)
      : new Date();
  return Response.json(await barrerRecordatorios(ahora));
}
