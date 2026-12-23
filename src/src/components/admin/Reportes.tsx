/* eslint-disable @typescript-eslint/no-explicit-any -- filas genéricas de admin_control_records (payload jsonb) */
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { adminControlListar, adminMovimientosListar, adminCRMListar } from "@/lib/admin.functions";
import { BotonSec, Cargando, ErrorCaja, Panel, descargarCSV } from "./ui";

const recursos = ["contract", "booking", "event", "incident"] as const;
export function Reportes() {
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const clientes = useQuery({
    queryKey: ["admin", "crm", "clientes"],
    queryFn: () => adminCRMListar(),
    retry: false,
  });
  const movimientos = useQuery({
    queryKey: ["admin", "money"],
    queryFn: () => adminMovimientosListar({ data: {} }),
    retry: false,
  });
  const contratos = useQuery({
    queryKey: ["admin", "control", "contract"],
    queryFn: () => adminControlListar({ data: { resource: "contract" } }),
    retry: false,
  });
  const bookings = useQuery({
    queryKey: ["admin", "control", "booking"],
    queryFn: () => adminControlListar({ data: { resource: "booking" } }),
    retry: false,
  });
  const eventos = useQuery({
    queryKey: ["admin", "control", "event"],
    queryFn: () => adminControlListar({ data: { resource: "event" } }),
    retry: false,
  });
  const incidencias = useQuery({
    queryKey: ["admin", "control", "incident"],
    queryFn: () => adminControlListar({ data: { resource: "incident" } }),
    retry: false,
  });
  const filtrar = (rows: any[]) =>
    rows.filter((r) => {
      const d = r.occurred_at || r.event_date || r.created_at;
      if (!d) return !desde && !hasta;
      const t = new Date(d).getTime();
      return (
        (!desde || t >= new Date(desde + "T00:00:00").getTime()) &&
        (!hasta || t <= new Date(hasta + "T23:59:59").getTime())
      );
    });
  const datos = useMemo(
    () => ({
      clientes: filtrar(clientes.data ?? []),
      movimientos: filtrar(movimientos.data ?? []),
      contratos: filtrar(contratos.data ?? []),
      contrataciones: filtrar(bookings.data ?? []),
      eventos: filtrar(eventos.data ?? []),
      incidencias: filtrar(incidencias.data ?? []),
    }),
    [
      clientes.data,
      movimientos.data,
      contratos.data,
      bookings.data,
      eventos.data,
      incidencias.data,
      desde,
      hasta,
    ],
  );
  const error = [
    clientes.error,
    movimientos.error,
    contratos.error,
    bookings.error,
    eventos.error,
    incidencias.error,
  ].find(Boolean);
  const cargando = [
    clientes.isLoading,
    movimientos.isLoading,
    contratos.isLoading,
    bookings.isLoading,
    eventos.isLoading,
    incidencias.isLoading,
  ].some(Boolean);
  if (cargando) return <Cargando />;
  if (error) return <ErrorCaja error={error} />;
  const exportar = (key: keyof typeof datos, nombre: string) =>
    descargarCSV(`jp-wisleys-${nombre}`, datos[key] as unknown as Record<string, unknown>[]);
  return (
    <div className="space-y-4">
      <Panel
        titulo="Reportes y exportación"
        subtitulo="Exporta datos operativos y financieros reales. Los archivos CSV se pueden abrir en Excel; usa imprimir para guardar el informe como PDF."
      >
        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label className="text-xs text-(--cc-suave)">
            Desde
            <input
              type="date"
              className="mt-1 block w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-jp-hielo"
              value={desde}
              onChange={(e) => setDesde(e.target.value)}
            />
          </label>
          <label className="text-xs text-(--cc-suave)">
            Hasta
            <input
              type="date"
              className="mt-1 block w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-jp-hielo"
              value={hasta}
              onChange={(e) => setHasta(e.target.value)}
            />
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["clientes", "Clientes"],
              ["contratos", "Contratos"],
              ["contrataciones", "Contrataciones"],
              ["eventos", "Eventos"],
              ["incidencias", "Cancelaciones y reprogramaciones"],
              ["movimientos", "Movimientos financieros"],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="cc-ficha p-3">
              <p className="text-sm font-medium text-jp-hielo">{label}</p>
              <p className="mt-1 text-xs text-(--cc-suave)">
                {datos[key].length} registros en el período
              </p>
              <button
                type="button"
                onClick={() => exportar(key, key)}
                disabled={!datos[key].length}
                className="cc-boton mt-3"
              >
                Exportar CSV
              </button>
            </div>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <BotonSec onClick={() => window.print()}>Imprimir / Guardar PDF</BotonSec>
        </div>
      </Panel>
    </div>
  );
}
