/* eslint-disable @typescript-eslint/no-explicit-any */
// Lógica de servidor de la tienda pública: catálogo, solicitudes, claves, biblioteca y descargas.
// Nunca se envía al navegador. Las tablas son privadas (RLS sin políticas) y se usan con el cliente de servicio.
import { getRequest } from "@tanstack/react-start/server";
import { crearNotificacion, db } from "./admin-servidor.server";
import { leerAjustes } from "./store-ajustes";
import {
  faltaEsquema,
  type BibliotecaRespuesta,
  type CatalogoRespuesta,
  type EvidenciaSolicitud,
  type StoreArchivo,
  type StoreProducto,
  type StoreRequisito,
} from "./store-tipos";

type Fila = any;

export const BUCKET_PUBLICO = "store-portadas";
export const BUCKET_PRIVADO = "store-privado";

// ---------- Criptografía y frenos ----------
const enc = new TextEncoder();
const hex = (b: ArrayBuffer): string =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(texto: string): Promise<string> {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(texto)));
}

async function hmac(clave: string, mensaje: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(clave),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(mensaje)));
}

function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/**
 * Secreto con el que se firman las sesiones de clientes.
 * Usa STORE_SESSION_SECRET (≥32 caracteres, recomendado). Si no existe, se deriva de la llave
 * maestra JP_MASTER_KEY para que la tienda funcione sin configuración extra.
 */
const secreto = (): string => {
  const propio = (process.env["STORE_SESSION_SECRET"] ?? "").trim();
  if (propio.length >= 32) return propio;
  const maestra = (process.env["JP_MASTER_KEY"] ?? "").trim();
  return maestra.length >= 10 ? `jpw-store-derivado-v1:${maestra}` : propio;
};
export const storeConfigurada = (): boolean => secreto().length >= 32;

const ALFABETO = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** Código legible JPW-XXXX-XXXX-XXXX (sin caracteres ambiguos). */
export function generarCodigo(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  const c = [...bytes].map((b) => ALFABETO.charAt(b % ALFABETO.length)).join("");
  return `JPW-${c.slice(0, 4)}-${c.slice(4, 8)}-${c.slice(8, 12)}`;
}

export const normalizarCodigo = (t: string): string => t.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const hashCodigo = (codigo: string): Promise<string> => sha256Hex(normalizarCodigo(codigo));

const DIAS_SESION = 30;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function emitirSesion(keyId: string): Promise<{ token: string; expira: number }> {
  const expira = Date.now() + DIAS_SESION * 86_400_000;
  const carga = `${keyId}.${expira}`;
  return { token: `${carga}.${await hmac(`store-sesion:${secreto()}`, carga)}`, expira };
}

/** Devuelve el id de la clave si el token es auténtico y no ha caducado. */
async function leerSesion(token: string): Promise<string | null> {
  if (!storeConfigurada()) return null;
  const partes = token.split(".");
  if (partes.length !== 3) return null;
  const [keyId, exp, firma] = partes as [string, string, string];
  if (!UUID.test(keyId) || !/^\d+$/.test(exp) || Number(exp) <= Date.now()) return null;
  const esperada = await hmac(`store-sesion:${secreto()}`, `${keyId}.${exp}`);
  return iguales(esperada, firma) ? keyId : null;
}

const intentos = new Map<string, { n: number; hasta: number }>();
/** Freno de mejor esfuerzo por instancia: true si se superó el máximo en la ventana. */
function limitar(clave: string, max: number, ventanaMs: number): boolean {
  const ahora = Date.now();
  const f = intentos.get(clave);
  if (!f || f.hasta <= ahora) {
    intentos.set(clave, { n: 1, hasta: ahora + ventanaMs });
    return false;
  }
  f.n += 1;
  return f.n > max;
}
export function ipActual(): string {
  const h = getRequest()?.headers;
  return h?.get("cf-connecting-ip") ?? h?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "desconocida";
}
export { limitar };

// ---------- Utilidades de datos ----------
export function urlPublica(path: string | null | undefined): string | null {
  if (!path) return null;
  return (db().storage.from(BUCKET_PUBLICO).getPublicUrl(path).data.publicUrl as string) ?? null;
}

