// Tipos y constantes compartidos de JP WISLEYS MULTIMEDIA STORE (servidor y navegador).

export const TIPOS_PRODUCTO = ["pack", "cancion", "lanzamiento", "coleccion"] as const;
export type TipoProducto = (typeof TIPOS_PRODUCTO)[number];

export const ACCESOS = ["gratuito", "exclusivo"] as const;
export type AccesoProducto = (typeof ACCESOS)[number];

export const ESTADOS_PRODUCTO = ["borrador", "publicado", "archivado"] as const;
export type EstadoProducto = (typeof ESTADOS_PRODUCTO)[number];

export const REDES = ["instagram", "tiktok", "youtube", "soundcloud", "spotify", "facebook", "otro"] as const;
export type Red = (typeof REDES)[number];

export const ACCIONES = ["seguir", "suscribirse", "dar_me_gusta", "compartir", "guardar"] as const;
export type Accion = (typeof ACCIONES)[number];

export const ETIQUETA_TIPO: Record<TipoProducto, string> = {
  pack: "Pack",
  cancion: "Canción",
  lanzamiento: "Lanzamiento",
  coleccion: "Colección",
};
export const ETIQUETA_ACCESO: Record<AccesoProducto, string> = {
  gratuito: "Gratis",
  exclusivo: "Exclusivo",
};
export const ETIQUETA_RED: Record<Red, string> = {
  instagram: "Instagram",
  tiktok: "TikTok",
  youtube: "YouTube",
  soundcloud: "SoundCloud",
  spotify: "Spotify",
  facebook: "Facebook",
  otro: "Otra red",
};
export const ETIQUETA_ACCION: Record<Accion, string> = {
  seguir: "Seguir",
  suscribirse: "Suscribirse",
  dar_me_gusta: "Dar me gusta",
  compartir: "Compartir",
  guardar: "Guardar",
};

export interface StoreRequisito {
  id: string;
  red: Red;
  accion: Accion;
  url: string;
}

export interface StoreArchivo {
  id: string;
  nombre: string;
  formato: string | null;
  bytes: number | null;
}

export interface StoreProducto {
  artista?: string;
  etiquetas?: string;
  lanzamiento?: string | null;
  resumen?: string;
  promo?: string;
  id: string;
  slug: string;
  titulo: string;
  tipo: TipoProducto;
  acceso: AccesoProducto;
  descripcion: string;
  portada: string | null;
  imagenes?: string[];
  preview: string | null;
  destacado: boolean;
  publicado: string | null;
  numArchivos: number;
  requisitos: StoreRequisito[];
  /** Solo colecciones: ids de los productos que contiene. */
  items: string[];
}

export interface CatalogoRespuesta {
  /** false cuando las tablas de la tienda todavía no existen en la base de datos. */
  disponible: boolean;
  ajustes?: import("./store-ajustes").Ajustes;
  productos: StoreProducto[];
}

export interface StoreEnlaceExterno { id: string; nombre: string; url: string; proveedor: string; modo: "page" | "direct"; }

export interface BibliotecaItem {
  producto: StoreProducto;
  archivos: StoreArchivo[];
  enlaces?: StoreEnlaceExterno[];
}

export interface BibliotecaRespuesta {
  items: BibliotecaItem[];
  /** Tokens que siguen siendo válidos (el navegador descarta el resto). */
  tokensValidos: string[];
}

export interface EvidenciaSolicitud {
  requisitoId: string;
  usuario: string;
}

/** ¿Se puede descargar sin pedir nada? */
export const esDescargaDirecta = (p: StoreProducto): boolean =>
  p.acceso === "gratuito" && p.requisitos.length === 0 && p.numArchivos > 0;

export function formatoBytes(n: number | null | undefined): string {
  if (n == null) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  if (n < 1024 * 1024 * 1024) return `${(n / 1024 / 1024).toFixed(1)} MB`;
  return `${(n / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

/** Detecta que la migración de la tienda aún no se aplicó en Lovable. */
export const faltaEsquema = (e: { message?: string } | null | undefined): boolean =>
  !!e && /does not exist|schema cache|could not find the table|relation .* not found/i.test(e.message ?? "");

/* ---------- Reproductor DJ ---------- */

/** Pista que carga el reproductor único de la tienda. */
export interface DjTrack {
  id: string;
  titulo: string;
  artista?: string | undefined;
  /** Camelot («8A») y/o notación musical («Am», «F#m»). */
  tonalidad?: string | undefined;
  /** BPM original de la pista. Sin él no se puede ajustar el tempo. */
  bpmBase?: number | undefined;
  previewUrl: string;
  portadaUrl?: string | undefined;
}

/** BPM de preajuste del reproductor. */
export const BPM_PREAJUSTES = [128, 129, 130, 131, 132] as const;

/** Busca «128 BPM» (o «128,5 bpm») en un texto. Solo acepta valores entre 60 y 200. */
export function extraerBpm(texto: string): number | undefined {
  const m = /(?:^|[^\d.,])(\d{2,3}(?:[.,]\d)?)\s*bpm\b/i.exec(texto);
  if (!m?.[1]) return undefined;
  const n = Number(m[1].replace(",", "."));
  return n >= 60 && n <= 200 ? n : undefined;
}

/**
 * Busca la tonalidad en un texto: Camelot («8A», «12B») y/o una nota precedida de «tono», «tonalidad» o «key»
 * («Tono: F#m»). No adivina notas sueltas para no confundirlas con palabras.
 */
export function extraerTonalidad(texto: string): string | undefined {
  const camelot = /(?:^|[^\w#])((?:1[0-2]|[1-9])[AB])(?![\w])/.exec(texto)?.[1];
  const nota = /\b(?:tono|tonalidad|key)\s*[:\-]?\s*([A-G][#♯b♭]?(?:\s?(?:m|min|minor|maj|major))?)(?![\w#])/i
    .exec(texto)?.[1]
    ?.replace(/\s+/g, "")
    .replace(/^([a-g])/, (c) => c.toUpperCase());
  return [camelot, nota].filter(Boolean).join(" / ") || undefined;
}

/** Convierte un producto de la tienda en pista del reproductor. Sin adelanto no hay pista. */
export function aDjTrack(p: StoreProducto): DjTrack | null {
  if (!p.preview) return null;
  const texto = `${p.titulo}\n${p.descripcion}`;
  const bpm = extraerBpm(texto);
  const tono = extraerTonalidad(texto);
  return {
    id: p.id,
    titulo: p.titulo,
    previewUrl: p.preview,
    ...(p.portada ? { portadaUrl: p.portada } : {}),
    ...(bpm !== undefined ? { bpmBase: bpm } : {}),
    ...(tono ? { tonalidad: tono } : {}),
  };
}
