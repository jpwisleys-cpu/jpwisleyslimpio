import { z } from "zod";

export const contactoSchema = z
  .object({
    // Mínimo 2: la base de datos (admin_clients.full_name) exige al menos 2 caracteres.
    nombre: z.string().trim().min(2, "Escribe tu nombre.").max(100, "Máximo 100 caracteres."),
    codigoPais: z.string().regex(/^\+\d{1,4}$/, "Selecciona un código de país válido."),
    telefono: z
      .string()
      .trim()
      .regex(/^[0-9\s().-]+$/, "Usa solo números en tu WhatsApp.")
      .transform((v) => v.replace(/\D/g, ""))
      .refine((v) => v.length >= 6 && v.length <= 14, "Escribe un número válido (6 a 14 dígitos)."),
    idempotencyKey: z
      .string()
      .uuid("Solicitud no válida. Actualiza la página e inténtalo de nuevo."),
    trap: z.string().max(200).default(""),
    autorizo: z.boolean().refine((a) => a === true, "Debes autorizar el tratamiento de tus datos."),
  })
  .superRefine((datos, ctx) => {
    const total = datos.codigoPais.replace(/\D/g, "").length + datos.telefono.length;
    if (total < 7 || total > 15) {
      ctx.addIssue({
        code: "custom",
        path: ["telefono"],
        message: "El número internacional debe tener entre 7 y 15 dígitos.",
      });
    }
  });

export type ContactoDatos = z.infer<typeof contactoSchema>;
