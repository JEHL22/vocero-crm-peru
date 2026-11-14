/**
 * Self-test E2E de comportamiento — Fork 900: recordatorios de cita.
 * Guion: tests/e2e/us-recordatorios.md
 *
 * Conduce la app real con los mocks:
 *  - Ajustes → Agenda → Recordatorios: lista solo plantillas aprobadas, rechaza
 *    una que no existe y guarda la elección;
 *  - un barrido a las 23 h de la cita manda la plantilla con {{1}} nombre,
 *    {{2}} día y hora en Lima y {{3}} el negocio; repetirlo NO la duplica;
 *  - a las 1.5 h manda el de 2 h;
 *  - una cita agendada 3 h antes no recibe el de 24 h, sí el de 2 h;
 *  - si se juntan los dos avisos, sale solo el más cercano;
 *  - un miembro del equipo recibe 403 en la API de recordatorios.
 *
 * Uso: node --env-file=.env scripts/e2e-recordatorios.mjs
 * Requiere: app viva con WA_MOCK_ENABLED=true y AGENDA=on, BD migrada.
 */
import postgres from "postgres";

const BASE = process.env.APP_BASE_URL ?? "http://localhost:3000";
const PN = "PN-REC-1";
const WABA = "WABA-REC";
const FROM = "51987650001";
const NOMBRE = "Paciente Recordatorio";
const stamp = Date.now().toString(36);
const HORA = 3_600_000;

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

function cliente() {
  let cookie = "";
  return async function api(path, opts = {}) {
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
  };
}

const api = cliente();
const sql = postgres(process.env.DATABASE_URL, { max: 1, connection: { TimeZone: "UTC" } });
const creadas = [];

/**
 * Una cita a las 15:00 UTC (10:00 en Lima) de un día lejano y propio de esta
 * corrida: el índice único de la agenda no deja dos citas activas a la misma
 * hora, y una corrida anterior interrumpida pudo dejar la suya.
 */
const DIA_BASE = Date.now() % 3000;
function horaDeCita(dias) {
  return new Date(Date.UTC(2031, 0, 1, 15, 0, 0) + (DIA_BASE + dias) * 24 * HORA);
}

async function crearCita({ orgId, contactId, conversationId, scheduledAt, createdAt }) {
  const id = `bk_e2erec${stamp}${creadas.length}`;
  await sql`
    insert into booking (id, organization_id, kind, status, source, contact_id,
      conversation_id, scheduled_at, duration_minutes, created_at, updated_at)
    values (${id}, ${orgId}, 'session', 'agendada', 'manual', ${contactId},
      ${conversationId}, ${scheduledAt}, 30, ${createdAt}, ${createdAt})`;
  creadas.push(id);
  return id;
}

async function barrer(ahora) {
  const { json } = await api("/api/dev/recordatorios", {
    method: "POST",
    body: JSON.stringify({ ahora: ahora.toISOString() }),
  });
  return json;
}

async function enviosDe(name) {
  const { json } = await api("/api/dev/wa-mock/outbox");
  return (json?.outbox ?? []).filter(
    (m) => m.type === "template" && m.body?.template?.name === name
  );
}

