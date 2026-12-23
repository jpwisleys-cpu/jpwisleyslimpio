import { useState, type ChangeEvent, type ReactNode } from "react";
import { FIRMA_JP, FIRMA_JP_ALTO, FIRMA_JP_ANCHO } from "@/lib/datos-jp";

export const CLASE_CAMPO =
  "campo-cristal w-full rounded-xl px-4 py-3 text-base text-jp-hielo placeholder:text-jp-humo transition-colors focus:border-jp-plata focus:outline-none";

export const BOTON_PRINCIPAL =
  "boton-cristal-claro inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-jp-negro transition-all hover:-translate-y-0.5 active:scale-95";
export const BOTON_VIDRIO =
  "glass inline-flex items-center justify-center gap-2 rounded-full px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-jp-hielo transition-all hover:bg-white/10 active:scale-95";

export function EncabezadoSeccion({
  id,
  kicker,
  titulo,
  subtitulo,
}: {
  id?: string;
  kicker: string;
  titulo: string;
  subtitulo?: string;
}) {
  return (
    <div className="revelar mb-4 max-w-3xl" id={id}>
      <p className="mb-2 text-[11px] uppercase tracking-[0.35em] text-jp-champan">{kicker}</p>
      <h2 className="font-display text-3xl font-bold uppercase leading-tight tracking-tight text-jp-hielo sm:text-5xl">
        {titulo}
      </h2>
      {subtitulo ? (
        <p className="mt-3 text-sm uppercase tracking-[0.25em] text-jp-humo">{subtitulo}</p>
      ) : null}
    </div>
  );
}

export function Seccion({ id, children }: { id: string; children: ReactNode }) {
  return (
    <section id={id} className="relative scroll-mt-20 px-4 py-5 sm:px-8 sm:py-7">
      <div className="mx-auto max-w-6xl">{children}</div>
    </section>
  );
}

export function Campo({
  etiqueta,
  valor,
  onChange,
  tipo = "text",
  area = false,
  requerido = false,
  placeholder,
  error,
  maxLength,
}: {
  etiqueta: string;
  valor: string;
  onChange: (v: string) => void;
  tipo?: string;
  area?: boolean;
  requerido?: boolean;
  placeholder?: string;
  error?: string | undefined;
  maxLength?: number;
}) {
  const manejar = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    onChange(e.target.value);
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-jp-plata">
        {etiqueta}
        {requerido ? <span className="text-red-300"> *</span> : null}
      </span>
      {area ? (
        <textarea
          className={CLASE_CAMPO}
          rows={4}
          maxLength={maxLength}
          required={requerido}
          aria-invalid={Boolean(error)}
          value={valor}
          onChange={manejar}
          placeholder={placeholder ?? ""}
        />
      ) : (
        <input
          className={CLASE_CAMPO}
          type={tipo}
          required={requerido}
          aria-invalid={Boolean(error)}
          maxLength={maxLength}
          value={valor}
          onChange={manejar}
          placeholder={placeholder ?? ""}
        />
      )}
      {error ? <span className="mt-1 block text-xs text-red-300">{error}</span> : null}
    </label>
  );
}

export function useFormulario<T extends Record<string, string>>(inicial: T) {
  const [valores, setValores] = useState<T>(inicial);
  const poner = (k: keyof T) => (v: string) => setValores((p) => ({ ...p, [k]: v }));
  return { valores, poner, setValores };
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <img
      src="/subida-83ab2bd4.png"
      alt="JP WISLEYS"
      className={`h-9 w-auto object-contain ${className}`}
    />
  );
}

/** Firma de JP WISLEYS (sticker premium sin fondo). Úsala en cualquier sección: el tamaño se controla con el ancho del contenedor o con className. */
export function FirmaJP({
  className = "",
  eager = false,
}: {
  className?: string;
  eager?: boolean;
}) {
  return (
    <img
      src={FIRMA_JP}
      alt="Firma de JP WISLEYS"
      width={FIRMA_JP_ANCHO}
      height={FIRMA_JP_ALTO}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      draggable={false}
      className={`firma-jp ${className}`.trim()}
    />
  );
}
