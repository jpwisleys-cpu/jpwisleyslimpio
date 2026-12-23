/* eslint-disable @typescript-eslint/no-explicit-any */
import { db } from "./admin-servidor.server";
import { BUCKET_PRIVADO } from "./store.server";

type Row = any;
const DEFAULTS = {
  limits: { cover: 8 * 1024 * 1024, preview: 30 * 1024 * 1024, audio: 200 * 1024 * 1024, archive: 200 * 1024 * 1024, other: 100 * 1024 * 1024, maxFilesPerProduct: 100 },
  allowed_extensions: { cover: ["jpg", "jpeg", "png", "webp"], preview: ["mp3", "m4a", "wav", "ogg"], audio: ["mp3", "wav", "flac", "aif", "aiff", "m4a", "ogg"], archive: ["zip", "rar", "7z"], other: ["pdf", "mp4", "mov"] },
};
const fail = (r: { error: { message: string } | null }, message: string) => { if (r.error) { console.error("[store-distribution]", r.error.message); throw new Error(message); } };
const safeUrl = (raw: string) => {
  let u: URL;
  try { u = new URL(raw); } catch { throw new Error("Introduce una URL válida."); }
  if (u.protocol !== "https:" || u.username || u.password) throw new Error("Solo se admiten enlaces HTTPS públicos, sin credenciales incrustadas.");
  const host = u.hostname.toLowerCase();
  if (["localhost", "127.0.0.1", "0.0.0.0", "::1"].includes(host) || host.endsWith(".local")) throw new Error("El dominio no está permitido.");
  return u.toString();
};
export async function getDistributionSettings() {
  const r = await db().from("store_distribution_settings").select("limits, allowed_extensions").eq("id", 1).maybeSingle();
  if (r.error) { if (/does not exist|schema cache/i.test(r.error.message)) return { ...DEFAULTS, configured: false }; fail(r, "No se pudo cargar la configuración de distribución."); }
  const row = (r.data ?? {}) as Row;
  return { limits: { ...DEFAULTS.limits, ...(row.limits ?? {}) }, allowed_extensions: { ...DEFAULTS.allowed_extensions, ...(row.allowed_extensions ?? {}) }, configured: !!r.data };
}
export async function saveDistributionSettings(input: { limits: Record<string, number>; allowedExtensions: Record<string, string[]> }) {
  const keys = ["cover", "preview", "audio", "archive", "other", "maxFilesPerProduct"];
  const limits: Record<string, number> = {};
  for (const key of keys) {
    const n = input.limits[key];
    if (!Number.isSafeInteger(n) || n < 1 || n > (key === "maxFilesPerProduct" ? 500 : key === "cover" || key === "preview" ? 30 * 1024 * 1024 : 200 * 1024 * 1024)) throw new Error(`Límite no válido: ${key}.`);
    limits[key] = n;
  }
  const allowed_extensions: Record<string, string[]> = {};
  for (const key of ["cover", "preview", "audio", "archive", "other"]) {
    const values = input.allowedExtensions[key] ?? [];
    if (!values.length || values.length > 30 || values.some((x) => !/^[a-z0-9]{2,8}$/.test(x))) throw new Error(`Extensiones no válidas: ${key}.`);
    allowed_extensions[key] = [...new Set(values)];
  }
  fail(await db().from("store_distribution_settings").upsert({ id: 1, limits, allowed_extensions, updated_at: new Date().toISOString() }), "No se pudo guardar la configuración.");
  return { ok: true as const };
}
export async function listExternalLinks(productId: string) {
  const r = await db().from("store_external_links").select("id,product_id,label,url,provider,delivery_mode,access_scope,active,sort_order,created_at").eq("product_id", productId).order("sort_order");
  fail(r, "No se pudieron cargar los enlaces externos.");
  return (r.data ?? []) as Row[];
}
export async function saveExternalLink(input: { id?: string; productId: string; label: string; url: string; provider: string; deliveryMode: string; accessScope: string; active: boolean; sortOrder: number }) {
  const url = safeUrl(input.url);
  if (input.provider === "google_drive" && !new URL(url).hostname.endsWith("google.com") && !new URL(url).hostname.endsWith("googleusercontent.com")) throw new Error("La URL no parece pertenecer a Google Drive.");
  if (input.provider === "dropbox" && !new URL(url).hostname.endsWith("dropbox.com") && !new URL(url).hostname.endsWith("dropboxusercontent.com")) throw new Error("La URL no parece pertenecer a Dropbox.");
  const product = await db().from("store_products").select("id").eq("id", input.productId).maybeSingle();
  if (!product.data) throw new Error("No se encontró el producto.");
  const row = { product_id: input.productId, label: input.label.trim(), url, provider: input.provider, delivery_mode: input.deliveryMode, access_scope: input.accessScope, active: input.active, sort_order: input.sortOrder };
  if (input.id) fail(await db().from("store_external_links").update(row).eq("id", input.id).eq("product_id", input.productId), "No se pudo actualizar el enlace.");
  else fail(await db().from("store_external_links").insert(row), "No se pudo agregar el enlace.");
  return { ok: true as const };
}
export async function deleteExternalLink(id: string) {
  fail(await db().from("store_external_links").delete().eq("id", id), "No se pudo eliminar el enlace.");
  return { ok: true as const };
}
export async function authorizedExternalLinks(productId: string, keyId: string | null) {
  const product = await db().from("store_products").select("id,access,status").eq("id", productId).eq("status", "publicado").maybeSingle();
  if (!product.data) return [];
  if (product.data.access === "exclusivo" && !keyId) return [];
  if (keyId) {
    const allowed = await db().from("store_key_products").select("product_id").eq("key_id", keyId).eq("product_id", productId).maybeSingle();
    if (!allowed.data) {
      const parent = await db().from("store_collection_items").select("collection_id").eq("product_id", productId);
      const ids = (parent.data ?? []).map((x: Row) => x.collection_id);
      const keyCollection = ids.length ? await db().from("store_key_products").select("product_id").eq("key_id", keyId).in("product_id", ids).maybeSingle() : { data: null };
      if (!keyCollection.data) return [];
    }
  } else if (product.data.access !== "gratuito") return [];
  const r = await db().from("store_external_links").select("id,label,url,provider,delivery_mode,access_scope,sort_order").eq("product_id", productId).eq("active", true).order("sort_order");
  if (r.error && /does not exist|schema cache/i.test(r.error.message)) return [];
  fail(r, "No se pudieron cargar los enlaces de distribución.");
  return (r.data ?? []).filter((x: Row) => x.access_scope !== "exclusive" || !!keyId).map((x: Row) => ({ id: x.id, nombre: x.label, url: x.url, proveedor: x.provider, modo: x.delivery_mode }));
}
export async function countProductFiles(productId: string) {
  const r = await db().from("store_files").select("id", { count: "exact", head: true }).eq("product_id", productId);
  fail(r, "No se pudo comprobar el número de archivos.");
  return r.count ?? 0;
}
export async function validateConfiguredUpload(input: { productId: string; type: "cover" | "preview" | "audio" | "archive" | "other"; fileName: string; bytes: number | null }) {
  const settings = await getDistributionSettings();
  const ext = input.fileName.split(".").pop()?.toLowerCase() ?? "";
  if (!(settings.allowed_extensions as any)[input.type]?.includes(ext)) throw new Error(`Formato .${ext} no permitido para esta categoría.`);
  if (input.bytes != null && input.bytes > (settings.limits as any)[input.type]) throw new Error(`El archivo supera el límite configurado (${settings.limits[input.type]} bytes).`);
  if (input.type === "audio" || input.type === "archive" || input.type === "other") {
    const count = await countProductFiles(input.productId);
    if (count >= settings.limits.maxFilesPerProduct) throw new Error("El producto alcanzó el máximo de archivos configurado.");
  }
  return settings;
}
export async function signedPrivateUrl(path: string, name: string) {
  const r = await db().storage.from(BUCKET_PRIVADO).createSignedUrl(path, 60, { download: name });
  if (r.error || !r.data?.signedUrl) throw new Error("No se pudo preparar la descarga privada.");
  return r.data.signedUrl;
}

