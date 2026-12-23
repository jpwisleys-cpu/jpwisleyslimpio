// Utilidades de servidor para el módulo de administrador (nunca se envía al navegador).
import { getRequest } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const db = () => supabaseAdmin as any;

/** Lee la cookie anónima jp_vid para saber de qué visita viene un mensaje o propuesta. */
export function leerVisitorId(): string | null {
  const cookie = getRequest()?.headers.get("cookie") ?? "";
  const m = cookie.match(/(?:^|;\s*)jp_vid=([^;]+)/);
  const v = m ? decodeURIComponent(m[1]!) : "";
  return /^[\w-]{8,64}$/.test(v) ? v : null;
}

/** Inserta el mensaje/propuesta con su origen. Si la migración aún no se aplicó, guarda igual sin origen. */
export async function insertarConOrigen(
  tabla: "contact_submissions" | "contract_requests",
  fila: Record<string, unknown>,
) {
  const visitorId = leerVisitorId();
  if (visitorId) {
    const r = await db()
      .from(tabla)
      .insert({ ...fila, visitor_id: visitorId })
      .select("id, created_at")
      .single();
    if (!r.error || !/visitor_id|column|schema cache/i.test(r.error.message)) return r;
  }
  return db().from(tabla).insert(fila).select("id, created_at").single();
}

export async function crearNotificacion(n: {
  tipo: "mensaje" | "propuesta" | "sistema";
  titulo: string;
  detalle?: string;
  refId?: string;
}) {
  try {
    await db()
      .from("admin_notifications")
      .insert({ kind: n.tipo, title: n.titulo, body: n.detalle ?? null, ref_id: n.refId ?? null });
  } catch (e) {
    console.error("[admin] notificación", e);
  }
}
