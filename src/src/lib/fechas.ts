const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

export const textoFecha = (d: Date): string =>
  `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;

export const ymd = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Convierte "YYYY-MM-DD" en fecha local (sin desfase de zona horaria). */
export const desdeYmd = (s: string): Date => {
  const [a = 1970, m = 1, d = 1] = s.split("-").map(Number);
  return new Date(a, m - 1, d);
};

/** "2027-03-14" -> "domingo 14 de marzo de 2027". */
export const textoFechaYmd = (s: string): string => textoFecha(desdeYmd(s));
