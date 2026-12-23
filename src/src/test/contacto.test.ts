import { describe, expect, it } from "vitest";
import { contactoSchema } from "@/lib/contacto-schema";

const valido = {
  nombre: "Ana",
  codigoPais: "+57",
  telefono: "300 123 4567",
  idempotencyKey: "6b2f7d91-2e3d-4d4e-8a3b-5e9a6b2f7d91",
  trap: "",
  autorizo: true,
};

describe("Validación de leads de contacto", () => {
  it("acepta y limpia un lead válido", () => {
    const datos = contactoSchema.parse({ ...valido, nombre: " Ana ", telefono: "300 123-4567" });
    expect(datos.nombre).toBe("Ana");
    expect(datos.telefono).toBe("3001234567");
  });
  it("rechaza solicitudes sin nombre", () => {
    expect(contactoSchema.safeParse({ ...valido, nombre: " " }).success).toBe(false);
  });
  it("rechaza nombres de 1 letra (el CRM exige mínimo 2 caracteres)", () => {
    expect(contactoSchema.safeParse({ ...valido, nombre: "A" }).success).toBe(false);
    expect(contactoSchema.safeParse({ ...valido, nombre: "Al" }).success).toBe(true);
  });
  it("rechaza teléfonos no numéricos o demasiado cortos", () => {
    expect(contactoSchema.safeParse({ ...valido, telefono: "abc 12" }).success).toBe(false);
    expect(contactoSchema.safeParse({ ...valido, telefono: "123" }).success).toBe(false);
  });
  it("exige un código internacional válido", () => {
    expect(contactoSchema.safeParse({ ...valido, codigoPais: "57" }).success).toBe(false);
  });
  it("exige una clave de idempotencia", () => {
    expect(contactoSchema.safeParse({ ...valido, idempotencyKey: "no-uuid" }).success).toBe(false);
  });
  it("exige autorización de datos", () => {
    expect(contactoSchema.safeParse({ ...valido, autorizo: false }).success).toBe(false);
  });
});
