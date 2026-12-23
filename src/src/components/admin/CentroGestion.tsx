/* eslint-disable @typescript-eslint/no-explicit-any -- filas genéricas de admin_control_records (payload jsonb) */
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminControlActualizar,
  adminControlCrear,
  adminControlListar,
  adminMovimientoCrear,
  adminMovimientosListar,
  adminResolverIncidencia,
  adminRegistrarReembolso,
  adminCRMListar,
  adminRetenerAnticipo,
  adminControlHistorial,
} from "@/lib/admin.functions";
import { Palanca } from "./controles";
import { BotonSec, Cargando, ErrorCaja, Insignia, Panel, Vacio, fechaHora } from "./ui";
import { etiqueta } from "@/lib/etiquetas";

type Recurso =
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
const GRUPOS: Record<
  "contenido" | "comercial" | "crecimiento",
  { id: Recurso; label: string; help: string }[]
> = {
  contenido: [
    { id: "site_content", label: "Contenido web", help: "Textos, biografía e identidad pública" },
    { id: "social_link", label: "Redes sociales", help: "Perfiles, URLs y orden público" },
    { id: "service", label: "Servicios", help: "Catálogo de servicios" },
    { id: "tariff", label: "Tarifas", help: "Precios con versión y vigencia" },
    { id: "rider_item", label: "Rider técnico", help: "Equipos, requisitos e imágenes" },
  ],
  comercial: [
    { id: "contract_template", label: "Plantillas", help: "Plantillas para nuevos contratos" },
    { id: "contract", label: "Contratos", help: "Documentos y snapshots aceptados" },
    { id: "booking", label: "Contrataciones", help: "Negociaciones y reservas" },
    { id: "event", label: "Eventos", help: "Agenda, fechas y estado de presentación" },
    {
      id: "incident",
      label: "Incidencias",
      help: "Cancelaciones, aplazamientos y reprogramaciones",
    },
  ],
  crecimiento: [
    { id: "artist_goal", label: "Metas", help: "Objetivos mensuales, trimestrales y anuales" },
    {
      id: "growth_metric",
      label: "Métricas",
      help: "Seguidores, reproducciones y escenarios con fuente",
    },
    { id: "music_release", label: "Lanzamientos", help: "Producciones y publicaciones musicales" },
    { id: "report_note", label: "Notas de gestión", help: "Registro de seguimiento y reportes" },
  ],
};
const input = "w-full px-3 py-2.5 text-sm";
const label = "mb-1 block text-[10px] uppercase tracking-[.15em] text-(--cc-suave)";
export function CentroGestion({ grupo }: { grupo: "contenido" | "comercial" | "crecimiento" }) {
  const items = GRUPOS[grupo];
  const [resource, setResource] = useState<Recurso>(items[0]!.id);
  const [title, setTitle] = useState("");
  const [status, setStatus] = useState("active");
  const [date, setDate] = useState("");
  const [amount, setAmount] = useState("");
  const [detail, setDetail] = useState("");
  const [url, setUrl] = useState("");
  const [publico, setPublico] = useState(false);
  const [bookingStatus, setBookingStatus] = useState("requested");
  const [eventStatus, setEventStatus] = useState("scheduled");
  const [financialStatus, setFinancialStatus] = useState("deposit_pending");
  const [responsible, setResponsible] = useState("undetermined");
  const [resolution, setResolution] = useState("");
  const [originalDate, setOriginalDate] = useState("");
  const [clientRef, setClientRef] = useState("");
  const [relatedRef, setRelatedRef] = useState("");
  const [editing, setEditing] = useState<any>(null);
  const qc = useQueryClient();
  const clientes = useQuery({
    queryKey: ["admin", "crm", "clientes"],
    queryFn: () => adminCRMListar(),
    retry: false,
  });
  const expedientes = useQuery({
    queryKey: ["admin", "control", "booking"],
    queryFn: () => adminControlListar({ data: { resource: "booking" } }),
    enabled: grupo === "comercial",
    retry: false,
  });
  const query = useQuery({
    queryKey: ["admin", "control", resource],
    queryFn: () => adminControlListar({ data: { resource } }),
    retry: false,
  });
  const crear = useMutation({
    mutationFn: () =>
      adminControlCrear({
        data: {
          resource,
          title,
          status,
          client_id: clientRef || null,
          related_id: relatedRef || null,
          event_date: date ? new Date(date).toISOString() : null,
          amount: amount ? Number(amount) : null,
          is_public: publico,
          payload: {
            description: detail,
            url,
            bookingStatus,
            eventStatus,
            financialStatus,
            responsible,
            resolution,
            originalDate,
            ...(editing?.payload ?? {}),
          },
        },
      }),
    onSuccess: async () => {
      setTitle("");
      setDate("");
      setAmount("");
      setDetail("");
      setUrl("");
      setPublico(false);
      setClientRef("");
      setRelatedRef("");
      setEditing(null);
      await qc.invalidateQueries({ queryKey: ["admin", "control", resource] });
    },
  });
  const limpiar = () => {
    setEditing(null);
    setTitle("");
    setStatus("active");
    setDate("");
    setAmount("");
    setDetail("");
    setUrl("");
    setPublico(false);
    setBookingStatus("requested");
    setEventStatus("scheduled");
    setFinancialStatus("deposit_pending");
    setResponsible("undetermined");
    setResolution("");
    setOriginalDate("");
    setClientRef("");
    setRelatedRef("");
  };
  const [seccion, setSeccion] = useState<"agenda" | "expedientes" | "cambios">("agenda");
  const actualizar = useMutation({
    mutationFn: (v: any) => adminControlActualizar({ data: v }),
    onSuccess: async (_r, v) => {
      // Archivar otro registro no debe borrar lo que se está escribiendo
      if (editing && v.id === editing.id) limpiar();
      await qc.invalidateQueries({ queryKey: ["admin", "control", resource] });
    },
  });
  const rows = useMemo(() => query.data ?? [], [query.data]);
  const selected = items.find((x) => x.id === resource)!;
  const historial = useQuery({
    queryKey: ["admin", "control-history", editing?.id],
    queryFn: () => adminControlHistorial({ data: { recordId: editing.id } }),
    enabled: !!editing?.id,
    retry: false,
  });
  return (
    <div className="space-y-4">
      {grupo === "comercial" && (
        <>
          <Palanca
            etiqueta="Secciones de contratación"
            opciones={[
              ["agenda", "Agenda"],
              ["expedientes", "Expedientes"],
              ["cambios", "Cambios y devoluciones"],
            ]}
            valor={seccion}
            onCambiar={setSeccion}
          />
          {/* Se ocultan sin desmontar para no perder lo escrito */}
          <div className={seccion === "agenda" ? "" : "hidden"}>
            <CalendarioEventos />
          </div>
          <div className={seccion === "cambios" ? "" : "hidden"}>
            <IncidenciasPanel />
          </div>
        </>
      )}
      <Panel
        className={grupo === "comercial" && seccion !== "expedientes" ? "hidden" : ""}
        titulo="Centro de gestión"
        subtitulo="Módulos conectados al administrador existente. Cada registro se guarda en la base de datos y queda auditado."
      >
        <div className="flex flex-wrap gap-2">
          {items.map((x) => (
            <button
              key={x.id}
              type="button"
              onClick={() => {
                if (x.id !== resource) limpiar();
                setResource(x.id);
              }}
              aria-pressed={resource === x.id}
              className="cc-ficha px-4 py-2 text-xs"
            >
              {x.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-(--cc-suave)">{selected.help}</p>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(260px,360px)_1fr]">
          <form
            className="space-y-3 cc-ficha p-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (editing) {
                actualizar.mutate({
                  id: editing.id,
                  title,
                  status,
                  client_id: clientRef || null,
                  related_id: relatedRef || null,
                  event_date: date ? new Date(date).toISOString() : null,
                  amount: amount ? Number(amount) : null,
                  is_public: publico,
                  payload: {
                    ...editing.payload,
                    description: detail,
                    url,
                    bookingStatus,
                    eventStatus,
                    financialStatus,
                    responsible,
                    resolution,
                    originalDate,
                  },
                });
              } else {
                crear.mutate();
              }
            }}
          >
            <p className="text-[10px] uppercase tracking-[.18em] text-(--cc-acento)">
              {editing ? "Editar registro" : "Nuevo registro"}
            </p>
            <label className="block">
              <span className={label}>Nombre / título</span>
              <input
                required
                maxLength={240}
                className={input}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Nombre del registro"
              />
            </label>
            <label className="block">
              <span className={label}>Estado</span>
              <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}>
                {[
                  "active",
                  "draft",
                  "scheduled",
                  "published",
                  "pending",
                  "confirmed",
                  "completed",
                  "accepted",
                  "postponed",
                  "rescheduled",
                  "cancelled",
                  "archived",
                  "in_progress",
                  "resolved",
                ].map((x) => (
                  <option key={x} value={x}>
                    {etiqueta(x)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className={label}>Cliente relacionado</span>
              <select
                className={input}
                value={clientRef}
                onChange={(e) => setClientRef(e.target.value)}
              >
                <option value="">Sin cliente vinculado</option>
                {(clientes.data ?? [])
                  .filter((c: any) => c.persistente)
                  .map((c: any) => (
                    <option key={c.id} value={c.id}>
                      {c.nombre} · {c.ciudad || "Sin ciudad"}
                    </option>
                  ))}
              </select>
            </label>
            <label className="block">
              <span className={label}>Expediente relacionado</span>
              <select
                className={input}
                value={relatedRef}
                onChange={(e) => setRelatedRef(e.target.value)}
              >
                <option value="">Ninguno</option>
                {(resource === "event" ? (expedientes.data ?? []) : (query.data ?? [])).map(
                  (r: any) => (
                    <option key={r.id} value={r.id}>
                      {r.title}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label className="block">
              <span className={label}>Fecha / vigencia</span>
              <input
                type="datetime-local"
                className={input}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label className="block">
              <span className={label}>Valor (COP)</span>
              <input
                type="number"
                min="0"
                step="1000"
                className={input}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="Opcional"
              />
            </label>
            <label className="block">
              <span className={label}>Descripción / condiciones</span>
              <textarea
                rows={4}
                className={input}
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="Detalles, cláusulas, requisitos, fuente de la métrica…"
              />
            </label>
            <label className="block">
              <span className={label}>URL relacionada / imagen</span>
              <input
                type="url"
                className={input}
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://…"
              />
            </label>
            {grupo === "comercial" && (
              <div className="grid gap-2">
                <label>
                  <span className={label}>Estado de contratación</span>
                  <select
                    className={input}
                    value={bookingStatus}
                    onChange={(e) => setBookingStatus(e.target.value)}
                  >
                    {[
                      ["requested", "Solicitud recibida"],
                      ["negotiation", "En negociación"],
                      ["confirmed", "Confirmada"],
                      ["postponed", "Aplazada"],
                      ["cancelled", "Cancelada"],
                      ["finished", "Finalizada"],
                    ].map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={label}>Estado del evento</span>
                  <select
                    className={input}
                    value={eventStatus}
                    onChange={(e) => setEventStatus(e.target.value)}
                  >
                    {[
                      ["scheduled", "Programado"],
                      ["confirmed", "Confirmado"],
                      ["postponed", "Aplazado"],
                      ["rescheduled", "Reprogramado"],
                      ["cancelled", "Cancelado"],
                      ["performed", "Realizado"],
                    ].map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={label}>Estado financiero</span>
                  <select
                    className={input}
                    value={financialStatus}
                    onChange={(e) => setFinancialStatus(e.target.value)}
                  >
                    {[
                      ["deposit_pending", "Anticipo pendiente"],
                      ["deposit_received", "Anticipo recibido"],
                      ["balance_pending", "Saldo pendiente"],
                      ["paid", "Pago completo"],
                      ["refund_pending", "Reembolso pendiente"],
                      ["refunded", "Reembolso realizado"],
                      ["deposit_reschedulable", "Anticipo sujeto a reprogramación"],
                      ["deposit_retained", "Anticipo retenido"],
                      ["deposit_applied", "Anticipo aplicado a nueva fecha"],
                    ].map(([v, n]) => (
                      <option key={v} value={v}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                {resource === "incident" && (
                  <>
                    <label>
                      <span className={label}>Responsable</span>
                      <select
                        className={input}
                        value={responsible}
                        onChange={(e) => setResponsible(e.target.value)}
                      >
                        {[
                          ["artist", "JP Wisleys"],
                          ["client", "Contratante"],
                          ["mutual", "Mutuo acuerdo"],
                          ["external", "Causa externa"],
                          ["undetermined", "Pendiente de determinar"],
                        ].map(([v, n]) => (
                          <option key={v} value={v}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span className={label}>Fecha original del evento</span>
                      <input
                        type="date"
                        className={input}
                        value={originalDate}
                        onChange={(e) => setOriginalDate(e.target.value)}
                      />
                    </label>
                    <label>
                      <span className={label}>Resolución / acuerdo documentado</span>
                      <textarea
                        className={input}
                        rows={3}
                        value={resolution}
                        onChange={(e) => setResolution(e.target.value)}
                        placeholder="Reembolso, reagendamiento, retención según contrato o pendiente…"
                      />
                    </label>
                  </>
                )}
              </div>
            )}
            {grupo === "contenido" && (
              <label className="flex items-center gap-2 text-xs text-jp-plata">
                <input
                  type="checkbox"
                  checked={publico}
                  onChange={(e) => setPublico(e.target.checked)}
                />{" "}
                Marcar para publicación pública
              </label>
            )}
            <button
              disabled={crear.isPending || actualizar.isPending}
              className="cc-boton cc-primario w-full"
            >
              {crear.isPending || actualizar.isPending
                ? "Guardando…"
                : editing
                  ? "Guardar cambios"
                  : "Guardar registro"}
            </button>
            {crear.error && <ErrorCaja error={crear.error} />}{" "}
            {actualizar.error && <ErrorCaja error={actualizar.error} />}
            <p className="text-[10px] text-(--cc-suave)">
              Los contratos aceptados deben guardarse como snapshot. Las tarifas nuevas no modifican
              contratos anteriores.
            </p>
          </form>
          <div className="min-w-0">
            {query.isLoading ? (
              <Cargando />
            ) : query.error ? (
              <ErrorCaja error={query.error} />
            ) : rows.length === 0 ? (
              <Vacio texto="Todavía no hay registros guardados en este módulo." />
            ) : (
              <div className="space-y-2">
                {rows.map((r: any) => (
                  <article key={r.id} className="cc-ficha p-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-medium text-jp-hielo">{r.title}</p>
                        <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-(--cc-suave)">
                          <Insignia texto={r.status} />
                          {r.event_date && <span>{fechaHora(r.event_date)}</span>}
                          {r.amount != null && (
                            <span>${Number(r.amount).toLocaleString("es-CO")} COP</span>
                          )}
                        </div>
                        <p className="mt-2 line-clamp-2 text-xs text-jp-plata">
                          {r.accepted_snapshot
                            ? `Snapshot contractual aceptado · ${r.accepted_at ? fechaHora(r.accepted_at) : ""}`
                            : r.payload?.description ||
                              r.payload?.notes ||
                              r.payload?.url ||
                              "Sin descripción adicional"}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        {!(
                          resource === "tariff" ||
                          (resource === "contract" && r.status === "accepted")
                        ) && (
                          <BotonSec
                            onClick={() => {
                              setEditing(r);
                              setTitle(r.title);
                              setStatus(r.status);
                              setDate(
                                r.event_date
                                  ? new Date(r.event_date).toISOString().slice(0, 16)
                                  : "",
                              );
                              setAmount(r.amount == null ? "" : String(r.amount));
                              setDetail(r.payload?.description ?? "");
                              setUrl(r.payload?.url ?? "");
                              setPublico(!!r.is_public);
                              setBookingStatus(r.payload?.bookingStatus ?? "requested");
                              setEventStatus(r.payload?.eventStatus ?? "scheduled");
                              setFinancialStatus(r.payload?.financialStatus ?? "deposit_pending");
                              setResponsible(r.payload?.responsible ?? "undetermined");
                              setResolution(r.payload?.resolution ?? "");
                              setOriginalDate(r.payload?.originalDate ?? "");
                              setClientRef(r.client_id ?? "");
                              setRelatedRef(r.related_id ?? "");
                            }}
                          >
                            Editar
                          </BotonSec>
                        )}
                        <BotonSec
                          onClick={() => {
                            if (confirm("¿Archivar este registro? Se conservará su historial."))
                              actualizar.mutate({ id: r.id, archived: true });
                          }}
                        >
                          Archivar
                        </BotonSec>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            {editing && (
              <div className="mt-3 rounded-xl border border-(--cc-acento)/30 p-3 text-xs text-jp-plata">
                <div className="flex flex-wrap justify-between gap-2">
                  <span>Editando «{editing.title}». El historial se conserva.</span>
                  <button type="button" className="text-(--cc-acento)" onClick={limpiar}>
                    Cancelar edición
                  </button>
                </div>
                <div className="mt-3 space-y-2">
                  {historial.isLoading ? (
                    <Cargando />
                  ) : historial.error ? (
                    <ErrorCaja error={historial.error} />
                  ) : (
                    (historial.data ?? []).map((h: any) => (
                      <div key={h.id} className="border-l border-(--cc-acento)/40 pl-3">
                        <p className="text-[10px] uppercase text-(--cc-acento)">
                          {h.action} · {fechaHora(h.created_at)}
                        </p>
                        <p className="mt-1">{h.summary}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </Panel>
    </div>
  );
}

export function Finanzas() {
  const qc = useQueryClient();
  const bookings = useQuery({
    queryKey: ["admin", "control", "booking"],
    queryFn: () => adminControlListar({ data: { resource: "booking" } }),
    retry: false,
  });
  const clients = useQuery({
    queryKey: ["admin", "crm", "clientes"],
    queryFn: () => adminCRMListar(),
    retry: false,
  });
  const q = useQuery({
    queryKey: ["admin", "money"],
    queryFn: () => adminMovimientosListar({ data: {} }),
    retry: false,
  });
  const [kind, setKind] = useState("deposit_received");
  const [amount, setAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [evidence, setEvidence] = useState("");
  const [reference, setReference] = useState("");
  const [date, setDate] = useState("");
  const [bookingId, setBookingId] = useState("");
  const [clientId, setClientId] = useState("");
  const crear = useMutation({
    mutationFn: () =>
      adminMovimientoCrear({
        data: {
          movement_type: kind as any,
          amount: Number(amount),
          currency: "COP",
          notes,
          reference,
          evidence_url: evidence || undefined,
          occurred_at: date ? new Date(date).toISOString() : undefined,
          booking_id: bookingId || null,
          client_id: clientId || null,
        },
      }),
    onSuccess: async () => {
      setAmount("");
      setNotes("");
      setEvidence("");
      setReference("");
      setBookingId("");
      setClientId("");
      await qc.invalidateQueries({ queryKey: ["admin", "money"] });
    },
  });
  const total = (types: string[]) =>
    (q.data ?? [])
      .filter((m: any) => types.includes(m.movement_type))
      .reduce((s: number, m: any) => s + Number(m.amount), 0);
  return (
    <Panel
      titulo="Finanzas · Libro de movimientos"
      subtitulo="Movimientos append-only: no se editan ni eliminan. Para corregir, registra un ajuste compensatorio."
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="cc-ficha p-3">
          <p className="text-[10px] uppercase text-(--cc-suave)">Dinero recibido</p>
          <p className="font-display mt-1 text-2xl font-bold text-emerald-300">
            ${total(["deposit_received", "balance_received"]).toLocaleString("es-CO")} COP
          </p>
        </div>
        <div className="cc-ficha p-3">
          <p className="text-[10px] uppercase text-(--cc-suave)">Gastos</p>
          <p className="font-display mt-1 text-2xl font-bold text-orange-300">
            ${total(["expense"]).toLocaleString("es-CO")} COP
          </p>
        </div>
        <div className="cc-ficha p-3">
          <p className="text-[10px] uppercase text-(--cc-suave)">Reembolsos pagados</p>
          <p className="font-display mt-1 text-2xl font-bold text-rose-300">
            ${total(["refund_paid"]).toLocaleString("es-CO")} COP
          </p>
        </div>
      </div>
      <div className="grid items-start gap-4 2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <form
          className="cc-ficha grid gap-3 p-4 md:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            crear.mutate();
          }}
        >
          <label>
            <span className={label}>Tipo de movimiento</span>
            <select className={input} value={kind} onChange={(e) => setKind(e.target.value)}>
              {[
                ["deposit_received", "Anticipo recibido"],
                ["balance_received", "Saldo recibido"],
                ["expense", "Gasto"],
                ["adjustment_credit", "Ajuste a favor"],
                ["adjustment_debit", "Ajuste en contra"],
              ].map(([v, n]) => (
                <option key={v} value={v}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={label}>Importe (COP)</span>
            <input
              required
              type="number"
              min="1"
              step="1000"
              className={input}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          <label>
            <span className={label}>Fecha de operación</span>
            <input
              type="datetime-local"
              className={input}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>
          <label>
            <span className={label}>Referencia / comprobante</span>
            <input
              className={input}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Referencia bancaria"
            />
          </label>
          <label>
            <span className={label}>Contratación relacionada</span>
            <select
              className={input}
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
            >
              <option value="">Sin expediente vinculado</option>
              {(bookings.data ?? []).map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className={label}>Cliente</span>
            <select
              className={input}
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
            >
              <option value="">Sin cliente vinculado</option>
              {(clients.data ?? [])
                .filter((c: any) => c.persistente)
                .map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.nombre}
                  </option>
                ))}
            </select>
          </label>
          <label className="md:col-span-2">
            <span className={label}>URL de evidencia</span>
            <input
              type="url"
              className={input}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="https://…"
            />
          </label>
          <label className="md:col-span-2">
            <span className={label}>Observaciones</span>
            <textarea
              className={input}
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>
          <button disabled={crear.isPending} className="cc-boton cc-primario md:col-span-2">
            {crear.isPending ? "Registrando…" : "Registrar movimiento"}
          </button>
          {crear.error && (
            <div className="md:col-span-2">
              <ErrorCaja error={crear.error} />
            </div>
          )}
        </form>
        <div className="min-w-0">
          {q.isLoading ? (
            <Cargando />
          ) : q.error ? (
            <ErrorCaja error={q.error} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead className="text-[10px] uppercase text-(--cc-suave)">
                  <tr>
                    <th className="py-2">Fecha</th>
                    <th>Movimiento</th>
                    <th>Importe</th>
                    <th>Referencia</th>
                    <th>Observación</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {(q.data ?? []).map((m: any) => (
                    <tr key={m.id}>
                      <td className="py-3 pr-3 text-jp-plata">{fechaHora(m.occurred_at)}</td>
                      <td className="pr-3 text-jp-hielo">{etiqueta(m.movement_type)}</td>
                      <td className="pr-3 text-jp-hielo">
                        ${Number(m.amount).toLocaleString("es-CO")} {m.currency}
                      </td>
                      <td className="pr-3 text-jp-plata">{m.reference || "—"}</td>
                      <td className="text-(--cc-suave)">{m.notes || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

function IncidenciasPanel() {
  const qc = useQueryClient();
  const bookings = useQuery({
    queryKey: ["admin", "control", "booking"],
    queryFn: () => adminControlListar({ data: { resource: "booking" } }),
    retry: false,
  });
  const [bookingId, setBookingId] = useState("");
  const [action, setAction] = useState("cancel");
  const [responsible, setResponsible] = useState("undetermined");
  const [reason, setReason] = useState("");
  const [resolution, setResolution] = useState("");
  const [newDate, setNewDate] = useState("");
  const [evidence, setEvidence] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReference, setRefundReference] = useState("");
  const [refundEvidence, setRefundEvidence] = useState("");
  const [refundNotes, setRefundNotes] = useState("");
  const [retainAmount, setRetainAmount] = useState("");
  const [retainReference, setRetainReference] = useState("");
  const [retainNotes, setRetainNotes] = useState("");
  const procesar = useMutation({
    mutationFn: () =>
      adminResolverIncidencia({
        data: {
          bookingId,
          action: action as "cancel" | "reschedule" | "postpone",
          responsible: responsible as "artist" | "client" | "mutual" | "external" | "undetermined",
          reason,
          resolution: resolution || undefined,
          newEventDate: newDate ? new Date(newDate).toISOString() : undefined,
          evidenceUrl: evidence || undefined,
        },
      }),
    onSuccess: async () => {
      setReason("");
      setResolution("");
      setNewDate("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin", "control"] }),
        qc.invalidateQueries({ queryKey: ["admin", "money"] }),
        qc.invalidateQueries({ queryKey: ["admin", "resumen-control"] }),
      ]);
    },
  });
  const retener = useMutation({
    mutationFn: () =>
      adminRetenerAnticipo({
        data: {
          bookingId,
          amount: Number(retainAmount),
          reference: retainReference,
          notes: retainNotes,
        },
      }),
    onSuccess: async () => {
      setRetainAmount("");
      setRetainReference("");
      setRetainNotes("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin", "money"] }),
        qc.invalidateQueries({ queryKey: ["admin", "resumen-control"] }),
        qc.invalidateQueries({ queryKey: ["admin", "control"] }),
      ]);
    },
  });
  const reembolsar = useMutation({
    mutationFn: () =>
      adminRegistrarReembolso({
        data: {
          bookingId,
          amount: Number(refundAmount),
          reference: refundReference,
          evidenceUrl: refundEvidence,
          notes: refundNotes || undefined,
        },
      }),
    onSuccess: async () => {
      setRefundAmount("");
      setRefundReference("");
      setRefundEvidence("");
      setRefundNotes("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["admin", "money"] }),
        qc.invalidateQueries({ queryKey: ["admin", "resumen-control"] }),
        qc.invalidateQueries({ queryKey: ["admin", "control"] }),
      ]);
    },
  });
  return (
    <Panel
      titulo="Control de incidencias"
      subtitulo="Cancelaciones, aplazamientos y reprogramaciones con reglas financieras aplicadas en una sola transacción y con historial."
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <form
          className="space-y-3 cc-ficha p-4"
          onSubmit={(e) => {
            e.preventDefault();
            procesar.mutate();
          }}
        >
          <p className="text-[10px] uppercase tracking-[.16em] text-(--cc-acento)">
            Registrar incidencia
          </p>
          <label className="block">
            <span className={label}>Contratación</span>
            <select
              required
              className={input}
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
            >
              <option value="">Selecciona una contratación</option>
              {(bookings.data ?? []).map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.title} ·{" "}
                  {b.event_date ? new Date(b.event_date).toLocaleDateString("es-CO") : "Sin fecha"}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={label}>Acción</span>
            <select className={input} value={action} onChange={(e) => setAction(e.target.value)}>
              <option value="cancel">Cancelar</option>
              <option value="postpone">Aplazar</option>
              <option value="reschedule">Reprogramar</option>
            </select>
          </label>
          <label className="block">
            <span className={label}>Responsable</span>
            <select
              className={input}
              value={responsible}
              onChange={(e) => setResponsible(e.target.value)}
            >
              <option value="undetermined">Pendiente de determinar</option>
              <option value="artist">JP Wisleys</option>
              <option value="client">Contratante</option>
              <option value="mutual">Mutuo acuerdo</option>
              <option value="external">Causa externa</option>
            </select>
          </label>
          {action === "reschedule" && (
            <label className="block">
              <span className={label}>Nueva fecha y hora</span>
              <input
                required
                type="datetime-local"
                className={input}
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
              />
            </label>
          )}
          <label className="block">
            <span className={label}>Motivo</span>
            <textarea
              required
              minLength={3}
              maxLength={4000}
              rows={3}
              className={input}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <label className="block">
            <span className={label}>Resolución / acuerdo</span>
            <textarea
              maxLength={4000}
              rows={2}
              className={input}
              value={resolution}
              onChange={(e) => setResolution(e.target.value)}
              placeholder="Condiciones acordadas o pendiente de resolución"
            />
          </label>
          <label className="block">
            <span className={label}>Evidencia (URL opcional)</span>
            <input
              type="url"
              className={input}
              value={evidence}
              onChange={(e) => setEvidence(e.target.value)}
              placeholder="https://…"
            />
          </label>
          {procesar.error && <ErrorCaja error={procesar.error} />}
          <button
            disabled={procesar.isPending || !bookingId}
            className="cc-boton cc-primario w-full"
          >
            {procesar.isPending ? "Procesando…" : "Registrar y aplicar reglas"}
          </button>
          <p className="text-[10px] text-(--cc-suave)">
            Si cancela el artista, el sistema crea obligación de reembolso por anticipos recibidos
            netos de devoluciones. Si cancela el cliente, conserva el anticipo como sujeto a
            reprogramación. Mutuo acuerdo y causas externas quedan pendientes de resolución.
          </p>
        </form>
        <form
          className="space-y-3 cc-ficha p-4"
          onSubmit={(e) => {
            e.preventDefault();
            reembolsar.mutate();
          }}
        >
          <p className="text-[10px] uppercase tracking-[.16em] text-(--cc-acento)">
            Registrar devolución efectuada
          </p>
          <label className="block">
            <span className={label}>Contratación</span>
            <select
              required
              className={input}
              value={bookingId}
              onChange={(e) => setBookingId(e.target.value)}
            >
              <option value="">Selecciona una contratación</option>
              {(bookings.data ?? []).map((b: any) => (
                <option key={b.id} value={b.id}>
                  {b.title}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className={label}>Importe devuelto (COP)</span>
            <input
              required
              type="number"
              min="1"
              step="1000"
              className={input}
              value={refundAmount}
              onChange={(e) => setRefundAmount(e.target.value)}
            />
          </label>
          <label className="block">
            <span className={label}>Referencia de operación</span>
            <input
              required
              className={input}
              value={refundReference}
              onChange={(e) => setRefundReference(e.target.value)}
            />
          </label>
          <label className="block">
            <span className={label}>Comprobante (URL obligatoria)</span>
            <input
              required
              type="url"
              className={input}
              value={refundEvidence}
              onChange={(e) => setRefundEvidence(e.target.value)}
              placeholder="https://…"
            />
          </label>
          <label className="block">
            <span className={label}>Observaciones</span>
            <textarea
              rows={2}
              className={input}
              value={refundNotes}
              onChange={(e) => setRefundNotes(e.target.value)}
            />
          </label>
          {reembolsar.error && <ErrorCaja error={reembolsar.error} />}
          <button disabled={reembolsar.isPending || !bookingId} className="cc-boton w-full">
            {reembolsar.isPending ? "Registrando…" : "Confirmar devolución"}
          </button>
          <p className="text-[10px] text-(--cc-suave)">
            No se marca como reembolsado hasta registrar el importe y la evidencia. El servidor
            impide devolver más del saldo pendiente.
          </p>
          <div className="mt-5 border-t border-white/10 pt-4">
            <p className="mb-2 text-[10px] uppercase tracking-[.16em] text-(--cc-acento)">
              Retención de anticipo del contratante
            </p>
            <p className="mb-3 text-xs text-(--cc-suave)">
              Úsalo únicamente si el contratante canceló, rechazó reagendar y la retención está
              permitida por el contrato aceptado.
            </p>
            <div className="space-y-2">
              <input
                type="number"
                min="1"
                step="1000"
                className={input}
                value={retainAmount}
                onChange={(e) => setRetainAmount(e.target.value)}
                placeholder="Importe a retener (COP)"
              />
              <input
                className={input}
                value={retainReference}
                onChange={(e) => setRetainReference(e.target.value)}
                placeholder="Referencia / acuerdo"
              />
              <textarea
                rows={2}
                className={input}
                value={retainNotes}
                onChange={(e) => setRetainNotes(e.target.value)}
                placeholder="Documenta que el cliente rechazó reagendar y referencia la cláusula aceptada"
              />
              <button
                type="button"
                disabled={
                  retener.isPending ||
                  !bookingId ||
                  !retainAmount ||
                  !retainReference ||
                  retainNotes.trim().length < 3
                }
                onClick={() => {
                  if (
                    confirm("¿Confirmas la retención del anticipo conforme al contrato aceptado?")
                  )
                    retener.mutate();
                }}
                className="cc-boton w-full"
              >
                {retener.isPending ? "Registrando…" : "Registrar retención"}
              </button>
              {retener.error && <ErrorCaja error={retener.error} />}
            </div>
          </div>
        </form>
      </div>
      {bookings.error && (
        <div className="mt-3">
          <ErrorCaja error={bookings.error} />
        </div>
      )}
    </Panel>
  );
}

function CalendarioEventos() {
  const [mes, setMes] = useState(
    () => new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  );
  const [dia, setDia] = useState("");
  const q = useQuery({
    queryKey: ["admin", "control", "event"],
    queryFn: () => adminControlListar({ data: { resource: "event" } }),
    retry: false,
  });
  const primero = new Date(mes.getFullYear(), mes.getMonth(), 1);
  const inicio = new Date(primero);
  inicio.setDate(1 - primero.getDay());
  const dias = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    return d;
  });
  const porDia = new Map<string, any[]>();
  for (const e of q.data ?? []) {
    if (!e.event_date) continue;
    const k = new Date(e.event_date).toLocaleDateString("en-CA");
    porDia.set(k, [...(porDia.get(k) ?? []), e]);
  }
  const key = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const elegidos = porDia.get(dia) ?? [];
  return (
    <Panel
      titulo="Calendario de eventos"
      subtitulo="Agenda basada en las fechas de los eventos vinculados a sus contrataciones."
    >
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          className="rounded-full border border-white/15 px-3 py-2 text-xs text-jp-plata"
          onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() - 1, 1))}
        >
          ← Mes anterior
        </button>
        <p className="text-sm font-semibold text-jp-hielo first-letter:uppercase">
          {mes.toLocaleDateString("es-CO", { month: "long", year: "numeric" })}
        </p>
        <button
          type="button"
          className="rounded-full border border-white/15 px-3 py-2 text-xs text-jp-plata"
          onClick={() => setMes(new Date(mes.getFullYear(), mes.getMonth() + 1, 1))}
        >
          Mes siguiente →
        </button>
      </div>
      {q.isLoading ? (
        <div className="mt-3">
          <Cargando />
        </div>
      ) : q.error ? (
        <div className="mt-3">
          <ErrorCaja error={q.error} />
        </div>
      ) : (
        <>
          <div className="mt-3 grid grid-cols-7 gap-1 text-center">
            {["D", "L", "M", "M", "J", "V", "S"].map((d, i) => (
              <span key={`${d}-${i}`} className="py-2 text-[10px] text-(--cc-suave)">
                {d}
              </span>
            ))}
            {dias.map((d) => {
              const k = key(d);
              const n = porDia.get(k)?.length ?? 0;
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setDia(k)}
                  className={`min-h-12 rounded-lg border p-1 text-xs ${d.getMonth() !== mes.getMonth() ? "border-transparent text-(--cc-suave)/40" : "border-white/10 text-jp-plata"} ${dia === k ? "bg-(--cc-acento) text-black" : "bg-white/[.025]"}`}
                >
                  {d.getDate()}
                  {n > 0 && (
                    <span
                      className={`mx-auto mt-1 block h-1.5 w-1.5 rounded-full ${dia === k ? "bg-black" : "bg-(--cc-acento)"}`}
                      title={`${n} evento(s)`}
                    />
                  )}
                </button>
              );
            })}
          </div>
          <div className="mt-4 border-t border-white/10 pt-3">
            <p className="text-[10px] uppercase tracking-[.16em] text-(--cc-acento)">
              {dia
                ? new Date(dia + "T12:00:00").toLocaleDateString("es-CO", { dateStyle: "full" })
                : "Selecciona un día"}
            </p>
            {dia && elegidos.length === 0 && (
              <p className="mt-2 text-xs text-(--cc-suave)">
                No hay eventos registrados para esta fecha.
              </p>
            )}
            {elegidos.map((e: any) => (
              <div key={e.id} className="mt-2 flex flex-wrap justify-between gap-2 cc-ficha p-3">
                <div>
                  <p className="text-sm text-jp-hielo">{e.title}</p>
                  <p className="text-xs text-(--cc-suave)">{e.payload?.description ?? ""}</p>
                </div>
                <Insignia texto={e.event_status ?? e.status} />
              </div>
            ))}
          </div>
        </>
      )}
    </Panel>
  );
}
