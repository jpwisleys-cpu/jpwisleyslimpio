import { createServerFn } from "@tanstack/react-start";
import { contratoSchema } from "./contrato-schema";

export type ResultadoEnvio = { ok: boolean; whatsapp: "enviado" | "pendiente" };

export const guardarContrato = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => contratoSchema.parse(data))
  .handler(async ({ data }): Promise<ResultadoEnvio> => {
    // Bots: la trampa llega rellena. Se responde "ok" sin guardar ni avisar.
    if (data.trap) return { ok: true, whatsapp: "enviado" };

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { enviarWhatsappDueno } = await import("./whatsapp.server");
    const { construirMensajeContrato } = await import("./mensajes");
    const { presupuestoDe, tarifaDe } = await import("./presupuesto");

    const id = crypto.randomUUID();
    const presupuesto = presupuestoDe(data.tipo, data.duracion);
    const { insertarConOrigen, crearNotificacion } = await import("./admin-servidor.server");
    const { error } = await insertarConOrigen("contract_requests", {
      id,
      name: data.nombre,
      company: data.empresa || null,
      whatsapp: data.whatsapp,
      event_type: data.tipo,
      country: data.pais,
      department: data.departamento,
      city: data.ciudad,
      venue: data.lugar,
      address: data.direccion,
      event_date: data.fecha,
      start_time: data.hora,
      duration: data.duracion,
      consent: data.autorizo,
      budget_total: presupuesto ? Math.round(presupuesto.total) : null,
      tariff: tarifaDe(data.tipo)?.nombre ?? null,
    });
    if (error) return { ok: false, whatsapp: "pendiente" };
    await crearNotificacion({
      tipo: "propuesta",
      titulo: `Nueva propuesta de contratación: ${data.tipo}`,
      detalle: `${data.nombre} · ${data.ciudad} · ${data.fecha}`,
      refId: id,
    });

    // La solicitud ya está guardada: si WhatsApp falla, no se pierde (queda en el administrador).
    const envio = await enviarWhatsappDueno(construirMensajeContrato({ ...data }));
    if (envio.enviado)
      await supabaseAdmin.from("contract_requests").update({ whatsapp_sent: true }).eq("id", id);
    else console.error("[contrato] WhatsApp no enviado:", envio.error);
    return { ok: true, whatsapp: envio.enviado ? "enviado" : "pendiente" };
  });
