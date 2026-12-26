/**
 * Self-test E2E — Fork Perú: el PAR REAL en producción.
 * Guion: tests/e2e/us-par-real.md
 *
 * Los demás guiones corren contra `pnpm dev` con un cerebro falso. Este
 * levanta lo que de verdad se instala en un cliente —la imagen de producción
 * del fork, Nea de verdad y Postgres, con Docker— y le hace llegar un
 * WhatsApp firmado como lo firma Meta. Meta y el proveedor de IA son los
 * simuladores de una app de desarrollo aparte, así que no toca la API real ni
 * gasta créditos.
 *
 * Comprueba: migraciones al arrancar, simuladores en 404, tono de Perú, Nea
 * conectado, firma obligatoria (sin firma y con firma falsa → 401), agente
 * apagado (bandeja manual), agente encendido (Nea contesta y sale hacia
 * Meta), idempotencia del webhook y una corrida del Laboratorio contra Nea.
 *
 * Uso (4 pasos; detalle en tests/e2e/us-par-real.md):
 *   1) app de desarrollo con los mocks en el puerto 3260 (`pnpm dev -p 3260`
 *      con WA_MOCK_ENABLED=true): hace de Meta y de proveedor de IA
 *   2) un .env.par-real con secretos de prueba, APP_BASE_URL=http://localhost:3270,
 *      META_APP_SECRET, BOT_API_KEY, AGENDA=on,
 *      OPENROUTER_BASE_URL=http://host.docker.internal:3260/api/dev/ai-mock,
 *      OPENROUTER_API_TOKEN, OPENROUTER_MODEL=mock/agente y
 *      META_GRAPH_BASE_URL=http://host.docker.internal:3260/api/dev/wa-mock/graph
 *   3) docker compose -p vocero-par --env-file .env.par-real  *        -f docker-compose.yml -f tests/e2e/par-real.override.yml  *        up -d --build postgres app nea
 *   4) node --env-file=.env.par-real scripts/e2e-par-real.mjs
 *   Al terminar: el mismo comando del paso 3 con `down -v`.
 *
 * Sale con código 1 si algún check falla.
 */
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const VERSION = JSON.parse(readFileSync("package.json", "utf8")).version;
const NEA = /NEA_VERSION:-([\d.]+)/.exec(readFileSync("docker-compose.yml", "utf8"))[1];

const BASE = "http://localhost:3270";
const MOCK = "http://localhost:3260";
const { META_WEBHOOK_VERIFY_TOKEN: TOKEN, META_APP_SECRET: SECRET } = process.env;
const PN = "PN-SMOKE-1", WABA = "WABA-SMOKE", FROM = "51987000001";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let cookie = "", fallos = 0, total = 0;
const ok = (n, c, extra = "") => { total++; if (c) console.log(`  OK   ${n}`); else { fallos++; console.log(`  FAIL ${n}${extra ? " — " + extra : ""}`); } };

async function api(path, opts = {}) {
  const res = await fetch(`${BASE}${path}`, { ...opts, headers: { "content-type": "application/json", origin: BASE, ...(cookie ? { cookie } : {}), ...(opts.headers ?? {}) } });
  const sc = res.headers.getSetCookie?.() ?? [];
  if (sc.length) cookie = sc.map((c) => c.split(";")[0]).join("; ");
  let json = null; try { json = await res.clone().json(); } catch {}
  return { res, json };
}
async function hasta(cond, ms = 60000, paso = 1000) { const fin = Date.now() + ms; for (;;) { const v = await cond(); if (v) return v; if (Date.now() > fin) return null; await sleep(paso); } }

function webhook(texto, id, firma = "ok") {
  const body = JSON.stringify({ object: "whatsapp_business_account", entry: [{ id: WABA, changes: [{ field: "messages", value: { messaging_product: "whatsapp", metadata: { display_phone_number: "51999000111", phone_number_id: PN }, contacts: [{ profile: { name: "Cliente Smoke" }, wa_id: FROM }], messages: [{ from: FROM, id, timestamp: String(Math.floor(Date.now() / 1000)), type: "text", text: { body: texto } }] } }] }] });
  const headers = { "content-type": "application/json" };
  if (firma === "ok") headers["x-hub-signature-256"] = "sha256=" + createHmac("sha256", SECRET).update(body).digest("hex");
  if (firma === "mala") headers["x-hub-signature-256"] = "sha256=" + "0".repeat(64);
  return fetch(`${BASE}/api/webhooks/wa/${TOKEN}`, { method: "POST", headers, body });
}
const mensajes = async (convId) => (await api(`/api/conversations/${convId}/messages`)).json?.messages ?? [];
const conv = async () => ((await api("/api/conversations")).json?.conversations ?? []).find((c) => c.contact?.name === "Cliente Smoke" || c.contact?.phone === FROM);

console.log("== Arranque ==");
const h = await (await fetch(`${BASE}/api/health`)).json();
ok(`el CRM de producción responde y es la ${VERSION}`, h.ok && h.version === VERSION, JSON.stringify(h));
ok("los simuladores NO existen en producción (404)", (await fetch(`${BASE}/api/dev/wa-mock/outbox`)).status === 404);

