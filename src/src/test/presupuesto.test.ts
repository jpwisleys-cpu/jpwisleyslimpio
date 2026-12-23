import { describe, expect, it } from "vitest";
import {
  DURACIONES,
  calcularPresupuesto,
  formatoCOP,
  presupuestoDe,
  tarifaDe,
} from "@/lib/presupuesto";

describe("Presupuesto", () => {
  it("1 y 2 horas cuestan la tarifa base", () => {
    expect(presupuestoDe("Discoteca / Bar", "1 hora")?.total).toBe(200000);
    expect(presupuestoDe("Discoteca / Bar", "2 horas")?.total).toBe(200000);
  });
  it("solo la primera hora adicional tiene el 50% de descuento", () => {
    expect(presupuestoDe("Discoteca / Bar", "3 horas")?.total).toBe(300000);
    expect(presupuestoDe("Evento privado / Cumpleaños", "3 horas")?.total).toBe(150000 + 75000);
  });
  it("desde la segunda hora adicional se cobra a precio normal", () => {
    expect(presupuestoDe("Discoteca / Bar", "4 horas")?.total).toBe(200000 + 100000 + 200000);
    expect(presupuestoDe("Discoteca / Bar", "5 horas")?.total).toBe(200000 + 100000 + 2 * 200000);
    expect(presupuestoDe("Evento privado / Cumpleaños", "6 horas")?.total).toBe(
      150000 + 75000 + 3 * 150000,
    );
  });
  it("el anticipo es el 50% del total", () => {
    expect(presupuestoDe("Nacional", "2 horas")).toEqual({ total: 600000, anticipo: 300000 });
    expect(presupuestoDe("Cundinamarca", "3 horas")?.anticipo).toBe(337500);
  });
  it("permite elegir de 1 a 10 horas", () => {
    expect(DURACIONES).toHaveLength(10);
    expect(DURACIONES[0]).toBe("1 hora");
    expect(DURACIONES[9]).toBe("10 horas");
    expect(presupuestoDe("Discoteca / Bar", "7 horas")?.total).toBe(200000 + 100000 + 4 * 200000);
    expect(presupuestoDe("Discoteca / Bar", "10 horas")?.total).toBe(200000 + 100000 + 7 * 200000);
  });
  it("festivales y duraciones fuera de la lista se cotizan con JP", () => {
    expect(presupuestoDe("Festival", "2 horas")).toBeNull();
    expect(presupuestoDe("Nacional", "Más de 10 horas")).toBeNull();
  });
  it("tipo o duración desconocidos no producen precio", () => {
    expect(presupuestoDe("Otro", "2 horas")).toBeNull();
    expect(calcularPresupuesto(tarifaDe("Nacional"), "")).toBeNull();
  });
  it("da formato en pesos colombianos", () => {
    expect(formatoCOP(1234567)).toBe("$1.234.567 COP");
    expect(formatoCOP(150000)).toBe("$150.000 COP");
  });
});
