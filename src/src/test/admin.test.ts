import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as a from "@/lib/admin.server";

const LLAVE = "llave-maestra-de-prueba-123";

describe("Acceso del administrador", () => {
  beforeEach(() => {
    process.env["JP_MASTER_KEY"] = LLAVE;
    a._reiniciarFallosParaPruebas();
  });
  afterEach(() => {
    delete process.env["JP_MASTER_KEY"];
  });

  it("solo acepta la llave correcta", async () => {
    expect(await a.claveCorrecta(LLAVE)).toBe(true);
    expect(await a.claveCorrecta("otra")).toBe(false);
    expect(await a.claveCorrecta("")).toBe(false);
  });
  it("sin llave configurada o demasiado corta, el administrador queda cerrado", async () => {
    delete process.env["JP_MASTER_KEY"];
    expect(a.adminConfigurado()).toBe(false);
    expect(await a.claveCorrecta("")).toBe(false);
    process.env["JP_MASTER_KEY"] = "corta";
    expect(await a.claveCorrecta("corta")).toBe(false);
  });
  it("el token emitido es válido, caduca y no se puede alterar", async () => {
    const ahora = Date.now();
    const { token } = await a.emitirToken(ahora);
    expect(await a.tokenValido(token, ahora + 1000)).toBe(true);
    expect(await a.tokenValido(token, ahora + 9 * 60 * 60 * 1000)).toBe(false);
    const [exp, n, f] = token.split(".") as [string, string, string];
    expect(await a.tokenValido(`${Number(exp) + 999999}.${n}.${f}`, ahora)).toBe(false);
    expect(
      await a.tokenValido(`${exp}.${n}.${f.replace(/.$/, f.endsWith("0") ? "1" : "0")}`, ahora),
    ).toBe(false);
    expect(await a.tokenValido("basura", ahora)).toBe(false);
  });
  it("cambiar la llave invalida las sesiones abiertas", async () => {
    const { token } = await a.emitirToken();
    process.env["JP_MASTER_KEY"] = "una-llave-nueva-muy-larga";
    expect(await a.tokenValido(token)).toBe(false);
  });
  it("bloquea tras 5 intentos fallidos y se libera al acertar", () => {
    for (let i = 0; i < 4; i++) a.registrarFallo("1.2.3.4");
    expect(a.bloqueado("1.2.3.4")).toBe(false);
    a.registrarFallo("1.2.3.4");
    expect(a.bloqueado("1.2.3.4")).toBe(true);
    expect(a.bloqueado("9.9.9.9")).toBe(false);
    a.limpiarFallos("1.2.3.4");
    expect(a.bloqueado("1.2.3.4")).toBe(false);
  });
});
