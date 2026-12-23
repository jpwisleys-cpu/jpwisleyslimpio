import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const corto = (n: number) => z.string().max(n).optional();

const visitaSchema = z.object({
  visitorId: z.string().min(8).max(64),
  sessionId: z.string().min(8).max(64),
  path: z.string().max(300),
  referrer: corto(500),
  utmSource: corto(80),
  utmMedium: corto(80),
  utmCampaign: corto(120),
  screenW: z.number().int().min(0).max(10000).optional(),
  lang: corto(20),
});

const eventoSchema = z.object({
  visitorId: z.string().min(8).max(64),
  sessionId: z.string().min(8).max(64),
  event: z.string().min(1).max(60),
  label: corto(120),
  path: corto(300),
});

/** Registra una visita anónima (sin IP ni datos personales). Nunca lanza error al visitante. */
export const registrarVisita = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => visitaSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { leerUA } = await import("./ua");
      const { clasificarFuente } = await import("./fuentes");
      const req = getRequest();
      const ua = req?.headers.get("user-agent") ?? "";
      const info = leerUA(ua);
      if (info.bot) return { ok: true };
      const host = req?.headers.get("host") ?? "";
      let referrerHost: string | null = null;
      try {
        if (data.referrer) referrerHost = new URL(data.referrer).hostname.replace(/^www\./, "");
      } catch {
        /* referrer inválido */
      }
      const hostActual = host.replace(/^www\./, "").split(":")[0];
      if (referrerHost && hostActual && referrerHost === hostActual) referrerHost = null;
      const h = req?.headers;
      const pais = h?.get("cf-ipcountry") ?? h?.get("x-vercel-ip-country") ?? null;
      let ciudad = h?.get("cf-ipcity") ?? h?.get("x-vercel-ip-city") ?? null;
      try {
        if (ciudad) ciudad = decodeURIComponent(ciudad);
      } catch {
        /* ya decodificada */
      }
      const fuente = clasificarFuente({
        referrerHost,
        utmSource: data.utmSource ?? null,
        userAgent: ua,
      });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabaseAdmin as any).from("site_visits").insert({
        visitor_id: data.visitorId,
        session_id: data.sessionId,
        path: data.path,
        // Guardamos solo el dominio de origen, no la URL completa ni sus posibles parámetros.
        referrer: referrerHost,
        referrer_host: referrerHost,
        source: fuente,
        utm_source: data.utmSource || null,
        utm_medium: data.utmMedium || null,
        utm_campaign: data.utmCampaign || null,
        device: info.device,
        browser: info.browser,
        os: info.os,
        country: pais && pais !== "XX" ? pais : null,
        city: ciudad || null,
        language: data.lang || null,
        screen_w: data.screenW ?? null,
      });
    } catch (e) {
      console.error("[rastreo] visita", e);
    }
    return { ok: true };
  });

/** Registra una acción de interés (clic en WhatsApp, Contratar, redes…). */
export const registrarEvento = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => eventoSchema.parse(d))
  .handler(async ({ data }) => {
    try {
      const { getRequest } = await import("@tanstack/react-start/server");
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { leerUA } = await import("./ua");
      if (leerUA(getRequest()?.headers.get("user-agent") ?? "").bot) return { ok: true };
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabaseAdmin as any).from("site_events").insert({
        visitor_id: data.visitorId,
        session_id: data.sessionId,
        event: data.event,
        label: data.label || null,
        path: data.path || null,
      });
    } catch (e) {
      console.error("[rastreo] evento", e);
    }
    return { ok: true };
  });
