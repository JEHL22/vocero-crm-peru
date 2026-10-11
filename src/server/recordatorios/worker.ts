import { barrerRecordatorios } from "@/server/recordatorios/barrido";

/**
 * Fork 900 — El temporizador de los recordatorios. Dentro del proceso, como el
 * resto del trabajo de fondo del repo (sin cron ni colas externas). Lo que lo
 * hace fiable no es el temporizador sino la bitácora: cada barrido recalcula
 * desde la base qué toca, así que un reinicio no pierde nada salvo, como
 * mucho, unos minutos de retraso.
 */

const INTERVALO_MS = 5 * 60 * 1000;

type Estado = { timer: NodeJS.Timeout | null; corriendo: boolean };

// En globalThis porque en dev los módulos se evalúan más de una vez: todas las
// copias deben compartir un solo temporizador.
const globalForWorker = globalThis as unknown as {
  __voceroRecordatorios?: Estado;
};

function estado(): Estado {
  globalForWorker.__voceroRecordatorios ??= { timer: null, corriendo: false };
  return globalForWorker.__voceroRecordatorios;
}

/** Un barrido, sin solaparse con otro que siga en curso. */
export async function tandaRecordatorios(): Promise<void> {
  const e = estado();
  if (e.corriendo) return;
  e.corriendo = true;
  try {
    const r = await barrerRecordatorios();
    if (r.enviados || r.fallidos || r.saltados) {
      console.log(
        `[recordatorios] enviados ${r.enviados} · fallidos ${r.fallidos} · saltados ${r.saltados}`
      );
    }
  } catch (err) {
    // La BD puede no estar lista en el primer barrido tras el arranque.
    console.error("[recordatorios] barrido falló:", err);
  } finally {
    e.corriendo = false;
  }
}

export function iniciarRecordatorios(): void {
  const e = estado();
  if (e.timer) return;
  e.timer = setInterval(() => void tandaRecordatorios(), INTERVALO_MS);
  // Que el temporizador no mantenga vivo un proceso que se está apagando.
  e.timer.unref?.();
}
