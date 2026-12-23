import { useMemo, useState, type CSSProperties } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { adminActualizar } from "@/lib/admin.functions";
import {
  ESTADOS_MENSAJE,
  ESTADOS_PROPUESTA,
  type MensajeAdmin,
  type PropuestaAdmin,
  type TipoLead,
} from "@/lib/admin-tipos";
import { nombreFuente } from "@/lib/fuentes";
import { useLista } from "./datos";
import { etiqueta, mensajeError } from "@/lib/etiquetas";
import { Palanca } from "./controles";
import {
  BotonSec,
  Cargando,
  ErrorCaja,
  Insignia,
  Panel,
  Vacio,
  descargarCSV,
  fechaDia,
  fechaHora,
  pesos,
} from "./ui";

type Fila = MensajeAdmin | PropuestaAdmin;
const TONO_ETAPA: Record<string, string> = {
  nuevo: "#3b82f6",
  contactado: "#22d3ee",
  cotizado: "#a78bfa",
  confirmado: "#34d399",
  perdido: "#fb6371",
  descartado: "#94a3b8",
};
const esPropuesta = (f: Fila): f is PropuestaAdmin => "fechaEvento" in f;
const waLink = (tel: string) => {
  const d = tel.replace(/\D/g, "");
  return `https://wa.me/${d.length === 10 ? `57${d}` : d}`;
};

