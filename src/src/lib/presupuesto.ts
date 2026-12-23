import { TARIFAS, type Tarifa } from "./datos-jp";

export const TIPOS_EVENTO = [
  "Discoteca / Bar",
  "Evento privado / Cumpleaños",
  "Evento empresarial / Comunitario",
  "Cundinamarca",
  "Nacional",
  "Festival",
] as const;
export const DURACIONES = [
  "1 hora",
  "2 horas",
  "3 horas",
  "4 horas",
  "5 horas",
  "6 horas",
  "7 horas",
  "8 horas",
  "9 horas",
  "10 horas",
] as const;

// Cada tipo de evento usa una tarifa en efectivo de la lista de tarifas.
const TIPO_TARIFA: Record<string, string> = {
  "Discoteca / Bar": "Discotecas y bares",
  "Evento privado / Cumpleaños": "Eventos privados",
  "Evento empresarial / Comunitario": "Eventos empresariales y comunitarios",
  Cundinamarca: "Cundinamarca",
  Nacional: "Eventos nacionales",
  Festival: "Festivales y eventos masivos",
};
const HORAS_DURACION: Record<string, number> = {
  "1 hora": 1,
  "2 horas": 2,
  "3 horas": 3,
  "4 horas": 4,
  "5 horas": 5,
  "6 horas": 6,
  "7 horas": 7,
  "8 horas": 8,
  "9 horas": 9,
  "10 horas": 10,
};

export const tarifaDe = (tipo: string): Tarifa | undefined => {
  const nombre = TIPO_TARIFA[tipo];
  return TARIFAS.find((t) => t.nombre === nombre);
};

export const formatoCOP = (n: number): string =>
  `$${Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ".")} COP`;

export interface Presupuesto {
  total: number;
  anticipo: number;
}

/** Horas incluidas en la tarifa base. */
export const HORAS_BASE = 2;
/** La primera hora adicional (la 3.ª) se cobra al 50% de la tarifa base. */
export const FACTOR_PRIMERA_HORA_ADICIONAL = 0.5;
/** Desde la segunda hora adicional (la 4.ª en adelante) se cobra a precio normal (100% de la base). */
export const FACTOR_HORA_ADICIONAL_NORMAL = 1;

/**
 * La base incluye hasta 2 horas. Solo la primera hora adicional tiene el 50% de descuento;
 * las siguientes horas adicionales se cobran a precio normal. Anticipo: 50% del total.
 */
export const calcularPresupuesto = (
  tarifa: Tarifa | undefined,
  duracion: string,
): Presupuesto | null => {
  const base = tarifa?.valor ?? null;
  const horas = HORAS_DURACION[duracion];
  if (base === null || horas === undefined) return null;
  const adicionales = Math.max(0, horas - HORAS_BASE);
  const conDescuento = Math.min(adicionales, 1);
  const aPrecioNormal = Math.max(0, adicionales - 1);
  const total =
    base +
    conDescuento * base * FACTOR_PRIMERA_HORA_ADICIONAL +
    aPrecioNormal * base * FACTOR_HORA_ADICIONAL_NORMAL;
  return { total, anticipo: total / 2 };
};

export const presupuestoDe = (tipo: string, duracion: string): Presupuesto | null =>
  calcularPresupuesto(tarifaDe(tipo), duracion);
