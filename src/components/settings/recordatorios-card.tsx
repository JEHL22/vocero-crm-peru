"use client";

import Link from "next/link";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useCargar } from "@/components/use-cargar";
import { LOCALE } from "@/lib/region";

/**
 * Fork 900 — Ajustes → Agenda → Recordatorios: qué plantilla aprobada se manda
 * y cuántas horas antes de cada cita. Se guarda por su cuenta (no con el botón
 * del horario): son decisiones distintas y validan cosas distintas.
 */

type Plantilla = {
  id: string;
  name: string;
  language: string;
  body: string;
  variables: number;
};

type Reciente = {
  id: string;
  hoursBefore: number;
  status: "pending" | "sent" | "failed" | "skipped";
  detail: string | null;
  response: "confirmada" | "cancelada" | null;
  createdAt: string;
  scheduledAt: string;
  contactName: string | null;
};

type Datos = {
  settings: { templateId: string | null; hoursBefore: number[] };
  offsets: number[];
  templates: Plantilla[];
  recientes: Reciente[];
};

const ESTADO: Record<Reciente["status"], string> = {
  pending: "Enviando",
  sent: "Enviado",
  failed: "Falló",
  skipped: "No se mandó",
};

const RESPUESTA = { confirmada: "el cliente confirmó", cancelada: "el cliente canceló" } as const;

export function RecordatoriosCard() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [templateId, setTemplateId] = useState<string>("");
  const [horas, setHoras] = useState<number[]>([24]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [creando, setCreando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const cargar = useCallback(async () => {
    const res = await fetch("/api/calendar/reminders").catch(() => null);
    if (!res?.ok) {
      setError("No se pudieron cargar los recordatorios");
      return;
    }
    const d = (await res.json()) as Datos;
    setDatos(d);
    setTemplateId(d.settings.templateId ?? "");
    setHoras(d.settings.hoursBefore.length ? d.settings.hoursBefore : [24]);
  }, []);
  useCargar(cargar);

  async function crearPlantilla() {
    setCreando(true);
    setError(null);
    setAviso(null);
    const res = await fetch("/api/calendar/reminders", { method: "POST" }).catch(() => null);
    setCreando(false);
    if (!res?.ok) {
      const data = (await res?.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setError(data?.error?.message ?? "No se pudo crear la plantilla");
      return;
    }
    setAviso("Enviada a Meta. Cuando la apruebe aparecerá en la lista de arriba.");
  }

  function alternar(h: number) {
    setSaved(false);
    setHoras((prev) => (prev.includes(h) ? prev.filter((x) => x !== h) : [...prev, h]));
  }

  async function guardar() {
    setSaving(true);
    setError(null);
    setSaved(false);
    const res = await fetch("/api/calendar/reminders", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ templateId: templateId || null, hoursBefore: horas }),
    }).catch(() => null);
    setSaving(false);
    if (!res?.ok) {
      const data = (await res?.json().catch(() => null)) as {
        error?: { message?: string };
      } | null;
      setError(data?.error?.message ?? "No se pudo guardar");
      return;
    }
    setSaved(true);
    void cargar();
  }

  if (!datos) {
    return error ? <p className="text-sm text-destructive">{error}</p> : null;
  }

  const elegida = datos.templates.find((t) => t.id === templateId);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recordatorios de cita</CardTitle>
        <CardDescription>
          Un WhatsApp automático antes de cada cita para que el cliente no la
          olvide. Si responde, la respuesta llega a la Bandeja y la atiende el
          agente.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="recordatorio-plantilla">Plantilla</Label>
          <select
            id="recordatorio-plantilla"
            value={templateId}
            onChange={(e) => {
              setSaved(false);
              setTemplateId(e.target.value);
            }}
            className="flex h-9 w-full rounded-md border border-input bg-background px-3 text-sm shadow-sm focus-visible:border-brand focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-soft"
          >
            <option value="">Apagados (no mandar recordatorios)</option>
            {datos.templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {t.language}
              </option>
            ))}
          </select>
          {datos.templates.length === 0 && (
            <p className="text-[11px] text-text-3">
              Aún no tienes plantillas aprobadas. Crea la de abajo o escribe la
              tuya, de categoría «Utilidad», en{" "}
              <Link href="/settings/templates" className="underline">
                Plantillas
              </Link>
              .
            </p>
          )}
          <div className="space-y-1 rounded-md border px-3 py-2">
            <p className="text-xs">
              <strong>Plantilla con botones.</strong> El cliente toca Confirmar,
              Reprogramar o Cancelar. Confirmar y cancelar se anotan solos en
              Citas; reprogramar lo atiende el agente o tu equipo.
            </p>
            <Button size="sm" variant="outline" onClick={crearPlantilla} disabled={creando}>
              {creando ? "Enviando a Meta…" : "Crear plantilla con botones"}
            </Button>
            {aviso && <p className="text-xs text-brand-text">{aviso}</p>}
          </div>
          {elegida && (
            <p className="whitespace-pre-wrap rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              {elegida.body}
            </p>
          )}
          <p className="text-[11px] text-text-3">
            Variables: <strong>{"{{1}}"}</strong> nombre del cliente ·{" "}
            <strong>{"{{2}}"}</strong> día y hora («mañana miércoles, 14 de
            octubre a las 10:00») · <strong>{"{{3}}"}</strong> nombre del negocio.
          </p>
        </div>

        <fieldset className="space-y-1.5">
          <legend className="text-sm font-medium">Cuándo</legend>
          <div className="flex flex-wrap gap-4">
            {datos.offsets.map((h) => (
              <label key={h} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={horas.includes(h)}
                  onChange={() => alternar(h)}
                />
                {h} horas antes
              </label>
            ))}
          </div>
          <p className="text-[11px] text-text-3">
            Cada recordatorio es un mensaje de plantilla que Meta cobra al
            negocio. Una cita agendada con menos anticipación solo recibe los
            avisos que aún tocan.
          </p>
        </fieldset>

        <div className="flex items-center gap-3">
          <Button onClick={guardar} disabled={saving}>
            {saving ? "Guardando…" : "Guardar recordatorios"}
          </Button>
          {saved && <span className="text-sm text-brand-text">Guardado</span>}
          {error && <span className="text-sm text-destructive">{error}</span>}
        </div>

        {datos.recientes.length > 0 && (
          <div className="space-y-1">
            <p className="text-sm font-medium">Últimos avisos</p>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {datos.recientes.map((r) => (
                <li key={r.id}>
                  {ESTADO[r.status]} · {r.contactName ?? "Cliente"} · cita del{" "}
                  {new Date(r.scheduledAt).toLocaleString(LOCALE, {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  ({r.hoursBefore} h antes)
                  {r.response ? ` · ${RESPUESTA[r.response]}` : ""}
                  {r.detail ? ` — ${r.detail}` : ""}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
