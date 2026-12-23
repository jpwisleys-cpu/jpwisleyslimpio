/* eslint-disable @typescript-eslint/no-explicit-any */
// Gestión de la tienda para el administrador (Music Manager). Solo servidor; cada función se expone
// únicamente a través de store-admin.functions.ts, protegida por requireAdmin.
import { db } from "./admin-servidor.server";
import {
  BUCKET_PRIVADO,
  BUCKET_PUBLICO,
  generarCodigo,
  hashCodigo,
  storeConfigurada,
  urlPublica,
} from "./store.server";
import { validateConfiguredUpload } from "./store-distribution.server";
import {
  faltaEsquema,
  type AccesoProducto,
  type Accion,
  type EstadoProducto,
  type Red,
  type StoreArchivo,
  type StoreRequisito,
  type TipoProducto,
} from "./store-tipos";

type Fila = any;

export interface AdminProducto {
  id: string;
  slug: string;
  titulo: string;
  tipo: TipoProducto;
  acceso: AccesoProducto;
  descripcion: string;
  estado: EstadoProducto;
  destacado: boolean;
  orden: number;
  portadaPath: string | null;
  portada: string | null;
  previewPath: string | null;
  preview: string | null;
  requisitos: StoreRequisito[];
  items: string[];
  archivos: StoreArchivo[];
  descargas: number;
}
export interface AdminSolicitud {
  id: string;
  productoId: string;
  producto: string;
  tipo: "social_gate" | "exclusivo";
  nombre: string;
  contacto: string;
  mensaje: string;
  evidencia: { red: string; accion: string; usuario: string }[];
  estado: "pendiente" | "en_revision" | "aprobada" | "rechazada";
  claveUltimos4: string | null;
  nota: string;
  creada: string;
  revisada: string | null;
}
export interface AdminClave {
  id: string;
  ultimos4: string;
  etiqueta: string;
  estado: "activa" | "revocada" | "vencida" | "agotada";
  vence: string | null;
  maxUsos: number | null;
  usos: number;
  productos: string[];
  creada: string;
}
export interface AdminStoreDatos {
  disponible: boolean;
  sesionesConfiguradas: boolean;
  productos: AdminProducto[];
  solicitudes: AdminSolicitud[];
  claves: AdminClave[];
  metricas: { descargas: number; descargas30: number; pendientes: number; clavesActivas: number };
}

const SIN_DATOS: AdminStoreDatos = {
  disponible: false,
  sesionesConfiguradas: false,
  productos: [],
  solicitudes: [],
  claves: [],
  metricas: { descargas: 0, descargas30: 0, pendientes: 0, clavesActivas: 0 },
};

function must<T>(r: { data: T; error: { message: string; code?: string } | null }, mensaje: string): T {
  if (r.error) {
    console.error("[store-admin]", mensaje, r.error.message);
    if (r.error.code === "23505") throw new Error("Ese enlace (slug) ya existe. Usa otro.");
    throw new Error(mensaje);
  }
  return r.data;
}