async function main() {
  console.log("== Setup: dueño, número, plantilla aprobada y un cliente ==");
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
    body: JSON.stringify({ wabaId: WABA, phoneNumberId: PN, token: "tok-rec" }),
  });
  ok("conexión WhatsApp guardada", conn.res.ok, JSON.stringify(conn.json));

  const name = `recordatorio_cita_${stamp}`;
  const created = await api("/api/templates", {
    method: "POST",
    body: JSON.stringify({
      name,
      language: "es_PE",
      category: "UTILITY",
      body: "Hola {{1}}, le recordamos su cita {{2}} en {{3}}. Responda SÍ para confirmar.",
    }),
  });
  ok("plantilla creada (es_PE)", created.res.ok, JSON.stringify(created.json));

  const antes = await api("/api/calendar/reminders");
  ok("GET recordatorios 200", antes.res.ok, String(antes.res.status));
  ok(
    "una plantilla PENDIENTE no aparece para elegir",
    !(antes.json?.templates ?? []).some((t) => t.name === name)
  );

  await api("/api/dev/wa-mock/template-status", {
    method: "POST",
    body: JSON.stringify({ wabaId: WABA, name, language: "es_PE", event: "APPROVED", notify: false }),
  });
  await api("/api/templates/sync", { method: "POST" });
  const lista = await api("/api/calendar/reminders");
  const tpl = (lista.json?.templates ?? []).find((t) => t.name === name);
  ok("aprobada, ya se puede elegir y dice que usa 3 variables", tpl?.variables === 3, JSON.stringify(tpl));

  await api("/api/dev/wa-mock/inbound", {
    method: "POST",
    body: JSON.stringify({ phoneNumberId: PN, from: FROM, name: NOMBRE, text: "Hola, quiero una cita" }),
  });
  // 2.2 (047): el webhook se guarda y se procesa un instante DESPUÉS de
  // acusar recibo, así que la conversación puede tardar en aparecer.
  let fila;
  for (const fin = Date.now() + 15_000; !fila && Date.now() < fin; ) {
    [fila] = await sql`
      select c.id as contact_id, cv.id as conversation_id, c.organization_id
      from contact c join conversation cv on cv.contact_id = c.id
      where c.wa_identity = ${FROM} and cv.is_test = false
      order by cv.last_message_at desc nulls last limit 1`;
    if (!fila) await new Promise((r) => setTimeout(r, 300));
  }
  ok("cliente con conversación de WhatsApp", Boolean(fila?.conversation_id));
  const base = {
    orgId: fila.organization_id,
    contactId: fila.contact_id,
    conversationId: fila.conversation_id,
  };

  console.log("\n== Ajustes: validación y guardado ==");
  const mala = await api("/api/calendar/reminders", {
    method: "PUT",
    body: JSON.stringify({ templateId: "tpl_no_existe", hoursBefore: [24] }),
  });
  ok("plantilla inexistente ⇒ 422", mala.res.status === 422, String(mala.res.status));
  const guardada = await api("/api/calendar/reminders", {
    method: "PUT",
    body: JSON.stringify({ templateId: tpl?.id, hoursBefore: [2, 24, 24] }),
  });
  ok("guardar 200", guardada.res.ok, JSON.stringify(guardada.json));
  ok(
    "las horas se guardan limpias (24, 2)",
    JSON.stringify(guardada.json?.settings?.hoursBefore) === "[24,2]",
    JSON.stringify(guardada.json?.settings)
  );

  console.log("\n== Cita normal: aviso de 24 h y de 2 h, sin duplicar ==");
  const cita1 = horaDeCita(0);
  await crearCita({ ...base, scheduledAt: cita1, createdAt: new Date(cita1.getTime() - 72 * HORA) });

  await barrer(new Date(cita1.getTime() - 30 * HORA));
  ok("a 30 h no sale nada", (await enviosDe(name)).length === 0);

  await barrer(new Date(cita1.getTime() - 23 * HORA));
  let envios = await enviosDe(name);
  ok("a 23 h sale UN recordatorio", envios.length === 1, String(envios.length));
  const params = envios[0]?.body?.template?.components?.[0]?.parameters?.map((p) => p.text) ?? [];
  ok("{{1}} es el nombre del cliente", params[0] === NOMBRE, JSON.stringify(params));
  ok(
    "{{2}} dice el día y la hora en Lima (15:00 UTC = 10:00)",
    /mañana .* a las 10:00$/.test(params[1] ?? ""),
    params[1]
  );
  ok("{{3}} es el nombre del negocio", Boolean(params[2]), JSON.stringify(params));
  ok("idioma es_PE", envios[0]?.body?.template?.language?.code === "es_PE");

  await barrer(new Date(cita1.getTime() - 22 * HORA));
  ok("repetir el barrido NO lo duplica", (await enviosDe(name)).length === 1);

  await barrer(new Date(cita1.getTime() - 1.5 * HORA));
  ok("a 1.5 h sale el de 2 h", (await enviosDe(name)).length === 2);

  await barrer(new Date(cita1.getTime() - 0.4 * HORA));
  ok("a 24 min de la cita ya no sale nada más", (await enviosDe(name)).length === 2);

  const enBandeja = await sql`
    select count(*)::int as n from message
    where conversation_id = ${base.conversationId} and type = 'template' and text like 'Hola %le recordamos%'`;
  ok("los avisos quedan en la conversación (la Bandeja los ve)", enBandeja[0].n >= 2, String(enBandeja[0].n));

  console.log("\n== Cita agendada a última hora ==");
  const cita2 = horaDeCita(1);
  await crearCita({ ...base, scheduledAt: cita2, createdAt: new Date(cita2.getTime() - 3 * HORA) });
  const previos = (await enviosDe(name)).length;
  await barrer(new Date(cita2.getTime() - 2.5 * HORA));
  ok("no recibe el de 24 h (se agendó después)", (await enviosDe(name)).length === previos);
  await barrer(new Date(cita2.getTime() - 1.9 * HORA));
  ok("sí recibe el de 2 h", (await enviosDe(name)).length === previos + 1);

  console.log("\n== Servidor caído: se juntan los dos avisos ==");
  const cita3 = horaDeCita(2);
  const id3 = await crearCita({ ...base, scheduledAt: cita3, createdAt: new Date(cita3.getTime() - 72 * HORA) });
  const previos3 = (await enviosDe(name)).length;
  await barrer(new Date(cita3.getTime() - 1 * HORA));
  ok("sale UNO solo", (await enviosDe(name)).length === previos3 + 1);
  const bitacora = await sql`
    select hours_before, status from booking_reminder where booking_id = ${id3} order by hours_before`;
  ok(
    "bitácora: 2 h enviado, 24 h saltado",
    JSON.stringify(bitacora.map((b) => [b.hours_before, b.status])) === '[[2,"sent"],[24,"skipped"]]',
    JSON.stringify(bitacora)
  );

  const recientes = await api("/api/calendar/reminders");
  ok("Ajustes enseña los últimos avisos", (recientes.json?.recientes ?? []).length >= 3);

  console.log("\n== Seguridad: un miembro del equipo no configura ==");
  const miembro = `miembro-${stamp}@vocero.test`;
  const alta = await api("/api/settings/team", {
    method: "POST",
    body: JSON.stringify({ name: "Recepción", email: miembro, password: "password-miembro-1" }),
  });
  ok("el dueño crea la cuenta de equipo", alta.res.status === 201, String(alta.res.status));
  const apiMiembro = cliente();
  const login = await apiMiembro("/api/auth/sign-in/email", {
    method: "POST",
    body: JSON.stringify({ email: miembro, password: "password-miembro-1" }),
  });
  ok("el miembro inicia sesión", login.res.ok, String(login.res.status));
  const g = await apiMiembro("/api/calendar/reminders");
  ok("GET recordatorios como miembro ⇒ 403", g.res.status === 403, String(g.res.status));
  const w = await apiMiembro("/api/settings/whatsapp", { method: "DELETE" });
  ok("desconectar WhatsApp como miembro ⇒ 403", w.res.status === 403, String(w.res.status));
  const inbox = await apiMiembro("/api/conversations");
  ok("la Bandeja sigue abierta para el miembro", inbox.res.ok, String(inbox.res.status));
}

try {
  await main();
} catch (err) {
  failures++;
  console.error("  ✗ excepción:", err);
} finally {
  // Limpieza: lo que esta corrida creó, y recordatorios apagados otra vez.
  if (creadas.length) await sql`delete from booking where id in ${sql(creadas)}`;
  await api("/api/calendar/reminders", {
    method: "PUT",
    body: JSON.stringify({ templateId: null, hoursBefore: [24] }),
  }).catch(() => {});
  await sql.end({ timeout: 1 });
}

console.log(`\n${checks - failures}/${checks} comprobaciones OK`);
process.exit(failures === 0 ? 0 : 1);
