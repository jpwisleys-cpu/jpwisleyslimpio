import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "./admin-middleware";
import { ESTADOS_MENSAJE, ESTADOS_PROPUESTA } from "./admin-tipos";

export const adminYo = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async ({ context }) => ({ ok: true as const, email: context.adminEmail }));

export const adminAnalitica = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ dias: z.number().int().min(1).max(365) }).parse(d))
  .handler(async ({ data }) => (await import("./admin-datos.server")).cargarAnalitica(data.dias));

export const adminListar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ tipo: z.enum(["mensajes", "propuestas"]) }).parse(d))
  .handler(async ({ data }) => {
    const m = await import("./admin-datos.server");
    return data.tipo === "mensajes"
      ? { tipo: "mensajes" as const, items: await m.listarMensajes() }
      : { tipo: "propuestas" as const, items: await m.listarPropuestas() };
  });

export const adminActualizar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        tipo: z.enum(["mensajes", "propuestas"]),
        id: z.string().uuid(),
        estado: z.string().max(20).optional(),
        notas: z.string().max(4000).optional(),
        monto: z.number().min(0).max(1e10).nullable().optional(),
      })
      .superRefine((v, ctx) => {
        const validos: readonly string[] =
          v.tipo === "mensajes" ? ESTADOS_MENSAJE : ESTADOS_PROPUESTA;
        if (v.estado !== undefined && !validos.includes(v.estado))
          ctx.addIssue({ code: "custom", message: "Estado inválido" });
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-datos.server")).actualizarLead(data));

export const adminClientes = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => (await import("./admin-datos.server")).listarClientes());

export const adminNotificaciones = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => (await import("./admin-datos.server")).listarNotificaciones());

export const adminMarcarNotificaciones = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({ ids: z.array(z.string().uuid()).max(200).optional() }).parse(d),
  )
  .handler(async ({ data }) =>
    (await import("./admin-datos.server")).marcarNotificaciones(data.ids),
  );

/* Operaciones del centro de gestión: todas quedan protegidas por el middleware existente. */
const adminResource = z.enum([
  "site_content",
  "social_link",
  "service",
  "tariff",
  "contract_template",
  "contract",
  "booking",
  "event",
  "incident",
  "rider_item",
  "artist_goal",
  "growth_metric",
  "music_release",
  "report_note",
]);
const adminUuid = z.string().uuid();
const adminControlSchema = z.object({
  resource: adminResource,
  title: z.string().trim().min(1).max(240),
  status: z.string().min(1).max(40).default("active"),
  client_id: adminUuid.nullable().optional(),
  related_id: adminUuid.nullable().optional(),
  event_date: z.string().datetime().nullable().optional(),
  amount: z.number().min(0).max(1e12).nullable().optional(),
  currency: z.string().length(3).default("COP"),
  is_public: z.boolean().default(false),
  payload: z.record(z.string(), z.unknown()).default({}),
});
export const adminControlListar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ resource: adminResource }).parse(d))
  .handler(async ({ data }) =>
    (await import("./admin-control.server")).listarControl(data.resource),
  );
export const adminControlCrear = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => adminControlSchema.parse(d))
  .handler(async ({ data }) => (await import("./admin-control.server")).crearControl(data));
export const adminControlActualizar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: adminUuid,
        title: z.string().min(1).max(240).optional(),
        status: z.string().max(40).optional(),
        client_id: adminUuid.nullable().optional(),
        related_id: adminUuid.nullable().optional(),
        event_date: z.string().datetime().nullable().optional(),
        amount: z.number().min(0).nullable().optional(),
        is_public: z.boolean().optional(),
        payload: z.record(z.string(), z.unknown()).optional(),
        archived: z.boolean().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-control.server")).actualizarControl(data));
export const adminControlHistorial = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ recordId: adminUuid }).parse(d))
  .handler(async ({ data }) =>
    (await import("./admin-control.server")).historialControl(data.recordId),
  );
