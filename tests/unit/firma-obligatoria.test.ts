import { describe, expect, it } from "vitest";
import { faltaFirmaObligatoria } from "@/server/inbox/webhook";
import { checkFirmaWebhook } from "@/server/doctor/checks";

describe("firma del webhook obligatoria en producción (fork)", () => {
  it("producción sin META_APP_SECRET ⇒ se rechaza", () => {
    expect(
      faltaFirmaObligatoria({ nodeEnv: "production", appSecret: undefined, modoFirma: undefined })
    ).toBe(true);
    expect(
      faltaFirmaObligatoria({ nodeEnv: "production", appSecret: "", modoFirma: undefined })
    ).toBe(true);
  });

  it("con secreto, o fuera de producción, no se bloquea aquí", () => {
    expect(
      faltaFirmaObligatoria({ nodeEnv: "production", appSecret: "s3cr3t", modoFirma: undefined })
    ).toBe(false);
    expect(
      faltaFirmaObligatoria({ nodeEnv: "development", appSecret: undefined, modoFirma: undefined })
    ).toBe(false);
    expect(
      faltaFirmaObligatoria({ nodeEnv: undefined, appSecret: undefined, modoFirma: undefined })
    ).toBe(false);
  });

  it("WEBHOOK_FIRMA=opcional la apaga a propósito; cualquier otro valor no", () => {
    expect(
      faltaFirmaObligatoria({ nodeEnv: "production", appSecret: undefined, modoFirma: "opcional" })
    ).toBe(false);
    expect(
      faltaFirmaObligatoria({ nodeEnv: "production", appSecret: undefined, modoFirma: "off" })
    ).toBe(true);
  });
});

describe("pnpm doctor: META_APP_SECRET", () => {
  it("definida ⇒ ✓", () => {
    expect(checkFirmaWebhook({ META_APP_SECRET: "x" }).status).toBe("ok");
  });

  it("sin definir ⇒ ✗ con el arreglo exacto", () => {
    const r = checkFirmaWebhook({});
    expect(r.status).toBe("fail");
    expect(r.fix).toContain("META_APP_SECRET=");
  });

  it("con mocks o con la firma apagada ⇒ solo aviso", () => {
    expect(checkFirmaWebhook({ WA_MOCK_ENABLED: "true" }).status).toBe("warn");
    expect(checkFirmaWebhook({ WEBHOOK_FIRMA: "opcional" }).status).toBe("warn");
  });

  it("jamás imprime el secreto", () => {
    const r = checkFirmaWebhook({ META_APP_SECRET: "valor-secreto-123" });
    expect(JSON.stringify(r)).not.toContain("valor-secreto-123");
  });
});