export async function cargarProductos(f: {
  ids?: string[];
  soloPublicados: boolean;
}): Promise<CatalogoRespuesta> {
  if (f.ids && f.ids.length === 0) return { disponible: true, productos: [] };
  let q = db().from("store_products").select("*");
  if (f.soloPublicados) q = q.eq("status", "publicado");
  if (f.ids) q = q.in("id", f.ids);
  const { data, error } = await q
    .order("sort_order", { ascending: true })
    .order("published_at", { ascending: false, nullsFirst: false });
  if (error) {
    if (faltaEsquema(error)) return { disponible: false, productos: [] };
    console.error("[store] catálogo:", error.message);
    throw new Error("No se pudo cargar el catálogo.");
  }
  const filas = (data ?? []) as Fila[];
  if (!filas.length) return { disponible: true, productos: [] };
  const ids = filas.map((p) => p.id as string);

  const [arch, external, req, items] = await Promise.all([
    db().from("store_files").select("product_id").in("product_id", ids),
    db().from("store_external_links").select("product_id").eq("active", true).in("product_id", ids),
    db()
      .from("store_gate_requirements")
      .select("id, product_id, network, action, target_url, sort_order")
      .in("product_id", ids)
      .order("sort_order", { ascending: true }),
    db()
      .from("store_collection_items")
      .select("collection_id, product_id, sort_order")
      .in("collection_id", ids)
      .order("sort_order", { ascending: true }),
  ]);

  const cuenta = new Map<string, number>();
  for (const r of (arch.data ?? []) as Fila[])
    cuenta.set(r.product_id, (cuenta.get(r.product_id) ?? 0) + 1);
  for (const r of (external.data ?? []) as Fila[])
    cuenta.set(r.product_id, (cuenta.get(r.product_id) ?? 0) + 1);
  const reqs = new Map<string, StoreRequisito[]>();
  for (const r of (req.data ?? []) as Fila[]) {
    const l = reqs.get(r.product_id) ?? [];
    l.push({ id: r.id, red: r.network, accion: r.action, url: r.target_url });
    reqs.set(r.product_id, l);
  }
  const hijos = new Map<string, string[]>();
  for (const r of (items.data ?? []) as Fila[]) {
    const l = hijos.get(r.collection_id) ?? [];
    l.push(r.product_id);
    hijos.set(r.collection_id, l);
  }

  const productos: StoreProducto[] = filas.map((p) => ({
    id: p.id,
    slug: p.slug,
    titulo: p.title,
    tipo: p.kind,
    acceso: p.access,
    descripcion: p.description ?? "",
    portada: urlPublica(p.cover_path),
    preview: urlPublica(p.preview_path),
    destacado: !!p.featured,
    publicado: p.published_at ?? null,
    numArchivos: cuenta.get(p.id) ?? 0,
    requisitos: reqs.get(p.id) ?? [],
    items: hijos.get(p.id) ?? [],
  }));
  return { disponible: true, productos };
}

async function archivosDe(productIds: string[]): Promise<Map<string, StoreArchivo[]>> {
  const mapa = new Map<string, StoreArchivo[]>();
  if (!productIds.length) return mapa;
  const { data } = await db()
    .from("store_files")
    .select("id, product_id, file_name, format, bytes, sort_order")
    .in("product_id", productIds)
    .order("sort_order", { ascending: true });
  for (const r of (data ?? []) as Fila[]) {
    const l = mapa.get(r.product_id) ?? [];
    l.push({ id: r.id, nombre: r.file_name, formato: r.format ?? null, bytes: r.bytes ?? null });
    mapa.set(r.product_id, l);
  }
  return mapa;
}

type EstadoClave =
  | { ok: true; fila: Fila }
  | { ok: false; motivo: "inexistente" | "revocada" | "vencida" | "agotada" };

async function claveVigente(keyId: string): Promise<EstadoClave> {
  const { data } = await db().from("store_keys").select("*").eq("id", keyId).maybeSingle();
  if (!data) return { ok: false, motivo: "inexistente" };
  if (data.status !== "activa") return { ok: false, motivo: "revocada" };
  if (data.expires_at && new Date(data.expires_at).getTime() <= Date.now())
    return { ok: false, motivo: "vencida" };
  if (data.max_uses != null && data.uses >= data.max_uses) return { ok: false, motivo: "agotada" };
  return { ok: true, fila: data };
}