export async function listarAdmin(): Promise<AdminStoreDatos> {
  const prod = await db().from("store_products").select("*").order("sort_order").order("created_at", { ascending: false });
  if (prod.error) {
    if (faltaEsquema(prod.error)) return SIN_DATOS;
    throw new Error("No se pudo cargar la tienda.");
  }
  const filas = (prod.data ?? []) as Fila[];
  const hace30 = new Date(Date.now() - 30 * 86_400_000).toISOString();

  const [arch, req, items, desc, solic, claves, clProd, total, total30, activas] = await Promise.all([
    db().from("store_files").select("id, product_id, file_name, format, bytes, sort_order").order("sort_order"),
    db().from("store_gate_requirements").select("*").order("sort_order"),
    db().from("store_collection_items").select("*").order("sort_order"),
    Promise.all(
      filas.map(async (p) => ({
        id: p.id as string,
        n: ((await db().from("store_downloads").select("id", { count: "exact", head: true }).eq("product_id", p.id)).count ?? 0) as number,
      })),
    ),
    db().from("store_requests").select("*").order("created_at", { ascending: false }).limit(300),
    db().from("store_keys").select("*").order("created_at", { ascending: false }).limit(300),
    db().from("store_key_products").select("key_id, product_id"),
    db().from("store_downloads").select("id", { count: "exact", head: true }),
    db().from("store_downloads").select("id", { count: "exact", head: true }).gte("created_at", hace30),
    db().from("store_keys").select("id", { count: "exact", head: true }).eq("status", "activa"),
  ]);

  const titulos = new Map<string, string>(filas.map((p) => [p.id as string, p.title as string]));
  const agrupar = <T,>(rows: Fila[] | null, k: string, f: (r: Fila) => T): Map<string, T[]> => {
    const m = new Map<string, T[]>();
    for (const r of rows ?? []) {
      const l = m.get(r[k]) ?? [];
      l.push(f(r));
      m.set(r[k], l);
    }
    return m;
  };
  const archivos = agrupar<StoreArchivo>(arch.data, "product_id", (r) => ({
    id: r.id,
    nombre: r.file_name,
    formato: r.format ?? null,
    bytes: r.bytes ?? null,
  }));
  const requisitos = agrupar<StoreRequisito>(req.data, "product_id", (r) => ({
    id: r.id,
    red: r.network as Red,
    accion: r.action as Accion,
    url: r.target_url,
  }));
  const hijos = agrupar<string>(items.data, "collection_id", (r) => r.product_id);
  const descargasPorProducto = new Map<string, number>();
  for (const r of desc) descargasPorProducto.set(r.id, r.n);

  const productos: AdminProducto[] = filas.map((p) => ({
    id: p.id,
    slug: p.slug,
    titulo: p.title,
    tipo: p.kind,
    acceso: p.access,
    descripcion: p.description ?? "",
    estado: p.status,
    destacado: !!p.featured,
    orden: p.sort_order ?? 0,
    portadaPath: p.cover_path ?? null,
    portada: urlPublica(p.cover_path),
    previewPath: p.preview_path ?? null,
    preview: urlPublica(p.preview_path),
    requisitos: requisitos.get(p.id) ?? [],
    items: hijos.get(p.id) ?? [],
    archivos: archivos.get(p.id) ?? [],
    descargas: descargasPorProducto.get(p.id) ?? 0,
  }));

  const solicitudes: AdminSolicitud[] = ((solic.data ?? []) as Fila[]).map((s) => ({
    id: s.id,
    productoId: s.product_id,
    producto: titulos.get(s.product_id) ?? "Producto eliminado",
    tipo: s.kind,
    nombre: s.name,
    contacto: s.contact,
    mensaje: s.message ?? "",
    evidencia: Array.isArray(s.evidence) ? s.evidence : [],
    estado: s.status,
    claveUltimos4: null,
    nota: s.admin_note ?? "",
    creada: s.created_at,
    revisada: s.reviewed_at ?? null,
  }));
  const ultimos4 = new Map<string, string>(((claves.data ?? []) as Fila[]).map((k) => [k.id, k.code_last4]));
  const keyDe = new Map<string, string>(((solic.data ?? []) as Fila[]).map((s) => [s.id, s.key_id]));
  for (const s of solicitudes) {
    const kid = keyDe.get(s.id);
    s.claveUltimos4 = kid ? (ultimos4.get(kid) ?? null) : null;
  }

  const prodPorClave = agrupar<string>(clProd.data, "key_id", (r) => titulos.get(r.product_id) ?? "—");
  const ahora = Date.now();
  const listaClaves: AdminClave[] = ((claves.data ?? []) as Fila[]).map((k) => {
    let estado: AdminClave["estado"] = k.status === "activa" ? "activa" : "revocada";
    if (estado === "activa" && k.expires_at && new Date(k.expires_at).getTime() <= ahora) estado = "vencida";
    if (estado === "activa" && k.max_uses != null && k.uses >= k.max_uses) estado = "agotada";
    return {
      id: k.id,
      ultimos4: k.code_last4,
      etiqueta: k.label ?? "",
      estado,
      vence: k.expires_at ?? null,
      maxUsos: k.max_uses ?? null,
      usos: k.uses ?? 0,
      productos: prodPorClave.get(k.id) ?? [],
      creada: k.created_at,
    };
  });

  return {
    disponible: true,
    sesionesConfiguradas: storeConfigurada(),
    productos,
    solicitudes,
    claves: listaClaves,
    metricas: {
      descargas: total.count ?? 0,
      descargas30: total30.count ?? 0,
      pendientes: solicitudes.filter((s) => s.estado === "pendiente" || s.estado === "en_revision")
        .length,
      clavesActivas: activas.count ?? 0,
    },
  };
}

