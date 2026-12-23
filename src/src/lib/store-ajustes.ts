import { z } from "zod";

const texto = (max: number) => z.string().max(max).default("");
const url = z
  .string()
  .max(500)
  .refine((v) => v === "" || /^https:\/\//.test(v), "Usa una dirección https://")
  .default("");

export const esquemaAjustes = z.object({
  nombre: texto(40),
  logoUrl: url,
  descripcion: texto(160),
  antetitulo: texto(60),
  titulo: texto(40),
  tituloDestacado: texto(40),
  subtitulo: texto(300),
  imagenUrl: url,
  bienvenida: texto(200),
  verCinta: z.boolean().default(true),
  verHero: z.boolean().default(true),
  verDestacado: z.boolean().default(true),
  destacadoDespues: z.boolean().default(false),
});
export type Ajustes = z.infer<typeof esquemaAjustes>;

/** Valores vacíos = la tienda conserva sus textos originales. */
export const AJUSTES_BASE: Ajustes = esquemaAjustes.parse({});
export const leerAjustes = (v: unknown): Ajustes => {
  const r = esquemaAjustes.safeParse(v ?? {});
  return r.success ? r.data : AJUSTES_BASE;
};

export interface FichaAmpliada {
  artista: string;
  etiquetas: string;
  lanzamiento: string | null;
  resumen: string;
  promo: string;
}
