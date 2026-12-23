import { z } from "zod";
import { DURACIONES, TIPOS_EVENTO } from "./presupuesto";

/** Fecha de hoy en Colombia (YYYY-MM-DD), para no aceptar fechas pasadas. */
export const hoyBogota = (): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota" }).format(new Date());

export const contratoSchema = z.object({
  nombre: z
    .string()
    .trim()
    .min(3, "Escribe tu nombre completo.")
    .max(100, "Máximo 100 caracteres."),
  empresa: z.string().trim().max(100, "Máximo 100 caracteres."),
  whatsapp: z
    .string()
    .trim()
    .max(25, "Máximo 25 caracteres.")
    .refine((w) => w.replace(/\D/g, "").length >= 7, "Escribe un número de WhatsApp válido."),
  tipo: z.enum(TIPOS_EVENTO, { error: "Selecciona el tipo de evento." }),
  pais: z.string().min(1).max(30),
  departamento: z.string().trim().min(1, "Selecciona el departamento.").max(60),
  ciudad: z.string().trim().min(1, "Escribe la ciudad.").max(80),
  lugar: z.string().trim().min(1, "Escribe el nombre del lugar.").max(120),
  direccion: z.string().trim().min(1, "Escribe la dirección del evento.").max(200),
  fecha: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Selecciona la fecha.")
    .refine((f) => f >= hoyBogota(), "La fecha no puede ser anterior a hoy."),
  hora: z.string().min(1, "Selecciona la hora de inicio.").max(20),
  duracion: z.enum(DURACIONES, { error: "Selecciona la duración." }),
  /** Campo trampa anti-bots: debe llegar vacío. */
  trap: z.string().max(200).default(""),
  autorizo: z.boolean().refine((a) => a === true, "Debes autorizar el tratamiento de tus datos."),
});

export type ContratoDatos = z.infer<typeof contratoSchema>;
