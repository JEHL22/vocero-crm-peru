/**
 * Fork Perú — Regenera las capturas del README (docs/peru/*.png) con el
 * negocio demo «Fisioterapia Equilibrio». Datos inventados y Meta simulada: no
 * toca ninguna API real.
 *
 *   node --env-file=.env scripts/capturas-peru.mjs
 *
 * Requiere la app viva con WA_MOCK_ENABLED=true y AGENDA=on, una base recién
 * migrada y el Chromium de Playwright (`pnpm exec playwright install chromium`).
 */
import { mkdir } from "node:fs/promises";
import { chromium } from "playwright";
import postgres from "postgres";

const BASE = process.env.APP_BASE_URL ?? "http://localhost:3000";
const OUT = "docs/peru";
const CUENTA = { email: "capturas@vocero.test", password: "capturas-vocero-123" };
const WABA = "waba-demo";

await mkdir(OUT, { recursive: true });
const browser = await chromium.launch();
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  locale: "es-PE",
  timezoneId: "America/Lima",
  reducedMotion: "reduce",
});
const pedir = async (path, method = "GET", data) => {
  const res = await context.request.fetch(`${BASE}${path}`, { method, data, headers: { origin: BASE } });
  return { ok: res.ok(), json: await res.json().catch(() => null) };
};

const alta = await pedir("/api/auth/sign-up/email", "POST", { ...CUENTA, name: "Rosa" });
if (!alta.ok && !(await pedir("/api/auth/sign-in/email", "POST", CUENTA)).ok) {
  throw new Error("No se pudo entrar: usa una base recién migrada");
}
await pedir("/api/seed/demo", "POST");
await pedir("/api/settings/whatsapp", "PUT", { wabaId: WABA, phoneNumberId: "pn-demo-001", token: "token-demo" });
await pedir("/api/settings/branding", "PUT", { name: "Fisioterapia Equilibrio", accent: "#0d5bff", currency: "PEN" });

// La plantilla con botones, ya aprobada por la Meta simulada.
await pedir("/api/calendar/reminders", "POST");
await pedir("/api/dev/wa-mock/template-status", "POST", {
  wabaId: WABA, name: "recordatorio_de_cita", language: "es_PE", event: "APPROVED", notify: false,
});
await pedir("/api/templates/sync", "POST");
const { json } = await pedir("/api/calendar/reminders");
const plantilla = json.templates.find((t) => t.name === "recordatorio_de_cita");
await pedir("/api/calendar/reminders", "PUT", { templateId: plantilla.id, hoursBefore: [24, 2] });

// Los contactos del demo no tienen teléfono a propósito, así que nunca reciben
// un aviso: para enseñar «El cliente confirmó» se anota uno en la base local.
const sql = postgres(process.env.DATABASE_URL, { max: 1, connection: { TimeZone: "UTC" } });
const [cita] = await sql`
  select b.id, c.name from booking b join contact c on c.id = b.contact_id
  where b.status = 'agendada' and b.scheduled_at > now() order by b.scheduled_at limit 1`;
await sql`
  insert into booking_reminder (id, organization_id, booking_id, hours_before, scheduled_for, status, response, responded_at)
  select 'brm_captura', organization_id, id, 24, scheduled_at, 'sent', 'confirmada', now() from booking where id = ${cita.id}
  on conflict do nothing`;
await sql.end();

const page = await context.newPage();
async function capturar(path, archivo, preparar) {
  await page.goto(`${BASE}${path}`, { waitUntil: "load" });
  await page.addStyleTag({ content: "nextjs-portal,[data-esperando-aviso]{display:none!important}" });
  const objetivo = await preparar();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  await (objetivo ?? page).screenshot({ path: `${OUT}/${archivo}`, animations: "disabled" });
  console.log("  ✓", archivo);
}

await capturar("/bookings", "agenda.png", async () => {
  const evento = page.getByRole("button", { name: new RegExp(cita.name.split(" ")[0]) }).first();
  // La próxima cita puede caer en la semana que viene.
  const enEstaSemana = await evento.waitFor({ timeout: 10_000 }).then(() => true, () => false);
  if (!enEstaSemana) await page.getByRole("button", { name: /siguiente/i }).first().click();
  await evento.click({ timeout: 30_000 });
  await page.getByText("El cliente confirmó").waitFor();
});
await capturar("/settings/calendar", "recordatorios.png", async () => {
  await page.getByText("Plantilla con botones.").waitFor({ timeout: 30_000 });
  const tarjeta = page.getByText("Recordatorios de cita", { exact: true }).locator("xpath=ancestor::div[contains(@class,'max-w-2xl')][1]");
  await tarjeta.scrollIntoViewIfNeeded();
  return tarjeta;
});
await capturar("/inbox", "bandeja.png", async () => {
  await page.getByRole("button", { name: /Luis/ }).first().click({ timeout: 30_000 });
  // La primera coincidencia es la vista previa de la lista; la segunda, el chat.
  await page.getByText(/su evaluación quedó agendada/).nth(1).waitFor({ timeout: 30_000 });
});
await browser.close();