/** Productos que desbloquea una clave (una colección desbloquea también su contenido). */
async function productosDeClave(keyId: string): Promise<string[]> {
  const { data } = await db().from("store_key_products").select("product_id").eq("key_id", keyId);
  const ids = new Set<string>(((data ?? []) as Fila[]).map((r) => r.product_id as string));
  if (ids.size) {
    const { data: hijos } = await db()
      .from("store_collection_items")
      .select("product_id")
      .in("collection_id", [...ids]);
    for (const r of (hijos ?? []) as Fila[]) ids.add(r.product_id as string);
  }
  return [...ids];
}

// ---------- Operaciones públicas ----------
export async function catalogoPublico(): Promise<CatalogoRespuesta> {
  const r = await cargarProductos({ soloPublicados: true });
  if (!r.disponible) return r;
  // Ampliación opcional: si sus tablas no existen, la tienda se muestra como siempre.
  const ids = r.productos.map((p) => p.id);
  const [aj, meta, media] = await Promise.all([
    db().from("store_settings").select("publicado").eq("id", 1).maybeSingle(),
    ids.length ? db().from("store_product_meta").select("*").in("product_id", ids) : Promise.resolve({ data: [] as Fila[] }),
    ids.length ? db().from("store_media_assets").select("product_id,storage_path,sort_order").in("product_id", ids).order("sort_order") : Promise.resolve({ data: [] as Fila[] }),
  ]);
  const fichas = new Map(((meta.data ?? []) as Fila[]).map((f) => [f.product_id as string, f]));
  const imagenes = new Map<string, string[]>();
  for (const m of (media.data ?? []) as Fila[]) { const list = imagenes.get(m.product_id) ?? []; const url = urlPublica(m.storage_path); if (url) list.push(url); imagenes.set(m.product_id, list); }
  return {
    ...r,
    ajustes: leerAjustes(aj.data?.publicado),
    productos: r.productos.map((p) => {
      const f = fichas.get(p.id);
      return { ...p, imagenes: imagenes.get(p.id) ?? [], ...(f ? { artista: f.artista, etiquetas: f.etiquetas, lanzamiento: f.lanzamiento, resumen: f.resumen, promo: f.promo } : {}) };
    }),
  };
}

export async function solicitarAcceso(d: {
  productoId: string;
  nombre: string;
  contacto: string;
  mensaje: string;
  evidencia: EvidenciaSolicitud[];
}): Promise<{ ok: true; duplicada: boolean } | { ok: false; error: string }> {
  if (limitar(`sol:${ipActual()}`, 6, 3_600_000))
    return { ok: false, error: "Has enviado demasiadas solicitudes. Inténtalo más tarde." };

  const { productos, disponible } = await cargarProductos({ ids: [d.productoId], soloPublicados: true });
  const p = productos[0];
  if (!disponible || !p) return { ok: false, error: "Este producto no está disponible." };
  if (p.tipo === "coleccion" && p.items.length === 0)
    return { ok: false, error: "Esta colección todavía no tiene contenido." };

  let tipo: "social_gate" | "exclusivo";
  let evidencia: Fila[] = [];
  if (p.acceso === "exclusivo") {
    tipo = "exclusivo";
  } else if (p.requisitos.length > 0) {
    tipo = "social_gate";
    for (const r of p.requisitos) {
      const e = d.evidencia.find((x) => x.requisitoId === r.id);
      if (!e || e.usuario.trim().length < 2)
        return { ok: false, error: "Indica tu usuario en cada red para continuar." };
      evidencia.push({
        requisito_id: r.id,
        red: r.red,
        accion: r.accion,
        usuario: e.usuario.trim().slice(0, 80),
      });
    }
  } else {
    return { ok: false, error: "Este producto se descarga directamente, sin solicitud." };
  }

  const contacto = d.contacto.trim();
  const previa = await db()
    .from("store_requests")
    .select("id")
    .eq("product_id", p.id)
    .eq("contact", contacto)
    .in("status", ["pendiente", "en_revision"])
    .maybeSingle();
  if (previa.data) return { ok: true, duplicada: true };

  const { error } = await db().from("store_requests").insert({
    product_id: p.id,
    kind: tipo,
    name: d.nombre.trim(),
    contact: contacto,
    message: d.mensaje.trim() || null,
    evidence: evidencia,
  });
  if (error) {
    console.error("[store] solicitud:", error.message);
    return { ok: false, error: "No se pudo guardar tu solicitud. Inténtalo de nuevo." };
  }
  await crearNotificacion({
    tipo: "sistema",
    titulo: `STORE: nueva solicitud de ${d.nombre.trim()}`,
    detalle: `${p.titulo} · ${tipo === "exclusivo" ? "acceso exclusivo" : "Social Gate"}`,
  });
  return { ok: true, duplicada: false };
}

