import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const uuid = z.string().uuid();

export const storeCatalogo = createServerFn({ method: "POST" }).handler(async () =>
  (await import("./store.server")).catalogoPublico(),
);

export const storeSolicitar = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        productoId: uuid,
        nombre: z.string().trim().min(2, "Escribe tu nombre.").max(120),
        contacto: z.string().trim().min(3, "Indica un WhatsApp o correo de contacto.").max(160),
        mensaje: z.string().max(1000).default(""),
        evidencia: z
          .array(z.object({ requisitoId: uuid, usuario: z.string().max(80) }))
          .max(12)
          .default([]),
        trap: z.string().max(0).default(""),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { trap: _trap, ...resto } = data;
    return (await import("./store.server")).solicitarAcceso(resto);
  });

export const storeActivarClave = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ codigo: z.string().trim().min(6).max(40) }).parse(d))
  .handler(async ({ data }) => (await import("./store.server")).activarClave(data.codigo));

export const storeBiblioteca = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ tokens: z.array(z.string().max(200)).max(10) }).parse(d))
  .handler(async ({ data }) => (await import("./store.server")).cargarBiblioteca(data.tokens));

export const storeDescargarConClave = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ token: z.string().max(200), archivoId: uuid }).parse(d),
  )
  .handler(async ({ data }) =>
    (await import("./store.server")).descargarConClave(data.token, data.archivoId),
  );

export const storeDescargarLibre = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ archivoId: uuid }).parse(d))
  .handler(async ({ data }) => (await import("./store.server")).descargarLibre(data.archivoId));

export const storeArchivosLibres = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ productoId: uuid }).parse(d))
  .handler(async ({ data }) => (await import("./store.server")).archivosLibres(data.productoId));

export const storeEnlacesLibres = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ productId: uuid }).parse(d))
  .handler(async ({ data }) => (await import("./store.server")).enlacesProductoLibre(data.productId));

export const storeRegistrarClickEnlace = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ productId: uuid, linkId: uuid, tokens: z.array(z.string().max(200)).max(10).default([]) }).parse(d))
  .handler(async ({ data }) => (await import("./store.server")).registrarClickEnlace(data.productId, data.linkId, data.tokens));
