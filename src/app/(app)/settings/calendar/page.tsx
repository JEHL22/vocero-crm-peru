import { notFound } from "next/navigation";
import { canConfigure } from "@/lib/auth/roles";
import { getSessionOrNull } from "@/lib/auth/session";
import { AgendaClient } from "@/components/settings/agenda-client";
import { RecordatoriosCard } from "@/components/settings/recordatorios-card";
import { agendaEnabled } from "@/server/agenda/flag";

export const dynamic = "force-dynamic";

export default async function AgendaSettingsPage() {
  // Sin la bandera esta pantalla no existe en esta instancia.
  if (!agendaEnabled()) notFound();
  const session = await getSessionOrNull();
  const puedeConfigurar = canConfigure(session?.role);
  return (
    <div className="space-y-4">
      <AgendaClient puedeConfigurar={puedeConfigurar} />
      {/* Fork 900 — recordatorios de cita, con su propio guardado. Su API es
          solo de quien configura: a un miembro no se le enseña. */}
      {puedeConfigurar && (
        <div className="max-w-2xl">
          <RecordatoriosCard />
        </div>
      )}
    </div>
  );
}
