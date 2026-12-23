import type { ReactNode } from "react";

import { etiqueta, etiquetaColumna, mensajeError, valorExportado } from "@/lib/etiquetas";
export const fechaHora = (iso: string) =>
  iso
    ? new Date(iso).toLocaleString("es-CO", {
        timeZone: "America/Bogota",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : "—";
export const fechaDia = (iso: string) =>
  iso
    ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("es-CO", {
        timeZone: "America/Bogota",
        dateStyle: "medium",
      })
    : "—";
export const pesos = (n: number | null | undefined) =>
  n == null
    ? "—"
    : n.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });

export function Panel({
  titulo,
  subtitulo,
  accion,
  children,
  className = "",
}: {
  titulo?: string;
  subtitulo?: string;
  accion?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`cc-panel min-w-0 p-4 sm:p-5 ${className}`}>
      {(titulo || accion) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {titulo && (
              <h3 className="font-display text-sm font-bold uppercase tracking-wide text-jp-hielo">
                {titulo}
              </h3>
            )}
            {subtitulo && <p className="mt-0.5 text-xs text-(--cc-suave)">{subtitulo}</p>}
          </div>
          {accion}
        </header>
      )}
      {children}
    </section>
  );
}

export function Kpi({
  titulo,
  valor,
  previo,
  nota,
}: {
  titulo: string;
  valor: number | string;
  previo?: number;
  nota?: string;
}) {
  const actual = typeof valor === "number" ? valor : NaN;
  const delta =
    previo !== undefined && previo > 0 && !Number.isNaN(actual)
      ? Math.round(((actual - previo) / previo) * 100)
      : null;
  return (
    <div className="cc-panel min-w-0 p-4">
      <p className="truncate text-[11px] uppercase tracking-[0.18em] text-(--cc-suave)">{titulo}</p>
      <p className="font-display mt-1 text-3xl font-bold text-jp-hielo">
        {typeof valor === "number" ? valor.toLocaleString("es-CO") : valor}
      </p>
      {delta !== null ? (
        <p className={`mt-1 text-xs ${delta >= 0 ? "text-emerald-400" : "text-red-400"}`}>
          {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}% vs. periodo anterior
        </p>
      ) : (
        nota && <p className="mt-1 text-xs text-(--cc-suave)">{nota}</p>
      )}
    </div>
  );
}

const TONOS: Record<string, string> = {
  nuevo: "border-amber-300/50 bg-amber-300/15 text-amber-200",
  leido: "border-white/20 bg-white/10 text-jp-plata",
  contactado: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  respondido: "border-sky-400/40 bg-sky-400/10 text-sky-300",
  cotizado: "border-violet-400/40 bg-violet-400/10 text-violet-300",
  confirmado: "border-emerald-400/40 bg-emerald-400/10 text-emerald-300",
  perdido: "border-red-400/40 bg-red-400/10 text-red-300",
  descartado: "border-red-400/40 bg-red-400/10 text-red-300",
  archivado: "border-white/15 bg-white/5 text-(--cc-suave)",
};
export const Insignia = ({ texto }: { texto: string }) => (
  <span
    className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.14em] ${TONOS[texto] ?? TONOS["leido"]}`}
  >
    {etiqueta(texto)}
  </span>
);

export const Vacio = ({ texto = "Aún no hay datos en este periodo." }: { texto?: string }) => (
  <p className="rounded-2xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-(--cc-suave)">
    {texto}
  </p>
);

export const ErrorCaja = ({ error }: { error: unknown }) => (
  <p className="rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-200">
    {mensajeError(error, "No se pudo cargar la información.")}
  </p>
);

export const Cargando = () => (
  <p className="py-10 text-center text-sm text-(--cc-suave)">Cargando…</p>
);

/** Descarga un informe CSV (con BOM para que Excel respete las tildes). */
export function descargarCSV(nombre: string, filas: Record<string, unknown>[]) {
  if (!filas.length) return;
  const cols = Object.keys(filas[0]!);
  const esc = (v: unknown) =>
    `"${String(v ?? "")
      .replace(/"/g, '""')
      .replace(/\r?\n/g, " ")}"`;
  const csv = [
    cols.map((c) => esc(etiquetaColumna(c))).join(","),
    ...filas.map((f) => cols.map((c) => esc(valorExportado(f[c]))).join(",")),
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: `${nombre}-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const BotonSec = ({
  children,
  onClick,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}) => (
  <button type="button" onClick={onClick} disabled={disabled} className="cc-boton print:hidden">
    {children}
  </button>
);
