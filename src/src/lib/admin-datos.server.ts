// Consultas del panel de administrador (solo servidor, con service role).
import { db } from "./admin-servidor.server";
import { construirAnalitica, type EventoFila, type LeadFila, type VisitaFila } from "./analitica";
import type {
  ClienteAdmin,
  MensajeAdmin,
  NotificacionAdmin,
  PropuestaAdmin,
  TipoLead,
} from "./admin-tipos";

const MIGRACION =
  "Falta aplicar la migración del módulo de administrador en la base de datos (archivo docs/admin-migracion.sql).";
const falla = (msg: string) =>
  new Error(/does not exist|schema cache|relation|column/i.test(msg) ? MIGRACION : msg);

/* eslint-disable @typescript-eslint/no-explicit-any */
async function traerTodo<T>(
  tabla: string,
  columnas: string,
  filtro?: (q: any) => any,
  tope = 20000,
): Promise<T[]> {
  const salida: T[] = [];
  for (let desde = 0; desde < tope; desde += 1000) {
    let q = db()
      .from(tabla)
      .select(columnas)
      .order("created_at", { ascending: true })
      .range(desde, desde + 999);
    if (filtro) q = filtro(q);
    const { data, error } = await q;
    if (error) throw falla(error.message);
    salida.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return salida;
}

/** Primera fuente conocida (no "directo" si existe otra) de cada visitante. */
async function fuentesDeVisitantes(ids: (string | null)[]): Promise<Record<string, string>> {
  const mapa: Record<string, string> = {};
  const unicos = [...new Set(ids.filter((x): x is string => !!x))];
  for (let i = 0; i < unicos.length; i += 100) {
    const { data, error } = await db()
      .from("site_visits")
      .select("visitor_id,source,created_at")
      .in("visitor_id", unicos.slice(i, i + 100))
      .order("created_at", { ascending: true })
      .limit(5000);
    if (error) throw falla(error.message);
    for (const f of data ?? [])
      if (!mapa[f.visitor_id] || (mapa[f.visitor_id] === "directo" && f.source !== "directo"))
        mapa[f.visitor_id] = f.source;
  }
  return mapa;
}

export async function cargarAnalitica(dias: number) {
  const ahora = Date.now();
  const desdeIso = new Date(ahora - dias * 86400000).toISOString();
  const previoIso = new Date(ahora - 2 * dias * 86400000).toISOString();
  const [visitas, eventos, mensajes, propuestas, previo] = await Promise.all([
    traerTodo<VisitaFila>(
      "site_visits",
      "visitor_id,session_id,path,referrer_host,source,utm_source,utm_medium,utm_campaign,device,browser,os,country,city,created_at",
      (q) => q.gte("created_at", desdeIso),
    ),
    traerTodo<EventoFila>("site_events", "visitor_id,event,label,path,created_at", (q) =>
      q.gte("created_at", desdeIso),
    ),
    traerTodo<LeadFila>("contact_submissions", "id,created_at,visitor_id,status", (q) =>
      q.gte("created_at", desdeIso),
    ),
    traerTodo<LeadFila>(
      "contract_requests",
      "id,created_at,visitor_id,status,event_type,city",
      (q) => q.gte("created_at", desdeIso),
    ),
    traerTodo<{ visitor_id: string }>("site_visits", "visitor_id", (q) =>
      q.gte("created_at", previoIso).lt("created_at", desdeIso),
    ),
  ]);
  const fuentePorVisitante = await fuentesDeVisitantes(
    [...mensajes, ...propuestas].map((l) => l.visitor_id),
  );
  return construirAnalitica({
    dias,
    desdeIso,
    visitas,
    eventos,
    mensajes,
    propuestas,
    fuentePorVisitante,
    previo: { visitas: previo.length, visitantes: new Set(previo.map((p) => p.visitor_id)).size },
  });
}

export async function listarMensajes(): Promise<MensajeAdmin[]> {
  const { data, error } = await db()
    .from("contact_submissions")
    .select("id,name,whatsapp,email,message,status,admin_notes,created_at,visitor_id")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw falla(error.message);
  const fuentes = await fuentesDeVisitantes((data ?? []).map((r: any) => r.visitor_id));
  return (data ?? []).map((r: any) => ({
    id: r.id,
    nombre: r.name,
    whatsapp: r.whatsapp ?? "",
    correo: r.email ?? "",
    mensaje: r.message ?? "",
    estado: r.status ?? "nuevo",
    notas: r.admin_notes ?? "",
    fecha: r.created_at,
    fuente: r.visitor_id ? (fuentes[r.visitor_id] ?? "directo") : "sin-dato",
  }));
}

export async function listarPropuestas(): Promise<PropuestaAdmin[]> {
  const { data, error } = await db()
    .from("contract_requests")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000);
  if (error) throw falla(error.message);
  const fuentes = await fuentesDeVisitantes((data ?? []).map((r: any) => r.visitor_id));
  return (data ?? []).map((r: any) => ({
    id: r.id,
    nombre: r.name,
    empresa: r.company ?? "",
    whatsapp: r.whatsapp,
    correo: r.email ?? "",
    tipo: r.event_type,
    pais: r.country,
    departamento: r.department,
    ciudad: r.city,
    lugar: r.venue,
    direccion: r.address,
    fechaEvento: r.event_date,
    hora: r.start_time,
    duracion: r.duration,
    asistentes: r.attendees ?? "",
    observaciones: r.notes ?? "",
    estado: r.status ?? "nuevo",
    notas: r.admin_notes ?? "",
    monto: r.quote_amount == null ? null : Number(r.quote_amount),
    presupuesto: r.budget_total == null ? null : Number(r.budget_total),
    tarifa: r.tariff ?? "",
    fecha: r.created_at,
    fuente: r.visitor_id ? (fuentes[r.visitor_id] ?? "directo") : "sin-dato",
  }));
}