export interface GuardarProductoEntrada {
  id?: string | undefined;
  slug: string;
  titulo: string;
  tipo: TipoProducto;
  acceso: AccesoProducto;
  descripcion: string;
  estado: EstadoProducto;
  destacado: boolean;
  orden: number;
  requisitos: { red: Red; accion: Accion; url: string }[];
  items: string[];
}

export async function guardarProducto(d: GuardarProductoEntrada): Promise<{ id: string }> {
  const requisitos = d.acceso === "exclusivo" || d.tipo === "coleccion" ? [] : d.requisitos;
  const items = d.tipo === "coleccion" ? [...new Set(d.items)].filter((i) => i !== d.id) : [];

  if (d.estado === "publicado") {
    if (d.tipo === "coleccion" && items.length === 0)
      throw new Error("Una colección necesita al menos un producto para publicarse.");
    if ((d.tipo === "pack" || d.tipo === "cancion") && d.id) {
      const { count } = await db().from("store_files").select("id", { count: "exact", head: true }).eq("product_id", d.id);
      if (!count) throw new Error("Sube al menos un archivo antes de publicar este producto.");
    }
    if ((d.tipo === "pack" || d.tipo === "cancion") && !d.id)
      throw new Error("Guarda el producto como borrador, sube sus archivos y luego publícalo.");
  }

  const base: Record<string, unknown> = {
    slug: d.slug,
    title: d.titulo,
    kind: d.tipo,
    access: d.acceso,
    description: d.descripcion.trim() || null,
    status: d.estado,
    featured: d.destacado,
    sort_order: d.orden,
  };

  let id = d.id;
  if (id) {
    const actual = must(
      await db().from("store_products").select("published_at").eq("id", id).maybeSingle(),
      "No se encontró el producto.",
    ) as Fila;
    if (d.estado === "publicado" && !actual?.published_at) base["published_at"] = new Date().toISOString();
    must(await db().from("store_products").update(base).eq("id", id), "No se pudo actualizar el producto.");
  } else {
    if (d.estado === "publicado") base["published_at"] = new Date().toISOString();
    const r = must(
      await db().from("store_products").insert(base).select("id").single(),
      "No se pudo crear el producto.",
    ) as Fila;
    id = r.id as string;
  }

  must(await db().from("store_gate_requirements").delete().eq("product_id", id), "No se pudieron actualizar los requisitos.");
  if (requisitos.length)
    must(
      await db()
        .from("store_gate_requirements")
        .insert(requisitos.map((r, i) => ({ product_id: id, network: r.red, action: r.accion, target_url: r.url, sort_order: i }))),
      "No se pudieron guardar los requisitos.",
    );

  must(await db().from("store_collection_items").delete().eq("collection_id", id), "No se pudo actualizar la colección.");
  if (items.length)
    must(
      await db()
        .from("store_collection_items")
        .insert(items.map((p, i) => ({ collection_id: id, product_id: p, sort_order: i }))),
      "No se pudo guardar el contenido de la colección.",
    );
  return { id: id as string };
}

// ---------- Archivos ----------
const extension = (n: string): string => (n.split(".").pop() ?? "").toLowerCase();
const nombreSeguro = (n: string): string =>
  n
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(-80);

type TipoMedio = "portada" | "preview" | "archivo";
const bucketDe = (t: TipoMedio): string => (t === "archivo" ? BUCKET_PRIVADO : BUCKET_PUBLICO);

