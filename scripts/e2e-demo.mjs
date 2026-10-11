/**
 * Self-test E2E de comportamiento — Fork Perú: negocio demo (fisioterapia).
 * Guion: tests/e2e/us-demo-peru.md
 *
 * Conduce la app real con los mocks:
 *  - `pnpm seed:demo --force` carga "Fisioterapia Equilibrio": bandeja con sus
 *    8 pacientes, citas próximas y pasadas en horario de Lima, KB en soles,
 *    leads con monto en PEN y la bitácora que alimenta Resultados;
 *  - recargarlo NO duplica nada (idempotente);
 *  - SEGURIDAD: responder a un paciente demo falla limpio (422) sin que nada
 *    llegue a la Graph API, y el barrido de recordatorios tampoco le escribe;
 *  - `--negocio=xyz` desconocido sale con error sin tocar la base.
 *
 * Uso: node --env-file=.env scripts/e2e-demo.mjs
 * Requiere: app viva con WA_MOCK_ENABLED=true y AGENDA=on, BD migrada.
 * OJO: recarga el demo en la organización de pruebas (borra su KB y sus
 * corridas del Laboratorio, como `seed:demo --force`).
 */
import { spawnSync } from "node:child_process";
import postgres from "postgres";

const BASE = process.env.APP_BASE_URL ?? "http://localhost:3000";
const PN = "PN-DEMO-1";
const WABA = "WABA-DEMO";
const stamp = Date.now().toString(36);
const HORA = 3_600_000;
const PACIENTES = [
  "Rosa Quispe",
  "Luis Fernández",
  "Carmen Vargas",
  "Diego Paredes",
  "Milagros Rojas",
  "Jorge Chávez",
  "Gladys Mendoza",
  "Kevin Salazar",
];

let failures = 0;
let checks = 0;
function ok(name, cond, extra = "") {
  checks++;
  if (cond) console.log(`  ✓ ${name}`);
  else {
    failures++;
    console.log(`  ✗ ${name}${extra ? ` — ${extra}` : ""}`);
  }
}

let cookie = "";
async function api(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      "content-type": "application/json",
      origin: BASE,
      ...(cookie ? { cookie } : {}),
      ...(opts.headers ?? {}),
    },
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  if (setCookie.length) cookie = setCookie.map((c) => c.split(";")[0]).join("; ");
  let json = null;
  try {
    json = await res.clone().json();
  } catch {}
  return { res, json };
}

/** `args` son constantes de este guion: nada externo llega a la línea. */
function seed(...args) {
  const r = spawnSync(`corepack pnpm -s seed:demo ${args.join(" ")}`, {
    encoding: "utf8",
    shell: true,
  });
  return { status: r.status, out: `${r.stdout ?? ""}${r.stderr ?? ""}` };
}

async function outbox() {
  const { json } = await api("/api/dev/wa-mock/outbox");
  return json?.outbox ?? [];
}

const sql = postgres(process.env.DATABASE_URL, { max: 1, connection: { TimeZone: "UTC" } });

async function demoEnBase(orgId) {
  const [fila] = await sql`
    select
      (select count(*)::int from contact where organization_id = ${orgId} and wa_identity like 'demo:%') as contactos,
      (select count(*)::int from contact where organization_id = ${orgId} and wa_identity like 'demo:%' and (phone is not null or wa_user_id is not null)) as alcanzables,
      (select count(*)::int from booking b join contact c on c.id = b.contact_id where c.organization_id = ${orgId} and c.wa_identity like 'demo:%') as citas,
      (select count(*)::int from kb_entry where organization_id = ${orgId}) as kb,
      (select count(*)::int from agent_test_run where organization_id = ${orgId}) as corridas`;
  return fila;
}

