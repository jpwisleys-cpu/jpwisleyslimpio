import { describe, expect, it } from "vitest";
import { contratoSchema, hoyBogota } from "@/lib/contrato-schema";
import { construirMensajeContacto, construirMensajeContrato } from "@/lib/mensajes";
import { enlaceWhatsapp, numeroWhatsapp } from "@/lib/telefono";

const base = {
  nombre: "Laura Gómez",
  empresa: "",
  whatsapp: "300 123 4567",
  tipo: "Discoteca / Bar",
  pais: "Colombia",
  departamento: "Bogotá D.C.",
  ciudad: "Bogotá",
  lugar: "Club Uno",
  direccion: "Calle 1 # 2-3",
  fecha: "2099-03-14",
  hora: "10:00 p. m.",
  duracion: "3 horas",
  autorizo: true,
};

describe("Teléfonos", () => {
  it("agrega el 57 a celulares colombianos de 10 dígitos", () => {
    expect(numeroWhatsapp("300 123 4567")).toBe("573001234567");
    expect(numeroWhatsapp("+57 300 123 4567")).toBe("573001234567");
    expect(numeroWhatsapp("+1 (415) 555-0100")).toBe("14155550100");
  });
  it("arma el enlace de wa.me", () => {
    expect(enlaceWhatsapp("3001234567", "Hola")).toBe("https://wa.me/573001234567?text=Hola");
  });
});

describe("Solicitud de contratación", () => {
  it("acepta una solicitud válida y completa la trampa vacía", () => {
    const r = contratoSchema.parse(base);
    expect(r.trap).toBe("");
  });
  it("no pide correo", () => {
    expect(Object.keys(contratoSchema.shape)).not.toContain("correo");
  });
  it("rechaza fechas pasadas, tipos y duraciones inventados", () => {
    expect(contratoSchema.safeParse({ ...base, fecha: "2020-01-01" }).success).toBe(false);
    expect(contratoSchema.safeParse({ ...base, tipo: "Gratis" }).success).toBe(false);
    expect(contratoSchema.safeParse({ ...base, duracion: "50 horas" }).success).toBe(false);
  });
  it("hoy cuenta como fecha válida", () => {
    expect(contratoSchema.safeParse({ ...base, fecha: hoyBogota() }).success).toBe(true);
  });
  it("el mensaje para JP trae presupuesto, anticipo y enlace para responder", () => {
    const t = construirMensajeContrato(base);
    expect(t).toContain("$300.000 COP");
    expect(t).toContain("$150.000 COP");
    expect(t).toContain("https://wa.me/573001234567");
    expect(t).toContain("sábado 14 de marzo de 2099");
  });
  it("la notificación de lead incluye el WhatsApp y la fecha del cliente", () => {
    const t = construirMensajeContacto({
      nombre: "Ana",
      whatsapp: "+573001234567",
      fecha: "2026-12-15T10:00:00.000Z",
    });
    expect(t).toContain("https://wa.me/573001234567");
    expect(t).toContain("Ana");
    expect(t).toContain("Fecha de registro");
  });
});