export async function listProductMedia(productId: string) {
  const r = await db().from("store_media_assets").select("id,product_id,file_name,media_role,bytes,sort_order,storage_path").eq("product_id", productId).order("sort_order");
  fail(r, "No se pudieron cargar las imágenes del producto.");
  const { urlPublica } = await import("./store.server");
  return (r.data ?? []).map((x: Row) => ({ id: x.id, nombre: x.file_name, rol: x.media_role, bytes: x.bytes, orden: x.sort_order, url: urlPublica(x.storage_path) }));
}
export async function createProductMediaUpload(productId: string, fileName: string) {
  const product = await db().from("store_products").select("id").eq("id", productId).maybeSingle();
  if (!product.data) throw new Error("Guarda el producto antes de subir imágenes.");
  await validateConfiguredUpload({ productId, type: "cover", fileName, bytes: null });
  const { BUCKET_PUBLICO } = await import("./store.server");
  const safe = fileName.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9._-]+/g, "-").slice(-80);
  const path = `${productId}/galeria/${crypto.randomUUID().slice(0, 8)}-${safe}`;
  const r = await db().storage.from(BUCKET_PUBLICO).createSignedUploadUrl(path);
  if (r.error || !r.data) throw new Error("No se pudo preparar la subida de imagen.");
  return { bucket: BUCKET_PUBLICO, path: r.data.path, token: r.data.token };
}
export async function confirmProductMediaUpload(input: { productId: string; path: string; fileName: string; bytes: number; mimeType: string }) {
  if (!input.path.startsWith(`${input.productId}/galeria/`)) throw new Error("Ruta de imagen no válida.");
  const { BUCKET_PUBLICO } = await import("./store.server");
  try { await validateConfiguredUpload({ productId: input.productId, type: "cover", fileName: input.fileName, bytes: input.bytes }); }
  catch (error) { await db().storage.from(BUCKET_PUBLICO).remove([input.path]); throw error; }
  const exists = await db().storage.from(BUCKET_PUBLICO).createSignedUrl(input.path, 10);
  if (exists.error || !exists.data?.signedUrl) throw new Error("La subida de imagen no se completó.");
  const last = await db().from("store_media_assets").select("sort_order").eq("product_id", input.productId).order("sort_order", { ascending: false }).limit(1);
  const sortOrder = ((last.data?.[0]?.sort_order as number | undefined) ?? -1) + 1;
  fail(await db().from("store_media_assets").insert({ product_id: input.productId, storage_path: input.path, file_name: input.fileName.slice(0, 200), media_role: "gallery", mime_type: input.mimeType.slice(0, 100), bytes: input.bytes, sort_order: sortOrder }), "No se pudo registrar la imagen.");
  return { ok: true as const };
}
export async function deleteProductMedia(id: string) {
  const r = await db().from("store_media_assets").select("storage_path").eq("id", id).maybeSingle();
  if (!r.data) throw new Error("No se encontró la imagen.");
  const { BUCKET_PUBLICO } = await import("./store.server");
  await db().storage.from(BUCKET_PUBLICO).remove([r.data.storage_path]);
  fail(await db().from("store_media_assets").delete().eq("id", id), "No se pudo eliminar la imagen.");
  return { ok: true as const };
}
