// Envío automático de solicitudes al WhatsApp de JP. Solo servidor.
// Proveedores (se elige el primero configurado en los secretos):
//   1) CallMeBot (gratis, uso personal): CALLMEBOT_APIKEY
//   2) WhatsApp Cloud API de Meta: WHATSAPP_TOKEN + WHATSAPP_PHONE_NUMBER_ID
//      (opcional WHATSAPP_TEMPLATE_NAME y WHATSAPP_TEMPLATE_LANG si se usa una plantilla aprobada)
import { WHATSAPP_NUMERO } from "./datos-jp";

export interface ResultadoWhatsapp {
  enviado: boolean;
  proveedor: "callmebot" | "meta" | null;
  error?: string;
}

const env = (k: string): string => (process.env[k] ?? "").trim();

export function proveedorWhatsapp(): "callmebot" | "meta" | null {
  if (env("CALLMEBOT_APIKEY")) return "callmebot";
  if (env("WHATSAPP_TOKEN") && env("WHATSAPP_PHONE_NUMBER_ID")) return "meta";
  return null;
}

/** Las plantillas de Meta no admiten saltos de línea ni espacios repetidos en las variables. */
const aplanar = (t: string): string =>
  t
    .replace(/\s*\n+\s*/g, " | ")
    .replace(/ {2,}/g, " ")
    .slice(0, 1000);

async function porCallMeBot(texto: string): Promise<ResultadoWhatsapp> {
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.searchParams.set("phone", `+${WHATSAPP_NUMERO}`);
  url.searchParams.set("text", texto);
  url.searchParams.set("apikey", env("CALLMEBOT_APIKEY"));
  const r = await fetch(url, { signal: AbortSignal.timeout(10000) });
  return r.ok
    ? { enviado: true, proveedor: "callmebot" }
    : { enviado: false, proveedor: "callmebot", error: `CallMeBot respondió ${r.status}` };
}

async function porMeta(texto: string): Promise<ResultadoWhatsapp> {
  const plantilla = env("WHATSAPP_TEMPLATE_NAME");
  const cuerpo = plantilla
    ? {
        messaging_product: "whatsapp",
        to: WHATSAPP_NUMERO,
        type: "template",
        template: {
          name: plantilla,
          language: { code: env("WHATSAPP_TEMPLATE_LANG") || "es" },
          components: [{ type: "body", parameters: [{ type: "text", text: aplanar(texto) }] }],
        },
      }
    : {
        messaging_product: "whatsapp",
        to: WHATSAPP_NUMERO,
        type: "text",
        text: { preview_url: false, body: texto.slice(0, 4000) },
      };
  const r = await fetch(
    `https://graph.facebook.com/v21.0/${env("WHATSAPP_PHONE_NUMBER_ID")}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env("WHATSAPP_TOKEN")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(10000),
    },
  );
  if (r.ok) return { enviado: true, proveedor: "meta" };
  const detalle = await r.text().catch(() => "");
  return {
    enviado: false,
    proveedor: "meta",
    error: `Meta respondió ${r.status} ${detalle.slice(0, 200)}`,
  };
}

/** Envía el texto al WhatsApp de JP. Nunca lanza: devuelve enviado=false si algo falla o no hay proveedor. */
export async function enviarWhatsappDueno(texto: string): Promise<ResultadoWhatsapp> {
  const proveedor = proveedorWhatsapp();
  if (!proveedor)
    return { enviado: false, proveedor: null, error: "Envío automático no configurado." };
  try {
    return proveedor === "callmebot" ? await porCallMeBot(texto) : await porMeta(texto);
  } catch (e) {
    return {
      enviado: false,
      proveedor,
      error: e instanceof Error ? e.message : "Error desconocido",
    };
  }
}
