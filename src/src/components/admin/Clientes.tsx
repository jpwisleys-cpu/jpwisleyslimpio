import { useMemo, useState } from "react";
import { nombreFuente } from "@/lib/fuentes";
import { useClientes } from "./datos";
import {
  BotonSec,
  Cargando,
  ErrorCaja,
  Insignia,
  Panel,
  Vacio,
  descargarCSV,
  fechaHora,
  pesos,
} from "./ui";

export function Clientes() {
  const { data, error, isLoading } = useClientes();
  const [q, setQ] = useState("");
  const filas = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (data ?? []).filter((c) => !t || JSON.stringify(c).toLowerCase().includes(t));
  }, [data, q]);
  if (isLoading) return <Cargando />;
  if (error) return <ErrorCaja error={error} />;
  const total = (data ?? []).length;
  const confirmados = (data ?? []).filter((c) => c.confirmadas > 0).length;
  const ingresos = (data ?? []).reduce((s, c) => s + c.montoConfirmado, 0);
  return (
    <Panel
      titulo="Clientes y posibles clientes"
      subtitulo={`${total} contactos · ${confirmados} con contrato confirmado · ${pesos(ingresos)} confirmados`}
      accion={
        <BotonSec
          onClick={() =>
            descargarCSV(
              "clientes",
              filas.map((c) => ({
                nombre: c.nombre,
                empresa: c.empresa,
                whatsapp: c.whatsapp,
                correo: c.correo,
                ciudad: c.ciudad,
                propuestas: c.propuestas,
                mensajes: c.mensajes,
                confirmadas: c.confirmadas,
                monto_confirmado: c.montoConfirmado,
                mejor_estado: c.estado,
                fuente: nombreFuente(c.fuente),
                ultima_actividad: c.ultimaActividad,
              })),
            )
          }
        >
          Informe CSV
        </BotonSec>
      }
    >
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Buscar por nombre, ciudad, teléfono…"
        className="mb-3 w-full px-4 py-2.5 text-sm"
      />
      {filas.length === 0 ? (
        <Vacio texto="Todavía no hay clientes registrados." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-[0.14em] text-(--cc-suave)">
              <tr>
                <th className="py-2 pr-3">Cliente</th>
                <th className="px-3">Contacto</th>
                <th className="px-3">Ciudad</th>
                <th className="px-3 text-center">Prop.</th>
                <th className="px-3 text-center">Msj.</th>
                <th className="px-3">Estado</th>
                <th className="px-3">Origen</th>
                <th className="pl-3">Última actividad</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-jp-plata">
              {filas.map((c) => (
                <tr key={c.id}>
                  <td className="py-2 pr-3">
                    <span className="text-jp-hielo">{c.nombre}</span>
                    {c.empresa && (
                      <span className="block text-xs text-(--cc-suave)">{c.empresa}</span>
                    )}
                  </td>
                  <td className="px-3 text-xs">
                    {c.whatsapp || "—"}
                    <span className="block text-(--cc-suave)">{c.correo}</span>
                  </td>
                  <td className="px-3">{c.ciudad || "—"}</td>
                  <td className="px-3 text-center">{c.propuestas}</td>
                  <td className="px-3 text-center">{c.mensajes}</td>
                  <td className="px-3">
                    <Insignia texto={c.estado} />
                  </td>
                  <td className="px-3">{nombreFuente(c.fuente)}</td>
                  <td className="pl-3 text-xs">{fechaHora(c.ultimaActividad)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
