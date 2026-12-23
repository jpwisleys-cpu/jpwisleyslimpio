import { db } from "./admin-servidor.server";
import type { ClienteCRM, ClienteCRMInput } from "./admin-tipos";

type RecursoControl =
  | "site_content"
  | "social_link"
  | "service"
  | "tariff"
  | "contract_template"
  | "contract"
  | "booking"
  | "event"
  | "incident"
  | "rider_item"
  | "artist_goal"
  | "growth_metric"
  | "music_release"
  | "report_note";

interface ControlCreate {
  resource: RecursoControl;
  title: string;
  status: string;
  client_id?: string | null | undefined;
  related_id?: string | null | undefined;
  event_date?: string | null | undefined;
  amount?: number | null | undefined;
  currency?: string | undefined;
  is_public?: boolean | undefined;
  payload?: Record<string, unknown> | undefined;
}
interface ControlUpdate {
  id: string;
  title?: string | undefined;
  status?: string | undefined;
  client_id?: string | null | undefined;
  related_id?: string | null | undefined;
  event_date?: string | null | undefined;
  amount?: number | null | undefined;
  is_public?: boolean | undefined;
  payload?: Record<string, unknown> | undefined;
  archived?: boolean | undefined;
}
type TipoMovimiento =
  | "deposit_received"
  | "balance_received"
  | "expense"
  | "adjustment"
  | "adjustment_credit"
  | "adjustment_debit";
interface MovimientoCreate {
  movement_type: TipoMovimiento;
  amount: number;
  currency?: string | undefined;
  notes?: string | undefined;
  reference?: string | undefined;
  evidence_url?: string | undefined;
  occurred_at?: string | undefined;
  booking_id?: string | null | undefined;
  client_id?: string | null | undefined;
}
interface IncidenciaInput {
  bookingId: string;
  action: "cancel" | "reschedule" | "postpone";
  responsible: "artist" | "client" | "mutual" | "external" | "undetermined";
  reason: string;
  resolution?: string | undefined;
  newEventDate?: string | undefined;
  evidenceUrl?: string | undefined;
}
interface ReembolsoInput {
  bookingId: string;
  amount: number;
  reference: string;
  evidenceUrl: string;
  notes?: string | undefined;
}
interface RetencionInput {
  bookingId: string;
  amount: number;
  reference: string;
  notes: string;
}
interface InteraccionInput {
  clientId: string;
  channel: string;
  summary: string;
}
interface FusionInput {
  keepId: string;
  mergeId: string;
}
interface ClienteDB {
  id: string;
  full_name: string;
  company: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  city: string | null;
  country: string | null;
  client_type: ClienteCRM["tipo"];
  registration_type: ClienteCRM["registro"];
  source: ClienteCRM["fuente"];
  custom_source: string | null;
  status: ClienteCRM["estado"];
  notes: string | null;
  last_contact_at: string | null;
  created_at: string;
}
interface ClienteDuplicadoDB {
  id: string;
  full_name: string;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
}

const ensure = (error: { message: string } | null) => {
  if (error) throw new Error(error.message);
};
const call = async (name: string, args: Record<string, unknown>) => {
  const { data, error } = await db().rpc(name, args);
  ensure(error);
  return data;
};

export async function listarControl(resource: RecursoControl) {
  const { data, error } = await db()
    .from("admin_control_records")
    .select("*")
    .eq("resource", resource)
    .is("archived_at", null)
    .order("updated_at", { ascending: false })
    .limit(2000);
  ensure(error);
  return data ?? [];
}

export async function crearControl(v: ControlCreate) {
  let version = 1;
  let related = v.related_id ?? null;
  if (v.resource === "tariff") {
    const { data, error } = await db()
      .from("admin_control_records")
      .select("id,version")
      .eq("resource", "tariff")
      .eq("title", v.title)
      .is("archived_at", null)
      .order("version", { ascending: false })
      .limit(1);
    ensure(error);
    if (data?.[0]) {
      version = Number(data[0].version) + 1;
      related = data[0].id;
    }
  }
  const accepted = v.resource === "contract" && v.status === "accepted";
  const snapshot = accepted
    ? {
        title: v.title,
        amount: v.amount ?? null,
        currency: v.currency ?? "COP",
        event_date: v.event_date ?? null,
        payload: v.payload ?? {},
      }
    : null;
  const { data, error } = await db()
    .from("admin_control_records")
    .insert({
      ...v,
      version,
      related_id: related,
      booking_status: v.payload?.["bookingStatus"] ?? null,
      event_status: v.payload?.["eventStatus"] ?? null,
      financial_status: v.payload?.["financialStatus"] ?? null,
      original_event_date: v.payload?.["originalDate"] ?? null,
      accepted_snapshot: snapshot,
      accepted_at: accepted ? new Date().toISOString() : null,
    })
    .select("*")
    .single();
  ensure(error);
  return data;
}

