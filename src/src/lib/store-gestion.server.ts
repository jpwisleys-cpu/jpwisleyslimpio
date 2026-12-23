/* eslint-disable @typescript-eslint/no-explicit-any */
// Operaciones de gestión de la tienda que amplían store-admin.server.ts. Solo servidor:
// se exponen únicamente con requireAdmin desde store-gestion.functions.ts.
import { db } from "./admin-servidor.server";
import { crearClave } from "./store-admin.server";
import { BUCKET_PRIVADO, BUCKET_PUBLICO } from "./store.server";
import { faltaEsquema } from "./store-tipos";
import { esquemaAjustes, leerAjustes, type Ajustes, type FichaAmpliada } from "./store-ajustes";

type Fila = any;

export interface AdminDescarga {
  id: string;
  fecha: string;
  productoId: string;
  archivoId: string | null;
  claveId: string | null;
}
export interface AdminArchivo {
  id: string;
  productoId: string;
  nombre: string;
  formato: string | null;
  bytes: number | null;
  subido: string;
}
export interface GestionDatos {
  descargas: AdminDescarga[];
  descargasExternas: { id: string; fecha: string; productoId: string; enlaceId: string }[];
  archivos: AdminArchivo[];
  /** Relación clave → solicitud y clave → productos, para reconstruir accesos. */
  clavesSolicitud: { solicitudId: string; claveId: string }[];
}

function ok(r: { error: { message: string } | null }, mensaje: string): void {
  if (r.error) {
    console.error("[store-gestion]", mensaje, r.error.message);
    throw new Error(mensaje);
  }
}

export async function cargarGestion(): Promise<GestionDatos> {
  const [desc, arch, solic, external] = await Promise.all([
    db()
      .from("store_downloads")
      .select("id, created_at, product_id, file_id, key_id")
      .order("created_at", { ascending: false })
      .limit(2000),
    db()
      .from("store_files")
      .select("id, product_id, file_name, format, bytes, created_at")
      .order("created_at", { ascending: false })
      .limit(2000),
    db().from("store_requests").select("id, key_id").not("key_id", "is", null).limit(2000),
    db().from("store_external_downloads").select("id, product_id, link_id, created_at").order("created_at", { ascending: false }).limit(2000),
  ]);
  if (desc.error && faltaEsquema(desc.error))
    return { descargas: [], descargasExternas: [], archivos: [], clavesSolicitud: [] };
  ok(desc, "No se pudieron cargar las descargas.");
  ok(arch, "No se pudieron cargar los archivos.");
  ok(solic, "No se pudieron cargar los accesos.");
  if (external.error && !faltaEsquema(external.error)) ok(external, "No se pudieron cargar las aperturas externas.");
  return {
    descargasExternas: ((external.data ?? []) as Fila[]).map((x) => ({ id: x.id, fecha: x.created_at, productoId: x.product_id, enlaceId: x.link_id })),
    descargas: ((desc.data ?? []) as Fila[]).map((d) => ({
      id: d.id,
      fecha: d.created_at,
      productoId: d.product_id,
      archivoId: d.file_id,
      claveId: d.key_id,
    })),
    archivos: ((arch.data ?? []) as Fila[]).map((a) => ({
      id: a.id,
      productoId: a.product_id,
      nombre: a.file_name,
      formato: a.format,
      bytes: a.bytes,
      subido: a.created_at,
    })),
    clavesSolicitud: ((solic.data ?? []) as Fila[]).map((s) => ({
      solicitudId: s.id,
      claveId: s.key_id,
    })),
  };
}

export interface ExtraDatos {
  /** false mientras no se aplique docs/STORE-SCHEMA-GESTION-PARA-LOVABLE.sql */
  disponible: boolean;
  borrador: Ajustes;
  publicado: Ajustes;
  fichas: Record<string, FichaAmpliada>;
  registro: { id: string; accion: string; elemento: string; resultado: string; fecha: string }[];
  activaciones: { id: string; claveId: string; fecha: string }[];
}