export const adminMovimientosListar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z.object({ booking_id: adminUuid.optional() }).default({}).parse(d),
  )
  .handler(async ({ data }) =>
    (await import("./admin-control.server")).listarMovimientos(data.booking_id),
  );
export const adminMovimientoCrear = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        movement_type: z.enum([
          "deposit_received",
          "balance_received",
          "expense",
          "adjustment",
          "adjustment_credit",
          "adjustment_debit",
        ]),
        amount: z.number().positive().max(1e12),
        currency: z.string().length(3).default("COP"),
        notes: z.string().max(4000).optional(),
        reference: z.string().max(240).optional(),
        evidence_url: z.string().url().optional(),
        occurred_at: z.string().datetime().optional(),
        booking_id: adminUuid.nullable().optional(),
        client_id: adminUuid.nullable().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-control.server")).crearMovimiento(data));
export const adminResolverIncidencia = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        bookingId: adminUuid,
        action: z.enum(["cancel", "reschedule", "postpone"]),
        responsible: z.enum(["artist", "client", "mutual", "external", "undetermined"]),
        reason: z.string().trim().min(3).max(4000),
        resolution: z.string().max(4000).optional(),
        newEventDate: z.string().datetime().optional(),
        evidenceUrl: z.string().url().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-control.server")).resolverIncidencia(data));
export const adminRegistrarReembolso = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        bookingId: adminUuid,
        amount: z.number().positive(),
        reference: z.string().min(1).max(240),
        evidenceUrl: z.string().url(),
        notes: z.string().max(4000).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-control.server")).registrarReembolso(data));
export const adminRetenerAnticipo = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        bookingId: adminUuid,
        amount: z.number().positive(),
        reference: z.string().min(1).max(240),
        notes: z.string().min(3).max(4000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-control.server")).retenerAnticipo(data));
export const adminCRMListar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .handler(async () => (await import("./admin-control.server")).listarCRM());
export const adminCRMCrear = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        full_name: z.string().trim().min(2).max(180),
        company: z.string().max(180).optional(),
        phone: z.string().max(40).optional(),
        whatsapp: z.string().max(40).optional(),
        email: z.string().email().optional().or(z.literal("")),
        city: z.string().max(120).optional(),
        country: z.string().max(100).optional(),
        client_type: z.enum([
          "empresario",
          "discoteca",
          "promotor",
          "organizador",
          "empresa",
          "particular",
          "artista",
          "otro",
        ]),
        source: z.enum([
          "pagina_web",
          "instagram",
          "whatsapp",
          "tiktok",
          "facebook",
          "referido",
          "amistad",
          "contacto_personal",
          "empresario",
          "cliente_anterior",
          "llamada",
          "presencial",
          "otro",
        ]),
        custom_source: z.string().max(120).optional(),
        status: z.enum([
          "nuevo_contacto",
          "cliente_potencial",
          "en_negociacion",
          "contratacion_confirmada",
          "anticipo_pendiente",
          "anticipo_recibido",
          "evento_realizado",
          "pago_pendiente",
          "cliente_cancelado",
          "cliente_recurrente",
        ]),
        notes: z.string().max(4000).optional(),
      })
      .refine((v) => !!(v.phone || v.whatsapp || v.email), {
        message: "Indica teléfono, WhatsApp o correo.",
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-control.server")).crearCliente(data));
export const adminCRMInteraccion = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) =>
    z
      .object({
        clientId: adminUuid,
        channel: z.string().min(1).max(80),
        summary: z.string().trim().min(1).max(4000),
      })
      .parse(d),
  )
  .handler(async ({ data }) => (await import("./admin-control.server")).agregarInteraccion(data));
export const adminCRMFusionar = createServerFn({ method: "POST" })
  .middleware([requireAdmin])
  .inputValidator((d: unknown) => z.object({ keepId: adminUuid, mergeId: adminUuid }).parse(d))
  .handler(async ({ data }) => (await import("./admin-control.server")).fusionarClientes(data));