async function main() {
  console.log("== Setup: dueño y número conectado (mock) ==");
  const email = "e2e@vocero.test";
  const password = "password-e2e-123";
  let su = await api("/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify({ email, password, name: "Operador E2E" }),
  });
  if (!su.res.ok) {
    su = await api("/api/auth/sign-in/email", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }
  ok("registro o login del dueño", su.res.ok, JSON.stringify(su.json));
  const conn = await api("/api/settings/whatsapp", {
    method: "PUT",
    body: JSON.stringify({ wabaId: WABA, phoneNumberId: PN, token: "tok-demo" }),
  });
  ok("conexión WhatsApp guardada (para que un envío SÍ pudiera salir)", conn.res.ok, JSON.stringify(conn.json));
  const [org] = await sql`select organization_id as id from member where user_id = (select id from "user" where email = ${email}) limit 1`;
  ok("organización del dueño", Boolean(org?.id));

  console.log("\n== Negocio desconocido: error claro, base intacta ==");
  const antesMalo = await demoEnBase(org.id);
  const malo = seed("--force", "--negocio=xyz");
  ok("sale distinto de cero", malo.status !== 0, String(malo.status));
  ok("dice qué opciones hay", /fisioterapia/.test(malo.out), malo.out.trim());
  const despuesMalo = await demoEnBase(org.id);
  ok("no tocó la base", JSON.stringify(antesMalo) === JSON.stringify(despuesMalo));

  console.log("\n== Carga del demo peruano ==");
  const carga = seed("--force");
  ok("seed:demo --force sale en 0", carga.status === 0, carga.out.trim());
  ok("anuncia Fisioterapia Equilibrio", /Fisioterapia Equilibrio cargado/.test(carga.out), carga.out.trim());
  const primera = await demoEnBase(org.id);
  ok("8 pacientes demo", primera.contactos === 8, JSON.stringify(primera));
  ok("NINGUNO tiene teléfono ni BSUID", primera.alcanzables === 0, JSON.stringify(primera));
  ok("8 citas demo", primera.citas === 8, JSON.stringify(primera));
  ok("KB de 10 entradas", primera.kb === 10, JSON.stringify(primera));

  console.log("\n== Lo que ve el dueño ==");
  const convs = await api("/api/conversations");
  const nombres = new Set((convs.json?.conversations ?? []).map((c) => c.contact?.name));
  ok("la bandeja muestra a los 8 pacientes", PACIENTES.every((n) => nombres.has(n)), [...nombres].join(", "));

  const ahora = new Date();
  const desde = new Date(ahora.getTime() - 10 * 24 * HORA).toISOString().slice(0, 10);
  const hasta = new Date(ahora.getTime() + 20 * 24 * HORA).toISOString().slice(0, 10);
  const agenda = await api(`/api/bookings?from=${desde}&to=${hasta}`);
  const citas = (agenda.json?.bookings ?? []).filter((b) => PACIENTES.includes(b.contact?.name));
  ok("la agenda muestra las 8 citas demo", citas.length === 8, String(citas.length));
  ok("la agenda está en hora de Lima", agenda.json?.timezone === "America/Lima", agenda.json?.timezone);
  const proximas = citas.filter((b) => b.status === "agendada");
  ok("hay citas próximas agendadas", proximas.length >= 3, String(proximas.length));
  ok(
    "todas las próximas son futuras",
    proximas.every((b) => new Date(b.scheduledAtUtc) > ahora),
    JSON.stringify(proximas.map((b) => b.scheduledAtUtc))
  );
  ok(
    "ninguna cita cae en domingo",
    citas.every((b) => new Date(new Date(b.scheduledAtUtc).getTime() - 5 * HORA).getUTCDay() !== 0)
  );

  const kb = await api("/api/kb");
  const textoKb = JSON.stringify(kb.json ?? {});
  ok("el KB habla en soles", /S\/ 60/.test(textoKb));
  ok("el KB acepta Yape y Plin", /Yape/.test(textoKb) && /Plin/.test(textoKb));
  ok("hueco intencional: el KB no menciona EPS", !/EPS/.test(textoKb));

  const [agente] = await sql`select name from agent_profile where organization_id = ${org.id}`;
  ok("el agente se llama Sofía", agente?.name === "Sofía", agente?.name);

  const [ventas] = await sql`
    select count(*)::int as ganados, coalesce(sum(l.amount_cents), 0)::int as centavos,
      bool_and(l.currency = 'PEN') as en_soles
    from lead l
    join contact c on c.id = l.contact_id
    join pipeline_stage s on s.id = l.stage_id
    where c.organization_id = ${org.id} and c.wa_identity like 'demo:%' and s.kind = 'won'`;
  ok("3 clientes ganados por S/ 1,420", ventas.ganados === 3 && ventas.centavos === 142000, JSON.stringify(ventas));
  ok("los montos están en PEN", ventas.en_soles === true);
  const [bitacora] = await sql`
    select count(*)::int as eventos,
      count(*) filter (where e.to_stage_kind = 'lost' and e.loss_reason is null)::int as perdidos_sin_motivo
    from lead_stage_event e join contact c on c.id = e.contact_id
    where c.organization_id = ${org.id} and c.wa_identity like 'demo:%'`;
  ok("la bitácora de etapas existe (Resultados la usa)", bitacora.eventos >= 8, JSON.stringify(bitacora));
  ok("ningún perdido sin motivo", bitacora.perdidos_sin_motivo === 0);

  console.log("\n== Idempotencia ==");
  const otra = seed("--force");
  ok("recargar sale en 0", otra.status === 0, otra.out.trim());
  const segunda = await demoEnBase(org.id);
  ok("recargar no duplica nada", JSON.stringify(primera) === JSON.stringify(segunda), JSON.stringify(segunda));

  console.log("\n== SEGURIDAD: el demo jamás le escribe a nadie ==");
  const rosa = (await api("/api/conversations")).json?.conversations?.find((c) => c.contact?.name === "Rosa Quispe");
  ok("Rosa tiene conversación", Boolean(rosa?.id));
  const enviadosAntes = (await outbox()).length;
  const resp = await api(`/api/conversations/${rosa?.id}/messages`, {
    method: "POST",
    body: JSON.stringify({ text: "Hola Rosa, ¿le parece el jueves a las 17:00?" }),
  });
  ok("responder a un paciente demo ⇒ 422 meta_error", resp.res.status === 422 && resp.json?.error?.code === "meta_error", `${resp.res.status} ${JSON.stringify(resp.json)}`);
  ok("nada llegó a la Graph API", (await outbox()).length === enviadosAntes);

  // Recordatorios encendidos con una plantilla aprobada, como en producción.
  const name = `recordatorio_demo_${stamp}`;
  const creada = await api("/api/templates", {
    method: "POST",
    body: JSON.stringify({
      name,
      language: "es_PE",
      category: "UTILITY",
      body: "Hola {{1}}, le recordamos su cita {{2}} en {{3}}.",
    }),
  });
  ok("plantilla de recordatorio creada", creada.res.ok, JSON.stringify(creada.json));
  await api("/api/dev/wa-mock/template-status", {
    method: "POST",
    body: JSON.stringify({ wabaId: WABA, name, language: "es_PE", event: "APPROVED", notify: false }),
  });
  await api("/api/templates/sync", { method: "POST" });
  const tpl = ((await api("/api/calendar/reminders")).json?.templates ?? []).find((t) => t.name === name);
  const rec = await api("/api/calendar/reminders", {
    method: "PUT",
    body: JSON.stringify({ templateId: tpl?.id, hoursBefore: [24, 2] }),
  });
  ok("recordatorios encendidos", rec.res.ok, JSON.stringify(rec.json));

  // La cita demo con más margen entre que se agendó y su hora: le toca el de 24 h.
  const [cita] = await sql`
    select b.id, b.scheduled_at from booking b join contact c on c.id = b.contact_id
    where c.organization_id = ${org.id} and c.wa_identity like 'demo:%' and b.status = 'agendada'
    order by b.scheduled_at - b.created_at desc limit 1`;
  const barrido = await api("/api/dev/recordatorios", {
    method: "POST",
    body: JSON.stringify({ ahora: new Date(new Date(cita.scheduled_at).getTime() - 23 * HORA).toISOString() }),
  });
  ok("el barrido corre", barrido.res.ok, JSON.stringify(barrido.json));
  const plantillas = (await outbox()).filter((m) => m.body?.template?.name === name);
  ok("el barrido NO mandó ningún recordatorio a pacientes demo", plantillas.length === 0, String(plantillas.length));
  const [aviso] = await sql`select status, detail from booking_reminder where booking_id = ${cita.id} and hours_before = 24`;
  ok(
    "el aviso queda como fallido, con el motivo",
    aviso?.status === "failed" && /teléfono/.test(aviso?.detail ?? ""),
    JSON.stringify(aviso)
  );
  await api("/api/calendar/reminders", { method: "PUT", body: JSON.stringify({ templateId: null, hoursBefore: [24, 2] }) });

  console.log(`\n${checks - failures}/${checks} verificaciones en verde`);
}

try {
  await main();
} catch (err) {
  failures++;
  console.error("  ✗ el guion se cayó:", err);
} finally {
  await sql.end();
}
process.exit(failures === 0 ? 0 : 1);
