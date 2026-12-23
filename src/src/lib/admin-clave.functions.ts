import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { ESTADOS, TABLAS } from "./solicitudes";

const token = z.string().min(10).max(400);
const tabla = z.enum(TABLAS);
const id = z.string().uuid();

type Motivo = "clave" | "bloqueado" | "no-configurado";

async function ipCliente(): Promise<string> {
  const { getRequestHeader } = await import("@tanstack/react-start/server");
  return (
    getRequestHeader("cf-connecting-ip") ??
    getRequestHeader("x-forwarded-for") ??
    "desconocida"
  )
    .split(",")[0]!
    .trim();
}

/** Entrar con la llave maestra. Devuelve un token de sesión de 8 horas. */
export const adminEntrar = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ clave: z.string().min(1).max(200) }).parse(d))
  .handler(
    async ({
      data,
    }): Promise<{ ok: true; token: string; expira: number } | { ok: false; motivo: Motivo }> => {
      const a = await import("./admin.server");
      if (!a.adminConfigurado()) return { ok: false, motivo: "no-configurado" };
      const ip = await ipCliente();
      if (a.bloqueado(ip)) return { ok: false, motivo: "bloqueado" };
      if (!(await a.claveCorrecta(data.clave))) {
        a.registrarFallo(ip);
        return { ok: false, motivo: "clave" };
      }
      a.limpiarFallos(ip);
      return { ok: true, ...(await a.emitirToken()) };
    },
  );

const sinSesion = { ok: false as const, motivo: "sesion" as const };

export const adminListar = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token }).parse(d))
  .handler(async ({ data }) => {
    const a = await import("./admin.server");
    if (!(await a.tokenValido(data.token))) return sinSesion;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { proveedorWhatsapp } = await import("./whatsapp.server");
    const [contratos, contactos] = await Promise.all([
      supabaseAdmin
        .from("contract_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      supabaseAdmin
        .from("contact_submissions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
    ]);
    if (contratos.error || contactos.error) return { ok: false as const, motivo: "error" as const };
    return {
      ok: true as const,
      contratos: contratos.data,
      contactos: contactos.data,
      whatsappAuto: proveedorWhatsapp(),
    };
  });

export const adminCambiarEstado = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token, tabla, id, estado: z.enum(ESTADOS) }).parse(d))
  .handler(async ({ data }) => {
    const a = await import("./admin.server");
    if (!(await a.tokenValido(data.token))) return sinSesion;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from(data.tabla)
      .update({ status: data.estado })
      .eq("id", data.id);
    return error ? { ok: false as const, motivo: "error" as const } : { ok: true as const };
  });

export const adminEliminar = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token, tabla, id }).parse(d))
  .handler(async ({ data }) => {
    const a = await import("./admin.server");
    if (!(await a.tokenValido(data.token))) return sinSesion;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from(data.tabla).delete().eq("id", data.id);
    return error ? { ok: false as const, motivo: "error" as const } : { ok: true as const };
  });

/** Reenvía a tu WhatsApp una solicitud cuyo aviso automático no salió. */
export const adminReenviar = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ token, tabla, id }).parse(d))
  .handler(async ({ data }) => {
    const a = await import("./admin.server");
    if (!(await a.tokenValido(data.token))) return sinSesion;
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { enviarWhatsappDueno } = await import("./whatsapp.server");
    const { construirMensajeContrato, construirMensajeContacto } = await import("./mensajes");

    let texto: string;
    if (data.tabla === "contract_requests") {
      const { data: f } = await supabaseAdmin
        .from("contract_requests")
        .select("*")
        .eq("id", data.id)
        .single();
      if (!f) return { ok: false as const, motivo: "error" as const };
      texto = construirMensajeContrato({
        nombre: f.name,
        empresa: f.company,
        whatsapp: f.whatsapp,
        tipo: f.event_type,
        pais: f.country,
        departamento: f.department,
        ciudad: f.city,
        lugar: f.venue,
        direccion: f.address,
        fecha: f.event_date,
        hora: f.start_time,
        duracion: f.duration,
      });
    } else {
      const { data: f } = await supabaseAdmin
        .from("contact_submissions")
        .select("*")
        .eq("id", data.id)
        .single();
      if (!f) return { ok: false as const, motivo: "error" as const };
      texto = construirMensajeContacto({
        nombre: f.name,
        whatsapp: f.whatsapp ?? "",
        fecha: f.created_at,
      });
    }
    const envio = await enviarWhatsappDueno(texto);
    if (!envio.enviado)
      return { ok: false as const, motivo: "whatsapp" as const, detalle: envio.error ?? "" };
    await supabaseAdmin.from(data.tabla).update({ whatsapp_sent: true }).eq("id", data.id);
    return { ok: true as const };
  });