export async function urlSubida(d: { productoId: string; tipo: TipoMedio; nombre: string }) {
  const ext = extension(d.nombre);
  const categoria = d.tipo === "portada" ? "cover" : d.tipo === "preview" ? "preview" : ["zip", "rar", "7z"].includes(ext) ? "archive" : ["mp3", "wav", "flac", "aif", "aiff", "m4a", "ogg"].includes(ext) ? "audio" : "other";
  await validateConfiguredUpload({ productId: d.productoId, type: categoria, fileName: d.nombre, bytes: null });
  const existe = await db().from("store_products").select("id").eq("id", d.productoId).maybeSingle();
  if (!existe.data) throw new Error("Guarda el producto antes de subir archivos.");
  const path = `${d.productoId}/${d.tipo}/${crypto.randomUUID().slice(0, 8)}-${nombreSeguro(d.nombre)}`;
  const r = await db().storage.from(bucketDe(d.tipo)).createSignedUploadUrl(path);
  if (r.error || !r.data) {
    console.error("[store-admin] subida:", r.error?.message);
    throw new Error("No se pudo preparar la subida. ¿Existen los almacenes de la tienda?");
  }
  return { bucket: bucketDe(d.tipo), path: r.data.path as string, token: r.data.token as string };
}

async function existeObjeto(bucket: string, path: string): Promise<boolean> {
  const r = await db().storage.from(bucket).createSignedUrl(path, 10);
  return !r.error && !!r.data?.signedUrl;
}

export async function confirmarSubida(d: {
  productoId: string;
  tipo: TipoMedio;
  path: string;
  nombre: string;
  bytes: number | null;
  sha256: string | null;
}): Promise<{ ok: true }> {
  if (!d.path.startsWith(`${d.productoId}/${d.tipo}/`)) throw new Error("Ruta de archivo no válida.");
  const bucket = bucketDe(d.tipo);
  const ext = extension(d.nombre);
  const categoria = d.tipo === "portada" ? "cover" : d.tipo === "preview" ? "preview" : ["zip", "rar", "7z"].includes(ext) ? "archive" : ["mp3", "wav", "flac", "aif", "aiff", "m4a", "ogg"].includes(ext) ? "audio" : "other";
  try { await validateConfiguredUpload({ productId: d.productoId, type: categoria, fileName: d.nombre, bytes: d.bytes }); }
  catch (error) { await db().storage.from(bucket).remove([d.path]); throw error; }
  if (!(await existeObjeto(bucket, d.path))) throw new Error("La subida no se completó. Inténtalo de nuevo.");

  if (d.tipo === "archivo") {
    const orden = await db()
      .from("store_files")
      .select("sort_order")
      .eq("product_id", d.productoId)
      .order("sort_order", { ascending: false })
      .limit(1);
    const siguiente = ((orden.data?.[0]?.sort_order as number | undefined) ?? -1) + 1;
    must(
      await db().from("store_files").insert({
        product_id: d.productoId,
        storage_path: d.path,
        file_name: d.nombre.slice(0, 200),
        format: extension(d.nombre) || null,
        bytes: d.bytes,
        sha256: d.sha256,
        sort_order: siguiente,
      }),
      "No se pudo registrar el archivo.",
    );
    return { ok: true };
  }

  const col = d.tipo === "portada" ? "cover_path" : "preview_path";
  const previo = await db().from("store_products").select(col).eq("id", d.productoId).maybeSingle();
  must(await db().from("store_products").update({ [col]: d.path }).eq("id", d.productoId), "No se pudo guardar el archivo.");
  const anterior = previo.data?.[col] as string | undefined;
  if (anterior && anterior !== d.path) await db().storage.from(BUCKET_PUBLICO).remove([anterior]);
  return { ok: true };
}