export async function cargarExtra(): Promise<ExtraDatos> {
  const vacio: ExtraDatos = {
    disponible: false,
    borrador: leerAjustes({}),
    publicado: leerAjustes({}),
    fichas: {},
    registro: [],
    activaciones: [],
  };
  const aj = await db()
    .from("store_settings")
    .select("borrador, publicado")
    .eq("id", 1)
    .maybeSingle();
  if (aj.error) {
    if (faltaEsquema(aj.error)) return vacio;
    ok(aj, "No se pudieron cargar los ajustes.");
  }
  const [fichas, registro, activ] = await Promise.all([
    db().from("store_product_meta").select("*").limit(2000),
    db().from("store_admin_log").select("*").order("created_at", { ascending: false }).limit(300),
    db().from("store_activations").select("*").order("created_at", { ascending: false }).limit(500),
  ]);
  ok(fichas, "No se pudieron cargar las fichas.");
  ok(registro, "No se pudo cargar el registro.");
  ok(activ, "No se pudo cargar el historial.");
  return {
    disponible: true,
    borrador: leerAjustes(aj.data?.borrador),
    publicado: leerAjustes(aj.data?.publicado),
    fichas: Object.fromEntries(
      ((fichas.data ?? []) as Fila[]).map((f) => [
        f.product_id,
        {
          artista: f.artista,
          etiquetas: f.etiquetas,
          lanzamiento: f.lanzamiento,
          resumen: f.resumen,
          promo: f.promo,
        },
      ]),
    ),
    registro: ((registro.data ?? []) as Fila[]).map((r) => ({
      id: r.id,
      accion: r.accion,
      elemento: r.elemento,
      resultado: r.resultado,
      fecha: r.created_at,
    })),
    activaciones: ((activ.data ?? []) as Fila[]).map((a) => ({
      id: a.id,
      claveId: a.key_id,
      fecha: a.created_at,
    })),
  };
}

export async function guardarAjustes(valores: Ajustes, publicar: boolean): Promise<{ ok: true }> {
  const v = esquemaAjustes.parse(valores);
  ok(
    await db()
      .from("store_settings")
      .upsert({
        id: 1,
        borrador: v,
        ...(publicar ? { publicado: v } : {}),
        updated_at: new Date().toISOString(),
      }),
    "No se pudieron guardar los ajustes.",
  );
  return { ok: true };
}

export async function guardarFicha(productId: string, f: FichaAmpliada): Promise<{ ok: true }> {
  ok(
    await db()
      .from("store_product_meta")
      .upsert({ product_id: productId, ...f }),
    "No se pudo guardar la ficha.",
  );
  return { ok: true };
}

export async function marcarEnRevision(id: string): Promise<{ ok: true }> {
  const r = await db()
    .from("store_requests")
    .update({ status: "en_revision" })
    .eq("id", id)
    .eq("status", "pendiente")
    .select("id");
  ok(r, "No se pudo cambiar el estado. ¿Aplicaste la ampliación SQL?");
  if (!r.data?.length) throw new Error("La solicitud ya no está pendiente.");
  return { ok: true };
}

/** Comprueba en el almacén privado que cada archivo registrado exista. No devuelve rutas. */
export async function revisarAlmacen(): Promise<{ revisados: number; faltantes: string[] }> {
  const r = await db().from("store_files").select("id, storage_path").limit(1000);
  ok(r, "No se pudo revisar el almacén.");
  const filas = (r.data ?? []) as Fila[];
  const faltantes: string[] = [];
  for (let i = 0; i < filas.length; i += 10) {
    await Promise.all(
      filas.slice(i, i + 10).map(async (f) => {
        const s = await db().storage.from(BUCKET_PRIVADO).createSignedUrl(f.storage_path, 10);
        if (s.error || !s.data?.signedUrl) faltantes.push(f.id);
      }),
    );
  }
  return { revisados: filas.length, faltantes };
}

/** Cambios rápidos desde la lista: publicar, ocultar, archivar, destacar y ordenar. */
export async function ajustarProducto(d: {
  id: string;
  estado?: "borrador" | "publicado" | "archivado" | undefined;
  destacado?: boolean | undefined;
  orden?: number | undefined;
}): Promise<{ ok: true }> {
  const r = await db()
    .from("store_products")
    .select("kind, published_at")
    .eq("id", d.id)
    .maybeSingle();
  if (!r.data) throw new Error("No se encontró el producto.");
  const cambios: Record<string, unknown> = {};
  if (d.estado) {
    if (d.estado === "publicado") {
      // Mismas reglas que al guardar desde el formulario.
      const tipo = r.data.kind as string;
      if (tipo === "coleccion") {
        const c = await db()
          .from("store_collection_items")
          .select("product_id")
          .eq("collection_id", d.id);
        if (!c.data?.length)
          throw new Error("Una colección necesita al menos un producto para publicarse.");
      } else if (tipo === "pack" || tipo === "cancion") {
        const c = await db().from("store_files").select("id").eq("product_id", d.id);
        if (!c.data?.length)
          throw new Error("Sube al menos un archivo antes de publicar este producto.");
      }
      if (!r.data.published_at) cambios["published_at"] = new Date().toISOString();
    }
    cambios["status"] = d.estado;
  }
  if (d.destacado !== undefined) cambios["featured"] = d.destacado;
  if (d.orden !== undefined) cambios["sort_order"] = d.orden;
  if (Object.keys(cambios).length)
    ok(
      await db().from("store_products").update(cambios).eq("id", d.id),
      "No se pudo actualizar el producto.",
    );
  return { ok: true };
}