export async function actualizarControl(v: ControlUpdate) {
  const { id, ...rest } = v;
  const patch: Record<string, unknown> = { ...rest };
  if (v.payload) {
    if (v.payload["bookingStatus"] !== undefined)
      patch["booking_status"] = v.payload["bookingStatus"];
    if (v.payload["eventStatus"] !== undefined) patch["event_status"] = v.payload["eventStatus"];
    if (v.payload["financialStatus"] !== undefined)
      patch["financial_status"] = v.payload["financialStatus"];
    if (v.payload["originalDate"] !== undefined)
      patch["original_event_date"] = v.payload["originalDate"];
  }
  if (v["archived"] !== undefined) {
    delete patch["archived"];
    if (v["archived"]) patch["archived_at"] = new Date().toISOString();
  }
  const { data, error } = await db()
    .from("admin_control_records")
    .update(patch)
    .eq("id", id)
    .select("*")
    .single();
  ensure(error);
  return data;
}

export async function historialControl(id: string) {
  const { data, error } = await db()
    .from("admin_control_history")
    .select("*")
    .eq("record_id", id)
    .order("created_at", { ascending: false })
    .limit(300);
  ensure(error);
  return data ?? [];
}

export async function listarMovimientos(bookingId?: string) {
  let query = db()
    .from("admin_money_movements")
    .select("*")
    .order("occurred_at", { ascending: false })
    .limit(3000);
  if (bookingId) query = query.eq("booking_id", bookingId);
  const { data, error } = await query;
  ensure(error);
  return data ?? [];
}

export async function crearMovimiento(v: MovimientoCreate) {
  const { data, error } = await db().from("admin_money_movements").insert(v).select("*").single();
  ensure(error);
  return data;
}

export async function resolverIncidencia(v: IncidenciaInput) {
  return call("admin_resolve_booking_incident", {
    p_booking_id: v.bookingId,
    p_action: v.action,
    p_responsible: v.responsible,
    p_reason: v.reason,
    p_resolution: v.resolution ?? null,
    p_new_event_date: v.newEventDate ?? null,
    p_evidence_url: v.evidenceUrl ?? null,
  });
}

export async function registrarReembolso(v: ReembolsoInput) {
  return call("admin_register_refund_paid", {
    p_booking_id: v.bookingId,
    p_amount: v.amount,
    p_reference: v.reference,
    p_evidence_url: v.evidenceUrl,
    p_notes: v.notes ?? null,
  });
}

export async function retenerAnticipo(v: RetencionInput) {
  return call("admin_retain_client_deposit", {
    p_booking_id: v.bookingId,
    p_amount: v.amount,
    p_reference: v.reference,
    p_notes: v.notes,
  });
}

export async function listarCRM(): Promise<ClienteCRM[]> {
  const { data, error } = await db()
    .from("admin_clients")
    .select("*")
    .is("merged_into", null)
    .order("last_contact_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(3000);
  ensure(error);
  return ((data ?? []) as ClienteDB[]).map((row) => ({
    id: row.id,
    nombre: row.full_name,
    empresa: row.company ?? "",
    telefono: row.phone ?? "",
    whatsapp: row.whatsapp ?? "",
    correo: row.email ?? "",
    ciudad: row.city ?? "",
    pais: row.country ?? "",
    tipo: row.client_type,
    registro: row.registration_type,
    fuente: row.source,
    fuentePersonalizada: row.custom_source ?? "",
    estado: row.status,
    notas: row.notes ?? "",
    ultimaActividad: row.last_contact_at ?? row.created_at,
    fecha: row.created_at,
    persistente: true,
  }));
}

export async function crearCliente(v: ClienteCRMInput) {
  const email = (v.email ?? "").trim().toLowerCase();
  const phone = (v.whatsapp || v.phone || "").replace(/[^0-9]/g, "");
  const { data, error } = await db()
    .from("admin_clients")
    .select("id,full_name,phone,whatsapp,email")
    .is("merged_into", null);
  ensure(error);
  const duplicate = ((data ?? []) as ClienteDuplicadoDB[]).find(
    (row) =>
      (email && String(row.email ?? "").toLowerCase() === email) ||
      (phone && String(row.whatsapp || row.phone || "").replace(/[^0-9]/g, "") === phone),
  );
  if (duplicate) {
    throw new Error(
      "Posible duplicado: ya existe una ficha con ese teléfono o correo. Abre el CRM y revisa antes de continuar.",
    );
  }
  const { data: created, error: insertError } = await db()
    .from("admin_clients")
    .insert({ ...v, email: email || null, registration_type: "manual" })
    .select("*")
    .single();
  ensure(insertError);
  return created;
}

export async function agregarInteraccion(v: InteraccionInput) {
  return call("admin_add_client_interaction", {
    p_client_id: v.clientId,
    p_channel: v.channel,
    p_summary: v.summary,
  });
}

export async function fusionarClientes(v: FusionInput) {
  if (v.keepId === v.mergeId) throw new Error("Selecciona dos fichas diferentes.");
  return call("admin_merge_clients", { p_keep_id: v.keepId, p_merge_id: v.mergeId });
}