export async function actualizarLead(a: {
  tipo: TipoLead;
  id: string;
  estado?: string | undefined;
  notas?: string | undefined;
  monto?: number | null | undefined;
}) {
  const patch: Record<string, unknown> = {};
  if (a.estado !== undefined) {
    patch["status"] = a.estado;
    if (a.estado !== "nuevo") patch["read_at"] = new Date().toISOString();
  }
  if (a.notas !== undefined) patch["admin_notes"] = a.notas;
  if (a.tipo === "propuestas" && a.monto !== undefined) patch["quote_amount"] = a.monto;
  const tabla = a.tipo === "mensajes" ? "contact_submissions" : "contract_requests";
  const { error } = await db().from(tabla).update(patch).eq("id", a.id);
  if (error) throw falla(error.message);
  return { ok: true };
}

export async function listarNotificaciones(): Promise<{
  items: NotificacionAdmin[];
  sinLeer: number;
}> {
  const { data, error } = await db()
    .from("admin_notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw falla(error.message);
  const items = (data ?? []).map((r: any) => ({
    id: r.id,
    tipo: r.kind,
    titulo: r.title,
    detalle: r.body ?? "",
    leida: !!r.read,
    fecha: r.created_at,
  }));
  return { items, sinLeer: items.filter((n: NotificacionAdmin) => !n.leida).length };
}

export async function marcarNotificaciones(ids?: string[]) {
  let q = db().from("admin_notifications").update({ read: true });
  q = ids?.length ? q.in("id", ids) : q.eq("read", false);
  const { error } = await q;
  if (error) throw falla(error.message);
  return { ok: true };
}

const PESO: Record<string, number> = {
  confirmado: 5,
  cotizado: 4,
  contactado: 3,
  respondido: 3,
  nuevo: 2,
  leido: 2,
  perdido: 1,
  descartado: 1,
  archivado: 0,
};

export async function listarClientes(): Promise<ClienteAdmin[]> {
  const [props, msgs] = await Promise.all([listarPropuestas(), listarMensajes()]);
  const mapa = new Map<string, ClienteAdmin>();
  const porCorreo = new Map<string, string>();
  const digitos = (s: string) => s.replace(/\D/g, "").slice(-10);
  for (const p of props) {
    const clave = digitos(p.whatsapp)
      ? `t:${digitos(p.whatsapp)}`
      : p.correo
        ? `e:${p.correo.toLowerCase()}`
        : `n:${p.nombre.toLowerCase()}`;
    if (p.correo) porCorreo.set(p.correo.toLowerCase(), clave);
    const c = mapa.get(clave) ?? {
      id: clave,
      nombre: p.nombre,
      empresa: p.empresa,
      whatsapp: p.whatsapp,
      correo: p.correo,
      ciudad: p.ciudad,
      propuestas: 0,
      mensajes: 0,
      confirmadas: 0,
      montoConfirmado: 0,
      ultimaActividad: p.fecha,
      estado: p.estado,
      fuente: p.fuente,
    };
    c.propuestas++;
    if (p.estado === "confirmado") {
      c.confirmadas++;
      c.montoConfirmado += p.monto ?? 0;
    }
    if ((PESO[p.estado] ?? 0) > (PESO[c.estado] ?? 0)) c.estado = p.estado;
    if (p.fecha > c.ultimaActividad) {
      c.ultimaActividad = p.fecha;
      c.ciudad = p.ciudad;
    }
    if (p.fuente !== "sin-dato") c.fuente = p.fuente;
    mapa.set(clave, c);
  }
  for (const m of msgs) {
    const correo = m.correo.toLowerCase();
    const clave = digitos(m.whatsapp)
      ? `t:${digitos(m.whatsapp)}`
      : correo
        ? (porCorreo.get(correo) ?? `e:${correo}`)
        : `n:${m.nombre.toLowerCase()}`;
    const c = mapa.get(clave) ?? {
      id: clave,
      nombre: m.nombre,
      empresa: "",
      whatsapp: m.whatsapp,
      correo: m.correo,
      ciudad: "",
      propuestas: 0,
      mensajes: 0,
      confirmadas: 0,
      montoConfirmado: 0,
      ultimaActividad: m.fecha,
      estado: m.estado === "descartado" ? "perdido" : m.estado,
      fuente: m.fuente,
    };
    c.mensajes++;
    if (!c.whatsapp && m.whatsapp) c.whatsapp = m.whatsapp;
    if (m.fecha > c.ultimaActividad) c.ultimaActividad = m.fecha;
    mapa.set(clave, c);
  }
  return [...mapa.values()].sort((a, b) => b.ultimaActividad.localeCompare(a.ultimaActividad));
}