export async function quitarMedio(d: { productoId: string; tipo: "portada" | "preview" }): Promise<{ ok: true }> {
  const col = d.tipo === "portada" ? "cover_path" : "preview_path";
  const previo = await db().from("store_products").select(col).eq("id", d.productoId).maybeSingle();
  must(await db().from("store_products").update({ [col]: null }).eq("id", d.productoId), "No se pudo quitar el archivo.");
  const anterior = previo.data?.[col] as string | undefined;
  if (anterior) await db().storage.from(BUCKET_PUBLICO).remove([anterior]);
  return { ok: true };
}

export async function quitarArchivo(archivoId: string): Promise<{ ok: true }> {
  const f = await db().from("store_files").select("storage_path").eq("id", archivoId).maybeSingle();
  if (!f.data) throw new Error("Archivo no encontrado.");
  await db().storage.from(BUCKET_PRIVADO).remove([f.data.storage_path as string]);
  must(await db().from("store_files").delete().eq("id", archivoId), "No se pudo quitar el archivo.");
  return { ok: true };
}

// ---------- Claves y solicitudes ----------
async function crearClaveInterna(d: {
  productIds: string[];
  etiqueta: string;
  venceEn: string | null;
  maxUsos: number | null;
}): Promise<string> {
  const codigo = generarCodigo();
  const k = must(
    await db()
      .from("store_keys")
      .insert({
        code_hash: await hashCodigo(codigo),
        code_last4: codigo.slice(-4),
        label: d.etiqueta.trim() || null,
        expires_at: d.venceEn,
        max_uses: d.maxUsos,
      })
      .select("id")
      .single(),
    "No se pudo crear la clave.",
  ) as Fila;
  const r = await db()
    .from("store_key_products")
    .insert(d.productIds.map((p) => ({ key_id: k.id, product_id: p })));
  if (r.error) {
    await db().from("store_keys").delete().eq("id", k.id);
    throw new Error("No se pudo asignar la clave a los productos.");
  }
  return codigo;
}

export async function crearClave(d: {
  productIds: string[];
  etiqueta: string;
  venceEn: string | null;
  maxUsos: number | null;
}): Promise<{ codigo: string }> {
  return { codigo: await crearClaveInterna(d) };
}

export async function revocarClave(id: string): Promise<{ ok: true }> {
  must(
    await db().from("store_keys").update({ status: "revocada", revoked_at: new Date().toISOString() }).eq("id", id),
    "No se pudo revocar la clave.",
  );
  return { ok: true };
}

export async function resolverSolicitud(d: {
  id: string;
  decision: "aprobada" | "rechazada";
  nota: string;
  diasVigencia: number | null;
  maxUsos: number | null;
}): Promise<{ codigo: string | null; contacto: string; nombre: string; producto: string }> {
  const s = must(await db().from("store_requests").select("*").eq("id", d.id).maybeSingle(), "No se encontró la solicitud.") as Fila;
  if (!s) throw new Error("No se encontró la solicitud.");
  if (s.status !== "pendiente" && s.status !== "en_revision") throw new Error("Esta solicitud ya fue resuelta.");
  const p = await db().from("store_products").select("title").eq("id", s.product_id).maybeSingle();
  const titulo = (p.data?.title as string | undefined) ?? "Producto";

  let codigo: string | null = null;
  let keyId: string | null = null;
  if (d.decision === "aprobada") {
    const vence = d.diasVigencia ? new Date(Date.now() + d.diasVigencia * 86_400_000).toISOString() : null;
    codigo = await crearClaveInterna({
      productIds: [s.product_id],
      etiqueta: `Solicitud de ${s.name}`,
      venceEn: vence,
      maxUsos: d.maxUsos,
    });
    const k = await db().from("store_keys").select("id").eq("code_hash", await hashCodigo(codigo)).maybeSingle();
    keyId = (k.data?.id as string | undefined) ?? null;
  }
  must(
    await db()
      .from("store_requests")
      .update({
        status: d.decision,
        admin_note: d.nota.trim() || null,
        reviewed_at: new Date().toISOString(),
        key_id: keyId,
      })
      .eq("id", d.id),
    "No se pudo resolver la solicitud.",
  );
  return { codigo, contacto: s.contact as string, nombre: s.name as string, producto: titulo };
}