export async function activarClave(
  codigo: string,
): Promise<{ ok: true; token: string; expira: number } | { ok: false; error: string }> {
  if (!storeConfigurada()) return { ok: false, error: "La activación de claves aún no está disponible." };
  if (limitar(`act:${ipActual()}`, 15, 15 * 60_000))
    return { ok: false, error: "Demasiados intentos. Espera unos minutos." };
  const normal = normalizarCodigo(codigo);
  if (normal.length < 12) return { ok: false, error: "Clave no válida." };
  const { data, error } = await db()
    .from("store_keys")
    .select("id")
    .eq("code_hash", await sha256Hex(normal))
    .maybeSingle();
  if (error && faltaEsquema(error)) return { ok: false, error: "La tienda aún no está disponible." };
  if (!data) return { ok: false, error: "Clave no válida o vencida." };
  const estado = await claveVigente(data.id as string);
  if (!estado.ok) return { ok: false, error: "Clave no válida o vencida." };
  const s = await emitirSesion(data.id as string);
  // Historial de activaciones (opcional; nunca guarda el código).
  await db().from("store_activations").insert({ key_id: data.id });
  return { ok: true, token: s.token, expira: s.expira };
}

export async function cargarBiblioteca(tokens: string[]): Promise<BibliotecaRespuesta> {
  const validos: string[] = [];
  const productIds = new Set<string>();
  const keyByProduct = new Map<string, string>();
  for (const t of tokens.slice(0, 10)) {
    const keyId = await leerSesion(t);
    if (!keyId) continue;
    const e = await claveVigente(keyId);
    if (!e.ok) continue;
    validos.push(t);
    for (const id of await productosDeClave(keyId)) { productIds.add(id); keyByProduct.set(id, keyId); }
  }
  const { productos } = await cargarProductos({ ids: [...productIds], soloPublicados: true });
  const archivos = await archivosDe(productos.map((p) => p.id));
  const distribucion = await import("./store-distribution.server");
  const items = await Promise.all(productos.map(async (producto) => ({
    producto, archivos: archivos.get(producto.id) ?? [],
    enlaces: await distribucion.authorizedExternalLinks(producto.id, keyByProduct.get(producto.id) ?? null),
  })));
  return {
    items,
    tokensValidos: validos,
  };
}

async function urlFirmada(path: string, nombre: string): Promise<string | null> {
  const { data, error } = await db().storage.from(BUCKET_PRIVADO).createSignedUrl(path, 60, { download: nombre });
  if (error || !data?.signedUrl) {
    console.error("[store] URL firmada:", error?.message);
    return null;
  }
  return data.signedUrl as string;
}

