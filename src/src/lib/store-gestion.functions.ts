import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "./admin-middleware";
import { ESTADOS_PRODUCTO } from "./store-tipos";
import { esquemaAjustes } from "./store-ajustes";
import { registrar } from "./store-registro";

const uuid = z.string().uuid();
const porId = (d: unknown) => z.object({ id: uuid }).parse(d);

export const adminStoreGestion = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => (await import("./store-gestion.server")).cargarGestion());

export const adminStoreRevisarAlmacen = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => (await import("./store-gestion.server")).revisarAlmacen());

export const adminStoreAjustarProducto = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: uuid,
        estado: z.enum(ESTADOS_PRODUCTO).optional(),
        destacado: z.boolean().optional(),
        orden: z.number().int().min(-9999).max(9999).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Cambiar estado, destacado u orden", data.id, async () =>
      (await import("./store-gestion.server")).ajustarProducto(data),
    ),
  );

export const adminStoreDuplicarProducto = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(porId)
  .handler(async ({ data }) =>
    registrar("Duplicar producto", data.id, async () =>
      (await import("./store-gestion.server")).duplicarProducto(data.id),
    ),
  );

export const adminStoreEliminarProducto = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(porId)
  .handler(async ({ data }) =>
    registrar("Eliminar producto", data.id, async () =>
      (await import("./store-gestion.server")).eliminarProducto(data.id),
    ),
  );

export const adminStoreCrearLote = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        cantidad: z.number().int().min(1).max(100),
        productIds: z.array(uuid).min(1, "Elige al menos un producto.").max(50),
        etiqueta: z.string().max(120).default(""),
        venceEn: z.string().datetime().nullable().default(null),
        maxUsos: z.number().int().min(1).max(100000).nullable().default(null),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Generar lote de claves", `${data.cantidad} claves`, async () =>
      (await import("./store-gestion.server")).crearLote(data),
    ),
  );

export const adminStoreReactivarClave = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(porId)
  .handler(async ({ data }) =>
    registrar("Reactivar clave", data.id, async () =>
      (await import("./store-gestion.server")).reactivarClave(data.id),
    ),
  );

export const adminStoreExtra = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => (await import("./store-gestion.server")).cargarExtra());

export const adminStoreGuardarAjustes = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({ valores: esquemaAjustes, publicar: z.boolean() }).parse(d),
  )
  .handler(async ({ data }) =>
    registrar(
      data.publicar ? "Publicar contenido de la tienda" : "Guardar borrador de la tienda",
      "tienda",
      async () =>
        (await import("./store-gestion.server")).guardarAjustes(data.valores, data.publicar),
    ),
  );

export const adminStoreGuardarFicha = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: uuid,
        ficha: z.object({
          artista: z.string().max(120),
          etiquetas: z.string().max(300),
          lanzamiento: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .nullable(),
          resumen: z.string().max(220),
          promo: z.string().max(40),
        }),
      })
      .parse(d),
  )
  .handler(async ({ data }) =>
    registrar("Guardar ficha ampliada", data.id, async () =>
      (await import("./store-gestion.server")).guardarFicha(data.id, data.ficha),
    ),
  );

export const adminStoreEnRevision = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator(porId)
  .handler(async ({ data }) =>
    registrar("Poner solicitud en revisión", data.id, async () =>
      (await import("./store-gestion.server")).marcarEnRevision(data.id),
    ),
  );