export function GestionLeads({ tipo }: { tipo: TipoLead }) {
  const { data, error, isLoading } = useLista(tipo);
  const [filtro, setFiltro] = useState("todos");
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const [vista, setVista] = useState<"tablero" | "lista">("tablero");
  const estados = tipo === "mensajes" ? ESTADOS_MENSAJE : ESTADOS_PROPUESTA;

  const items: Fila[] = useMemo(() => {
    const todos = (data?.items ?? []) as Fila[];
    const q = busca.trim().toLowerCase();
    return todos.filter(
      (f) =>
        (filtro === "todos" || f.estado === filtro) &&
        (!q || JSON.stringify(f).toLowerCase().includes(q)),
    );
  }, [data, filtro, busca]);
  const actual = items.find((f) => f.id === sel) ?? null;

  if (isLoading) return <Cargando />;
  if (error) return <ErrorCaja error={error} />;

  const exportar = () =>
    descargarCSV(
      tipo,
      items.map((f) =>
        esPropuesta(f)
          ? {
              fecha: f.fecha,
              estado: f.estado,
              nombre: f.nombre,
              empresa: f.empresa,
              whatsapp: f.whatsapp,
              correo: f.correo,
              tipo: f.tipo,
              ciudad: f.ciudad,
              departamento: f.departamento,
              lugar: f.lugar,
              fecha_evento: f.fechaEvento,
              hora: f.hora,
              duracion: f.duracion,
              asistentes: f.asistentes,
              monto_cotizado: f.monto ?? "",
              fuente: nombreFuente(f.fuente),
              notas: f.notas,
            }
          : {
              fecha: f.fecha,
              estado: f.estado,
              nombre: f.nombre,
              whatsapp: f.whatsapp,
              correo: f.correo,
              mensaje: f.mensaje,
              fuente: nombreFuente(f.fuente),
              notas: f.notas,
            },
      ),
    );

  const titulo = tipo === "mensajes" ? "Mensajes" : "Propuestas de contratación";
  const informe = <BotonSec onClick={exportar}>Informe CSV</BotonSec>;
  const buscador = (
    <input
      value={busca}
      onChange={(e) => setBusca(e.target.value)}
      placeholder="Buscar…"
      aria-label="Buscar"
      className="min-w-0 flex-1 px-4 py-2.5 text-sm"
    />
  );
  const palanca = tipo === "propuestas" && (
    <Palanca
      etiqueta="Forma de ver las propuestas"
      opciones={[
        ["tablero", "Tablero"],
        ["lista", "Lista"],
      ]}
      valor={vista}
      onCambiar={(v) => {
        setVista(v);
        setFiltro("todos");
      }}
    />
  );

  if (tipo === "propuestas" && vista === "tablero") {
    const conocidos: readonly string[] = ESTADOS_PROPUESTA;
    const otros = items.filter((f) => !conocidos.includes(f.estado));
    const columnas = [
      ...ESTADOS_PROPUESTA.map((e) => ({
        id: e as string,
        filas: items.filter((f) => f.estado === e),
      })),
      ...(otros.length ? [{ id: "otros", filas: otros }] : []),
    ];
    return (
      <div className="space-y-4">
        {palanca}
        <Panel titulo={titulo} subtitulo={`${items.length} resultado(s)`} accion={informe}>
          <div className="mb-3 flex">{buscador}</div>
          <div className="flex snap-x gap-3 overflow-x-auto pb-2">
            {columnas.map((c) => (
              <section
                key={c.id}
                className="cc-columna"
                style={{ "--tono": TONO_ETAPA[c.id] ?? "#929bbd" } as CSSProperties}
              >
                <h4>
                  {etiqueta(c.id)} <span className="text-(--cc-suave)">{c.filas.length}</span>
                </h4>
                <ul className="max-h-[60vh] space-y-2 overflow-y-auto">
                  {c.filas.map((f) => {
                    if (!esPropuesta(f)) return null;
                    const valor = f.monto ?? f.presupuesto;
                    return (
                      <li key={f.id}>
                        <button
                          type="button"
                          onClick={() => setSel(f.id)}
                          aria-pressed={sel === f.id}
                          className="cc-ficha w-full p-3 text-left"
                        >
                          <span className="block truncate text-sm font-semibold">{f.nombre}</span>
                          <span className="mt-1 block text-sm text-emerald-300">
                            {valor != null ? pesos(valor) : "Sin valor"}
                            {f.monto == null && valor != null && (
                              <span className="ml-1 text-[10px] text-(--cc-suave)">estimado</span>
                            )}
                          </span>
                          <span className="mt-1 block truncate text-xs text-jp-plata">
                            {fechaDia(f.fechaEvento)} · {f.ciudad}
                          </span>
                          <span className="block truncate text-[11px] text-(--cc-suave)">
                            {f.tipo} · {nombreFuente(f.fuente)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
        </Panel>
        {actual && (
          <div ref={(n) => n?.scrollIntoView?.({ block: "nearest" })} key={actual.id}>
            <Detalle fila={actual} tipo={tipo} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {palanca}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Panel
          titulo={titulo}
          subtitulo={`${items.length} resultado(s)`}
          accion={informe}
          className="self-start"
        >
          <div className="mb-3 flex flex-wrap gap-2">
            {buscador}
            <select
              value={filtro}
              onChange={(e) => setFiltro(e.target.value)}
              aria-label="Filtrar por estado"
              className="px-3 py-2 text-sm"
            >
              <option value="todos">Todos</option>
              {estados.map((e) => (
                <option key={e} value={e}>
                  {etiqueta(e)}
                </option>
              ))}
            </select>
          </div>
          {items.length === 0 ? (
            <Vacio texto="No hay registros con este filtro." />
          ) : (
            <ul className="max-h-[70vh] space-y-2 overflow-y-auto pr-1">
              {items.map((f) => (
                <li key={f.id}>
                  <button
                    type="button"
                    onClick={() => setSel(f.id)}
                    aria-pressed={sel === f.id}
                    className="cc-ficha w-full p-3 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-jp-hielo">{f.nombre}</span>
                      <Insignia texto={f.estado} />
                    </div>
                    <p className="mt-1 truncate text-xs text-jp-plata">
                      {esPropuesta(f)
                        ? `${f.tipo} · ${f.ciudad} · ${fechaDia(f.fechaEvento)}`
                        : f.mensaje || f.whatsapp}
                    </p>
                    <p className="mt-1 text-[11px] text-(--cc-suave)">
                      {fechaHora(f.fecha)} · {nombreFuente(f.fuente)}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        {actual ? (
          <Detalle key={actual.id} fila={actual} tipo={tipo} />
        ) : (
          <Panel className="hidden self-start xl:block">
            <Vacio texto="Selecciona un registro para ver el detalle." />
          </Panel>
        )}
      </div>
    </div>
  );
}

function Detalle({ fila, tipo }: { fila: Fila; tipo: TipoLead }) {
  const qc = useQueryClient();
  const [estado, setEstado] = useState(fila.estado);
  const [notas, setNotas] = useState(fila.notas);
  const [monto, setMonto] = useState(
    esPropuesta(fila) && fila.monto != null ? String(fila.monto) : "",
  );
  const estados = tipo === "mensajes" ? ESTADOS_MENSAJE : ESTADOS_PROPUESTA;
  const guardar = useMutation({
    mutationFn: () =>
      adminActualizar({
        data: {
          tipo,
          id: fila.id,
          estado,
          notas,
          ...(tipo === "propuestas"
            ? { monto: monto.trim() === "" ? null : Number(monto.replace(/[^\d.]/g, "")) }
            : {}),
        },
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin"] });
    },
  });
  const campos: [string, string][] = esPropuesta(fila)
    ? [
        ["WhatsApp", fila.whatsapp],
        ["Correo", fila.correo || "—"],
        ["Empresa", fila.empresa || "—"],
        ["Tipo de evento", fila.tipo],
        [
          "Presupuesto estimado",
          fila.presupuesto != null
            ? `${pesos(fila.presupuesto)}${fila.tarifa ? ` · ${fila.tarifa}` : ""}`
            : "—",
        ],
        ["Fecha del evento", `${fechaDia(fila.fechaEvento)} · ${fila.hora}`],
        ["Duración", fila.duracion],
        ["Asistentes", fila.asistentes || "—"],
        ["Lugar", fila.lugar],
        ["Dirección", `${fila.direccion}, ${fila.ciudad}, ${fila.departamento}, ${fila.pais}`],
        ["Observaciones", fila.observaciones || "—"],
        ["Origen", nombreFuente(fila.fuente)],
        ["Recibida", fechaHora(fila.fecha)],
      ]
    : [
        ["WhatsApp", fila.whatsapp || "—"],
        ...(fila.correo ? [["Correo", fila.correo] as [string, string]] : []),
        ...(fila.mensaje ? [["Mensaje", fila.mensaje] as [string, string]] : []),
        ["Origen", nombreFuente(fila.fuente)],
        ["Recibido", fechaHora(fila.fecha)],
      ];

  return (
    <Panel titulo={fila.nombre} accion={<Insignia texto={fila.estado} />} className="self-start">
      <dl className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
        {campos.map(([k, v]) => (
          <div
            key={k}
            className={`min-w-0 ${k === "Mensaje" || k === "Observaciones" || k === "Dirección" ? "sm:col-span-2" : ""}`}
          >
            <dt className="text-[11px] uppercase tracking-[0.16em] text-(--cc-suave)">{k}</dt>
            <dd className="mt-0.5 whitespace-pre-wrap break-words text-sm text-jp-hielo">{v}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 flex flex-wrap gap-2">
        {fila.whatsapp && (
          <a
            href={waLink(fila.whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-black"
          >
            Responder por WhatsApp
          </a>
        )}
        {fila.correo && (
          <a
            href={`mailto:${fila.correo}`}
            className="rounded-full border border-white/15 px-4 py-2 text-xs font-medium uppercase tracking-[0.12em] text-jp-hielo"
          >
            Enviar correo
          </a>
        )}
      </div>
      <div className="mt-5 grid gap-3 border-t border-white/10 pt-4 sm:grid-cols-2">
        <label className="text-xs text-(--cc-suave)">
          Estado
          <select
            value={estado}
            onChange={(e) => setEstado(e.target.value)}
            className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-jp-hielo"
          >
            {estados.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>
        </label>
        {tipo === "propuestas" && (
          <label className="text-xs text-(--cc-suave)">
            Valor cotizado (COP)
            {monto && !Number.isNaN(Number(monto)) ? ` · ${pesos(Number(monto))}` : ""}
            <input
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              inputMode="numeric"
              placeholder="Ej. 450000"
              className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-jp-hielo"
            />
          </label>
        )}
        <label className="text-xs text-(--cc-suave) sm:col-span-2">
          Notas internas
          <textarea
            value={notas}
            onChange={(e) => setNotas(e.target.value)}
            rows={3}
            maxLength={4000}
            className="mt-1 w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-jp-hielo"
          />
        </label>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={() => guardar.mutate()}
          disabled={guardar.isPending}
          className="cc-boton cc-primario "
        >
          {guardar.isPending ? "Guardando…" : "Guardar cambios"}
        </button>
        {guardar.isSuccess && <span className="text-xs text-emerald-400">Guardado</span>}
        {guardar.isError && (
          <span className="text-xs text-red-300">{mensajeError(guardar.error)}</span>
        )}
      </div>
    </Panel>
  );
}