export async function descargarConClave(
  token: string,
  archivoId: string,
): Promise<{ ok: true; url: string; nombre: string } | { ok: false; error: string }> {
  if (limitar(`dl:${ipActual()}`, 120, 3_600_000))
    return { ok: false, error: "Demasiadas descargas seguidas. Inténtalo más tarde." };
  const keyId = await leerSesion(token);
  if (!keyId) return { ok: false, error: "Tu sesión de clave expiró. Vuelve a activarla." };
  const estado = await claveVigente(keyId);
  if (!estado.ok) return { ok: false, error: "Esta clave ya no está vigente." };

  const { data: f } = await db().from("store_files").select("*").eq("id", archivoId).maybeSingle();
  if (!f) return { ok: false, error: "Archivo no encontrado." };
  const permitidos = await productosDeClave(keyId);
  if (!permitidos.includes(f.product_id as string)) return { ok: false, error: "No tienes acceso a este archivo." };
  const { data: p } = await db().from("store_products").select("status").eq("id", f.product_id).maybeSingle();
  if (!p || p.status !== "publicado") return { ok: false, error: "Este producto ya no está disponible." };

  const url = await urlFirmada(f.storage_path as string, f.file_name as string);
  if (!url) return { ok: false, error: "No se pudo preparar la descarga." };
  await db().from("store_downloads").insert({ key_id: keyId, product_id: f.product_id, file_id: f.id });
  await db()
    .from("store_keys")
    .update({ uses: (estado.fila.uses as number) + 1 })
    .eq("id", keyId);
  return { ok: true, url, nombre: f.file_name as string };
}

export async function descargarLibre(
  archivoId: string,
): Promise<{ ok: true; url: string; nombre: string } | { ok: false; error: string }> {
  if (limitar(`dl:${ipActual()}`, 120, 3_600_000))
    return { ok: false, error: "Demasiadas descargas seguidas. Inténtalo más tarde." };
  const { data: f } = await db().from("store_files").select("*").eq("id", archivoId).maybeSingle();
  if (!f) return { ok: false, error: "Archivo no encontrado." };
  const { productos } = await cargarProductos({ ids: [f.product_id as string], soloPublicados: true });
  const p = productos[0];
  if (!p || p.acceso !== "gratuito" || p.requisitos.length > 0)
    return { ok: false, error: "Este archivo requiere una solicitud o una clave." };
  const url = await urlFirmada(f.storage_path as string, f.file_name as string);
  if (!url) return { ok: false, error: "No se pudo preparar la descarga." };
  await db().from("store_downloads").insert({ key_id: null, product_id: f.product_id, file_id: f.id });
  return { ok: true, url, nombre: f.file_name as string };
}


/** Registra la apertura de un enlace externo después de validar que el producto sea accesible. */
export async function registrarClickEnlace(productId: string, linkId: string, tokens: string[]) {
  if (limitar(`external-click:${ipActual()}`, 100, 3_600_000)) return { ok: false as const };
  const link = await db().from("store_external_links").select("id,product_id").eq("id", linkId).eq("product_id", productId).eq("active", true).maybeSingle();
  if (!link.data) return { ok: false as const };
  const { productos } = await cargarProductos({ ids: [productId], soloPublicados: true });
  const producto = productos[0];
  if (!producto) return { ok: false as const };
  let keyId: string | null = null;
  for (const token of tokens.slice(0, 10)) {
    const candidate = await leerSesion(token);
    if (!candidate) continue;
    const estado = await claveVigente(candidate);
    if (!estado.ok) continue;
    if ((await productosDeClave(candidate)).includes(productId)) { keyId = candidate; break; }
  }
  if (!keyId && (producto.acceso !== "gratuito" || producto.requisitos.length > 0)) return { ok: false as const };
  const r = await db().from("store_external_downloads").insert({ product_id: productId, link_id: linkId, key_id: keyId });
  if (r.error) { console.error("[store] registro enlace externo:", r.error.message); return { ok: false as const }; }
  return { ok: true as const };
}

/** Enlaces externos de un producto gratuito sin Social Gate. */
export async function enlacesProductoLibre(productoId: string) {
  const { productos } = await cargarProductos({ ids: [productoId], soloPublicados: true });
  const p = productos[0];
  if (!p || p.acceso !== "gratuito" || p.requisitos.length > 0) return [];
  return (await import("./store-distribution.server")).authorizedExternalLinks(p.id, null);
}

/** Archivos de un producto gratuito sin requisitos (descarga directa). */
export async function archivosLibres(productoId: string): Promise<StoreArchivo[]> {
  const { productos } = await cargarProductos({ ids: [productoId], soloPublicados: true });
  const p = productos[0];
  if (!p || p.acceso !== "gratuito" || p.requisitos.length > 0) return [];
  return (await archivosDe([p.id])).get(p.id) ?? [];
}
