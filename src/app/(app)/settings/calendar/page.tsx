import { notFound } from "next/navigation";
import { AgendaClient } from "@/components/settings/agenda-client";
import { RecordatoriosCard } from "@/components/settings/recordatorios-card";
import { agendaEnabled } from "@/server/agenda/flag";

export const dynamic = "force-dynamic";

export default function AgendaSettingsPage() {
  // Sin la bandera esta pantalla no existe en esta instancia.
  if (!agendaEnabled()) notFound();
  return (
    <div className="space-y-4">
      <AgendaClient />
      {/* Fork 900 — recordatorios de cita, con su propio guardado. */}
      <div className="max-w-2xl">
        <RecordatoriosCard />
      </div>
    </div>
  );
}
