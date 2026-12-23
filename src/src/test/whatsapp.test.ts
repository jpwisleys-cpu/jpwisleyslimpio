import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { enviarWhatsappDueno, proveedorWhatsapp } from "@/lib/whatsapp.server";

const CLAVES = [
  "CALLMEBOT_APIKEY",
  "WHATSAPP_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_TEMPLATE_NAME",
];

describe("Envío automático a WhatsApp", () => {
  beforeEach(() => CLAVES.forEach((k) => delete process.env[k]));
  afterEach(() => {
    vi.unstubAllGlobals();
    CLAVES.forEach((k) => delete process.env[k]);
  });

  it("sin configuración no envía y lo dice", async () => {
    expect(proveedorWhatsapp()).toBeNull();
    const r = await enviarWhatsappDueno("hola");
    expect(r.enviado).toBe(false);
  });

  it("CallMeBot: llama con el número de JP y el texto", async () => {
    process.env["CALLMEBOT_APIKEY"] = "k123";
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", f);
    const r = await enviarWhatsappDueno("Nueva solicitud\nLaura");
    expect(r).toEqual({ enviado: true, proveedor: "callmebot" });
    const url = new URL(String(f.mock.calls[0]![0]));
    expect(url.searchParams.get("phone")).toBe("+573502250669");
    expect(url.searchParams.get("text")).toBe("Nueva solicitud\nLaura");
    expect(url.searchParams.get("apikey")).toBe("k123");
  });

  it("Meta: envía texto o plantilla aplanada", async () => {
    process.env["WHATSAPP_TOKEN"] = "tok";
    process.env["WHATSAPP_PHONE_NUMBER_ID"] = "999";
    const f = vi.fn().mockResolvedValue({ ok: true, status: 200 });
    vi.stubGlobal("fetch", f);
    await enviarWhatsappDueno("a\nb");
    expect(JSON.parse(f.mock.calls[0]![1].body).text.body).toBe("a\nb");
    process.env["WHATSAPP_TEMPLATE_NAME"] = "nueva_solicitud";
    await enviarWhatsappDueno("a\n\nb");
    const cuerpo = JSON.parse(f.mock.calls[1]![1].body);
    expect(cuerpo.template.components[0].parameters[0].text).toBe("a | b");
    expect(f.mock.calls[1]![1].headers.Authorization).toBe("Bearer tok");
  });

  it("si el proveedor falla o no responde, no lanza error", async () => {
    process.env["CALLMEBOT_APIKEY"] = "k";
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 503 }));
    expect((await enviarWhatsappDueno("x")).enviado).toBe(false);
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));
    expect(await enviarWhatsappDueno("x")).toMatchObject({ enviado: false, error: "timeout" });
  });
});
