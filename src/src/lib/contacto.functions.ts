import { createServerFn } from "@tanstack/react-start";
import { contactoSchema } from "./contacto-schema";

export const guardarContacto = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => contactoSchema.parse(data))
  .handler(async ({ data }) => {
    if (data.trap) return { ok: false as const, motivo: "validacion" as const };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { enviarWhatsappDueno } = await import("./whatsapp.server");
    const { construirMensajeContacto } = await import("./mensajes");
    const { insertarConOrigen, crearNotificacion } = await import("./admin-servidor.server");
    const whatsapp = `${data.codigoPais}${data.telefono}`;

    // Guarda el contacto junto con su origen (visita anónima) si el rastreo está disponible.
    const { data: registro, error } = await insertarConOrigen("contact_submissions", {
      idempotency_key: data.idempotencyKey,
      name: data.nombre,
      whatsapp,
      email: null,
      message: "",
      consent: data.autorizo,
    });

    // Una clave única impide que un doble clic o un reintento cree dos contactos.
    if (error?.code === "23505") {
      const { data: existente, error: consultaError } = await supabaseAdmin
        .from("contact_submissions")
        .select("id, created_at")
        .eq("idempotency_key", data.idempotencyKey)
        .maybeSingle();
      if (!consultaError && existente) return { ok: true as const, duplicado: true as const };
    }
    if (error || !registro) {
      console.error("[contacto] No se pudo guardar el lead:", error?.message);
      return { ok: false as const, motivo: "guardado" as const };
    }

    // El registro ya está persistido. Los avisos son secundarios y no alteran el éxito del guardado.
    await crearNotificacion({
      tipo: "mensaje",
      titulo: `Nuevo contacto de ${data.nombre}`,
      detalle: whatsapp,
      refId: registro.id,
    });
    const envio = await enviarWhatsappDueno(
      construirMensajeContacto({ nombre: data.nombre, whatsapp, fecha: registro.created_at }),
    );
    if (envio.enviado) {
      await supabaseAdmin
        .from("contact_submissions")
        .update({ whatsapp_sent: true })
        .eq("id", registro.id);
    } else {
      console.error("[contacto] Lead guardado; notificación WhatsApp pendiente:", envio.error);
    }

    return {
      ok: true as const,
      duplicado: false as const,
      notificacion: envio.enviado ? ("enviada" as const) : ("pendiente" as const),
    };
  });
