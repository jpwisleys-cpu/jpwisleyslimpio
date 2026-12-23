import { useState, type ReactNode } from "react";
import { mensajeError } from "@/lib/etiquetas";

export const campo = "w-full px-3 py-2 text-sm";

export function csv(nombre: string, filas: (string | number)[][]) {
  // Las celdas que empiezan como fórmula se neutralizan antes de abrirlas en una hoja de cálculo.
  const celda = (v: string | number) => {
    const t = String(v);
    return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`;
  };
  const url = URL.createObjectURL(
    new Blob(["\uFEFF" + filas.map((f) => f.map(celda).join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = `${nombre}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Ejecuta una acción real: estado ocupado, mensaje de error y refresco al terminar. */
export function useAccion(refrescar: () => void) {
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const ejecutar = async (fn: () => Promise<unknown>, exito = "") => {
    setOcupado(true);
    setError("");
    setOk("");
    try {
      await fn();
      setOk(exito);
      refrescar();
    } catch (e) {
      setError(mensajeError(e, "No se pudo completar la acción."));
    } finally {
      setOcupado(false);
    }
  };
  const aviso: ReactNode = error ? (
    <p
      role="alert"
      className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-xs text-red-200"
    >
      {error}
    </p>
  ) : ok ? (
    <p
      role="status"
      className="rounded-xl border border-emerald-300/25 bg-emerald-300/[0.06] px-3 py-2 text-xs text-emerald-100"
    >
      {ok}
    </p>
  ) : null;
  return { ocupado, ejecutar, aviso };
}

export function Buscador({
  valor,
  onCambiar,
  texto,
}: {
  valor: string;
  onCambiar: (v: string) => void;
  texto: string;
}) {
  return (
    <input
      className="min-w-40 flex-1 px-3 py-2 text-sm"
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
      placeholder={texto}
      aria-label={texto}
    />
  );
}

export function Selector({
  etiqueta,
  valor,
  onCambiar,
  opciones,
}: {
  etiqueta: string;
  valor: string;
  onCambiar: (v: string) => void;
  opciones: (readonly [string, string])[];
}) {
  return (
    <select
      className="px-3 py-2 text-sm"
      aria-label={etiqueta}
      value={valor}
      onChange={(e) => onCambiar(e.target.value)}
    >
      {opciones.map(([v, t]) => (
        <option key={v} value={v}>
          {t}
        </option>
      ))}
    </select>
  );
}

export function Tabla({
  cabeceras,
  filas,
  vacio,
}: {
  cabeceras: string[];
  filas: { id: string; celdas: ReactNode[] }[];
  vacio: string;
}) {
  if (!filas.length) return <p className="py-6 text-center text-xs text-(--cc-suave)">{vacio}</p>;
  return (
    <div className="max-h-[60vh] overflow-auto">
      <table className="w-full min-w-[560px] text-left text-xs">
        <thead>
          <tr>
            {cabeceras.map((c) => (
              <th key={c} className="p-2 text-[10px] uppercase text-(--cc-suave)">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {filas.map((f) => (
            <tr key={f.id} className="border-b border-white/5">
              {f.celdas.map((c, i) => (
                <td key={i} className="p-2 align-top">
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Cifra = ({
  titulo,
  valor,
  nota,
}: {
  titulo: string;
  valor: string | number;
  nota?: string;
}) => (
  <div className="cc-panel min-w-0 p-3">
    <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-(--cc-suave)">
      {titulo}
    </p>
    <p className="font-display mt-1 text-2xl font-bold">{valor}</p>
    {nota && <p className="text-[10px] text-(--cc-suave)">{nota}</p>}
  </div>
);