/** Copia la ficha como borrador. Los archivos e imágenes no se copian (cada ruta es de un solo producto). */
export async function duplicarProducto(id: string): Promise<{ id: string }> {
  const r = await db().from("store_products").select("*").eq("id", id).maybeSingle();
  if (!r.data) throw new Error("No se encontró el producto.");
  const p = r.data as Fila;
  const sufijo = crypto.randomUUID().slice(0, 4);
  const nuevo = await db()
    .from("store_products")
    .insert({
      slug: `${String(p.slug).slice(0, 70)}-${sufijo}`,
      title: `${String(p.title).slice(0, 150)} (copia)`,
      kind: p.kind,
      access: p.access,
      description: p.description,
      status: "borrador",
      featured: false,
      sort_order: p.sort_order,
    })
    .select("id")
    .single();
  ok(nuevo, "No se pudo duplicar el producto.");
  const copia = (nuevo.data as Fila).id as string;
  const req = await db()
    .from("store_gate_requirements")
    .select("network, action, target_url, sort_order")
    .eq("product_id", id);
  if (req.data?.length)
    ok(
      await db()
        .from("store_gate_requirements")
        .insert((req.data as Fila[]).map((x) => ({ ...x, product_id: copia }))),
      "Se duplicó sin los requisitos.",
    );
  const items = await db()
    .from("store_collection_items")
    .select("product_id, sort_order")
    .eq("collection_id", id);
  if (items.data?.length)
    ok(
      await db()
        .from("store_collection_items")
        .insert((items.data as Fila[]).map((x) => ({ ...x, collection_id: copia }))),
      "Se duplicó sin el contenido.",
    );
  return { id: copia };
}

/** Borra el producto y sus objetos almacenados. La base elimina en cascada archivos, solicitudes y descargas. */
export async function eliminarProducto(id: string): Promise<{ ok: true }> {
  const p = await db()
    .from("store_products")
    .select("cover_path, preview_path")
    .eq("id", id)
    .maybeSingle();
  if (!p.data) throw new Error("No se encontró el producto.");
  const arch = await db().from("store_files").select("storage_path").eq("product_id", id);
  ok(arch, "No se pudieron leer sus archivos.");
  // Primero la fila: si falla, no se pierde ningún archivo.
  ok(await db().from("store_products").delete().eq("id", id), "No se pudo eliminar el producto.");
  const privados = ((arch.data ?? []) as Fila[]).map((a) => a.storage_path as string);
  const publicos = [p.data.cover_path, p.data.preview_path].filter(Boolean) as string[];
  if (privados.length) await db().storage.from(BUCKET_PRIVADO).remove(privados);
  if (publicos.length) await db().storage.from(BUCKET_PUBLICO).remove(publicos);
  return { ok: true };
}

export async function crearLote(d: {
  cantidad: number;
  productIds: string[];
  etiqueta: string;
  venceEn: string | null;
  maxUsos: number | null;
}): Promise<{ codigos: string[] }> {
  const { cantidad, ...base } = d;
  const codigos: string[] = [];
  for (let i = 0; i < cantidad; i++) {
    try {
      codigos.push((await crearClave(base)).codigo);
    } catch (e) {
      // Las ya creadas se entregan: no se pueden volver a ver.
      if (!codigos.length) throw e;
      break;
    }
  }
  return { codigos };
}

export async function reactivarClave(id: string): Promise<{ ok: true }> {
  ok(
    await db().from("store_keys").update({ status: "activa", revoked_at: null }).eq("id", id),
    "No se pudo reactivar la clave.",
  );
  return { ok: true };
}
