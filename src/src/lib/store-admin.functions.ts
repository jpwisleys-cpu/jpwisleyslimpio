import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "./admin-middleware";
import { registrar } from "./store-registro";
import { ACCESOS, ACCIONES, ESTADOS_PRODUCTO, REDES, TIPOS_PRODUCTO } from "./store-tipos";

const uuid = z.string().uuid();
const medio = z.enum(["portada", "preview", "archivo"]);

export const adminStoreListar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => (await import("./store-admin.server")).listarAdmin());

export const adminStoreGuardarProducto = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: uuid.optional(),
        slug: z
          .string()
          .trim()
          .regex(/^[a-z0-9-]{2,80}$/, "El enlace solo admite minúsculas, números y guiones (2 a 80)."),
        titulo: z.string().trim().min(2, "Escribe un título.").max(160),
        tipo: z.enum(TIPOS_PRODUCTO),
        acceso: z.enum(ACCESOS),
        descripcion: z.string().max(4000).default(""),
        estado: z.enum(ESTADOS_PRODUCTO),
        destacado: z.boolean().default(false),
        orden: z.number().int().min(-9999).max(9999).default(0),
        requisitos: z
          .array(
            z.object({
              red: z.enum(REDES),
              accion: z.enum(ACCIONES),
              url: z.string().trim().url("Cada requisito necesita un enlace válido.").startsWith("https://", "El enlace debe empezar por https://"),
            }),
          )
          .max(8)
          .default([]),
        items: z.array(uuid).max(100).default([]),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Guardar producto", data.slug, async () => (await import("./store-admin.server")).guardarProducto(data)),
  );

export const adminStoreUrlSubida = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({ productoId: uuid, tipo: medio, nombre: z.string().min(3).max(200) }).parse(d),
  )
  .handler(async ({ data }) => (await import("./store-admin.server")).urlSubida(data));

export const adminStoreConfirmarSubida = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        productoId: uuid,
        tipo: medio,
        path: z.string().min(5).max(400),
        nombre: z.string().min(3).max(200),
        bytes: z.number().int().min(0).nullable(),
        sha256: z.string().regex(/^[0-9a-f]{64}$/).nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Subir archivo o imagen", "producto", async () => (await import("./store-admin.server")).confirmarSubida(data)),
  );

export const adminStoreQuitarMedio = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({ productoId: uuid, tipo: z.enum(["portada", "preview"]) }).parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Quitar portada o adelanto", "producto", async () => (await import("./store-admin.server")).quitarMedio(data)),
  );

export const adminStoreQuitarArchivo = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ archivoId: uuid }).parse(d))
  .handler(async ({ data }) =>
    registrar("Eliminar archivo", data.archivoId, async () => (await import("./store-admin.server")).quitarArchivo(data.archivoId)),
  );

export const adminStoreResolverSolicitud = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: uuid,
        decision: z.enum(["aprobada", "rechazada"]),
        nota: z.string().max(1000).default(""),
        diasVigencia: z.number().int().min(1).max(3650).nullable().default(null),
        maxUsos: z.number().int().min(1).max(100000).nullable().default(null),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Resolver solicitud", data.id, async () => (await import("./store-admin.server")).resolverSolicitud(data)),
  );

export const adminStoreCrearClave = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        productIds: z.array(uuid).min(1, "Elige al menos un producto.").max(50),
        etiqueta: z.string().max(120).default(""),
        venceEn: z.string().datetime().nullable().default(null),
        maxUsos: z.number().int().min(1).max(100000).nullable().default(null),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Generar clave", "1 clave", async () => (await import("./store-admin.server")).crearClave(data)),
  );

export const adminStoreRevocarClave = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data }) =>
    registrar("Revocar clave", data.id, async () => (await import("./store-admin.server")).revocarClave(data.id)),
  );

// Gestión híbrida de distribución. Todas las operaciones quedan protegidas por requireAdmin.
export const adminStoreEnlacesListar = createServerFn({ method: "POST" })
  .middleware([requireAdmin]).inputValidator((d: unknown) => z.object({ productId: uuid }).parse(d))
  .handler(async ({ data }) => (await import("./store-distribution.server")).listExternalLinks(data.productId));
export const adminStoreEnlaceGuardar = createServerFn({ method: "POST" })
  .middleware([requireAdmin]).inputValidator((d: unknown) => z.object({ id: uuid.optional(), productId: uuid, label: z.string().trim().min(2).max(160), url: z.string().url().max(2000), provider: z.enum(["google_drive","dropbox","onedrive","mega","directo","otro"]), deliveryMode: z.enum(["page","direct"]), accessScope: z.enum(["product","exclusive"]), active: z.boolean(), sortOrder: z.number().int().min(-9999).max(9999) }).parse(d))
  .handler(async ({ data }) => registrar("Guardar enlace externo", data.label, async () => (await import("./store-distribution.server")).saveExternalLink(data)));
export const adminStoreEnlaceEliminar = createServerFn({ method: "POST" })
  .middleware([requireAdmin]).inputValidator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data }) => registrar("Eliminar enlace externo", data.id, async () => (await import("./store-distribution.server")).deleteExternalLink(data.id)));
export const adminStoreDistribucionConfig = createServerFn({ method: "POST" })
  .middleware([requireAdmin]).handler(async () => (await import("./store-distribution.server")).getDistributionSettings());
export const adminStoreDistribucionGuardar = createServerFn({ method: "POST" })
  .middleware([requireAdmin]).inputValidator((d: unknown) => z.object({ limits: z.record(z.string(), z.number()), allowedExtensions: z.record(z.string(), z.array(z.string())) }).parse(d))
  .handler(async ({ data }) => registrar("Guardar límites de distribución", "Configuración", async () => (await import("./store-distribution.server")).saveDistributionSettings(data)));

export const adminStoreMediaListar = createServerFn({ method: "POST" }).middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ productId: uuid }).parse(d))
  .handler(async ({ data }) => (await import("./store-distribution.server")).listProductMedia(data.productId));
export const adminStoreMediaUrlSubida = createServerFn({ method: "POST" }).middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ productId: uuid, fileName: z.string().min(1).max(200) }).parse(d))
  .handler(async ({ data }) => (await import("./store-distribution.server")).createProductMediaUpload(data.productId, data.fileName));
export const adminStoreMediaConfirmar = createServerFn({ method: "POST" }).middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ productId: uuid, path: z.string().min(5).max(400), fileName: z.string().min(1).max(200), bytes: z.number().int().min(0), mimeType: z.string().max(100) }).parse(d))
  .handler(async ({ data }) => registrar("Subir imagen adicional", data.fileName, async () => (await import("./store-distribution.server")).confirmProductMediaUpload(data)));
export const adminStoreMediaEliminar = createServerFn({ method: "POST" }).middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ id: uuid }).parse(d))
  .handler(async ({ data }) => registrar("Eliminar imagen adicional", data.id, async () => (await import("./store-distribution.server")).deleteProductMedia(data.id)));
