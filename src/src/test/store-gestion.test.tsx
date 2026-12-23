import { describe, expect, it, vi } from "vitest";
import { AJUSTES_BASE, esquemaAjustes, leerAjustes } from "@/lib/store-ajustes";

const insert = vi.fn().mockResolvedValue({ error: null });
vi.mock("@/lib/admin-servidor.server", () => ({ db: () => ({ from: () => ({ insert }) }) }));

describe("ajustes de la tienda", () => {
  it("usa los valores base si no hay datos o son inválidos", () => {
    expect(leerAjustes(undefined)).toEqual(AJUSTES_BASE);
    expect(leerAjustes({ logoUrl: "javascript:alert(1)" })).toEqual(AJUSTES_BASE);
  });
  it("solo admite direcciones https", () => {
    expect(esquemaAjustes.safeParse({ imagenUrl: "http://x.com/a.png" }).success).toBe(false);
    expect(esquemaAjustes.safeParse({ imagenUrl: "https://x.com/a.png" }).success).toBe(true);
  });
});

describe("registro administrativo", () => {
  it("anota el resultado y conserva el error original", async () => {
    const { registrar } = await import("@/lib/store-registro");
    await expect(registrar("A", "1", async () => 7)).resolves.toBe(7);
    expect(insert).toHaveBeenLastCalledWith({ accion: "A", elemento: "1", resultado: "ok" });
    await expect(registrar("B", "2", () => Promise.reject(new Error("x")))).rejects.toThrow("x");
    expect(insert).toHaveBeenLastCalledWith({ accion: "B", elemento: "2", resultado: "error" });
  });
});