console.log("== Dueño, IA, WhatsApp y agente ==");
const email = "dueno@par-real.test", password = "password-par-real-123";
let su = await api("/api/auth/sign-up/email", { method: "POST", body: JSON.stringify({ email, password, name: "Dueña Smoke" }) });
if (!su.res.ok) su = await api("/api/auth/sign-in/email", { method: "POST", body: JSON.stringify({ email, password }) });
ok("la dueña se registra", su.res.ok, JSON.stringify(su.json));
const perfil0 = (await api("/api/agent/profile")).json;
ok("el agente nace con el tono de Perú", /Perú/.test(JSON.stringify(perfil0)), JSON.stringify(perfil0).slice(0, 200));
const wa = await api("/api/settings/whatsapp", { method: "PUT", body: JSON.stringify({ wabaId: WABA, phoneNumberId: PN, token: "tok-smoke" }) });
ok("conexión de WhatsApp guardada (Meta simulado)", wa.res.ok, JSON.stringify(wa.json).slice(0, 300));
await api("/api/agent/profile", { method: "PUT", body: JSON.stringify({ name: "Sofi", instructions: "Centro de fisioterapia en Lima. Evaluación inicial S/ 60." }) });
await api("/api/kb", { method: "POST", body: JSON.stringify({ kind: "qa", question: "¿Cuánto cuesta la evaluación?", answer: "S/ 60, dura 45 minutos." }) });
const brain = await hasta(async () => { const b = (await api("/api/agent/brain-status")).json; return b && JSON.stringify(b).includes(NEA) ? b : null; }, 30000);
ok(`«Quién responde»: Nea ${NEA} conectado y sano`, Boolean(brain), JSON.stringify((await api("/api/agent/brain-status")).json).slice(0, 300));

console.log("== Camino infeliz: la firma del webhook ==");
ok("webhook SIN firma → 401", (await webhook("hola", "wamid.smoke.sinfirma", "sin")).status === 401);
ok("webhook con firma falsa → 401", (await webhook("hola", "wamid.smoke.mala", "mala")).status === 401);
ok("…y nada de eso creó una conversación", !(await conv()));

console.log("== Agente APAGADO: el mensaje llega a la bandeja y nadie contesta ==");
ok("webhook firmado → 200", (await webhook("Buenas, ¿atienden hoy?", "wamid.smoke.1")).status === 200);
const c1 = await hasta(conv, 30000);
ok("la conversación aparece en la Bandeja", Boolean(c1));
await sleep(8000);
const m1 = await mensajes(c1?.id);
ok("con el agente apagado no hay respuesta", m1.filter((m) => m.direction === "out").length === 0, JSON.stringify(m1.map((m) => m.direction)));

console.log("== Agente ENCENDIDO: Nea real contesta ==");
const on = await api("/api/agent/profile", { method: "PUT", body: JSON.stringify({ enabled: true }) });
ok("encender el agente (exige a Nea sano)", on.res.ok, JSON.stringify(on.json));
ok("webhook firmado → 200", (await webhook("Hola, ¿cuánto cuesta la evaluación?", "wamid.smoke.2")).status === 200);
const resp = await hasta(async () => (await mensajes(c1?.id)).find((m) => m.direction === "out"), 90000);
ok("Nea contestó por el CRM", Boolean(resp), "sin respuesta en 90 s");
console.log(`       respuesta: ${JSON.stringify(resp?.text ?? resp?.body ?? resp)?.slice(0, 220)}`);
ok("la respuesta quedó marcada como de la IA", resp?.origin === "ai", resp?.origin);
const out = (await (await fetch(`${MOCK}/api/dev/wa-mock/outbox`)).json()).outbox ?? [];
const enviado = out.filter((m) => JSON.stringify(m).includes(FROM) && JSON.stringify(m).includes(PN));
ok("y salió hacia Meta, al número del cliente", enviado.length >= 1, `outbox=${out.length}`);
ok("webhook repetido (mismo id) no duplica", (await webhook("Hola, ¿cuánto cuesta la evaluación?", "wamid.smoke.2")).status === 200 && (await sleep(6000), (await mensajes(c1?.id)).filter((m) => m.direction === "in").length === 2));

console.log("== Laboratorio: los clientes simulados le escriben a Nea real ==");
const corrida = await api("/api/lab/runs", { method: "POST" });
ok("la corrida arranca (202)", corrida.res.status === 202, JSON.stringify(corrida.json));
const fin = await hasta(async () => {
  const r = (await api(`/api/lab/runs/${corrida.json?.runId}`)).json;
  return r?.run && r.run.status !== "running" && r.run.status !== "pending" ? r : null;
}, 300000, 3000);
ok("la corrida termina sin colgarse", fin?.run?.status === "done", JSON.stringify(fin?.run ?? "sin terminar en 5 min"));
const casos = fin?.cases ?? [];
ok("cada cliente simulado tuvo su conversación y su veredicto", casos.length >= 5 && casos.every((c) => c.status === "done"), JSON.stringify(casos.map((c) => c.status)));
ok("las conversaciones de prueba NO salieron hacia Meta", ((await (await fetch(`${MOCK}/api/dev/wa-mock/outbox`)).json()).outbox ?? []).every((m) => !JSON.stringify(m).includes("5210000000")));
const bandeja = (await api("/api/conversations")).json?.conversations ?? [];
ok("y no ensucian la Bandeja real", bandeja.every((c) => !String(c.contact?.name ?? "").startsWith("[Prueba]")), JSON.stringify(bandeja.map((c) => c.contact?.name)));
console.log(`       nota de la corrida: ${fin?.run?.score}`);

console.log(`\n===== ${total - fallos}/${total} OK, ${fallos} fallos =====`);
process.exit(fallos ? 1 : 0);
