import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { SlidersHorizontal } from "lucide-react";

/** Selector segmentado (vista Tablero/Lista, secciones de un módulo…). */
export function Palanca<T extends string>({
  opciones,
  valor,
  onCambiar,
  etiqueta,
}: {
  opciones: readonly (readonly [T, string])[];
  valor: T;
  onCambiar: (v: T) => void;
  etiqueta: string;
}) {
  return (
    <div className="cc-palanca print:hidden" role="group" aria-label={etiqueta}>
      {opciones.map(([id, nombre]) => (
        <button key={id} type="button" aria-pressed={valor === id} onClick={() => onCambiar(id)}>
          {nombre}
        </button>
      ))}
    </div>
  );
}

export function Interruptor({
  activo,
  onCambiar,
  texto,
  color,
}: {
  activo: boolean;
  onCambiar: (v: boolean) => void;
  texto: string;
  color?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => onCambiar(!activo)}
      className="cc-interruptor"
      style={color ? ({ "--tono": color } as React.CSSProperties) : undefined}
    >
      <span className="cc-riel" aria-hidden="true">
        <span />
      </span>
      {texto}
    </button>
  );
}

/** Rueda de periodo: clic para avanzar; flechas del teclado para subir o bajar. */
export function RuedaPeriodo({
  opciones,
  valor,
  onCambiar,
}: {
  opciones: readonly (readonly [number, string])[];
  valor: number;
  onCambiar: (v: number) => void;
}) {
  const i = Math.max(
    0,
    opciones.findIndex(([d]) => d === valor),
  );
  const ir = (n: number) => onCambiar(opciones[(n + opciones.length) % opciones.length]![0]);
  const tecla = (e: KeyboardEvent) => {
    const paso = ["ArrowRight", "ArrowUp"].includes(e.key)
      ? 1
      : ["ArrowLeft", "ArrowDown"].includes(e.key)
        ? -1
        : 0;
    if (!paso) return;
    e.preventDefault();
    onCambiar(opciones[Math.min(opciones.length - 1, Math.max(0, i + paso))]![0]);
  };
  const giro = -135 + (270 * i) / Math.max(1, opciones.length - 1);
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        role="slider"
        aria-label="Periodo"
        aria-valuemin={0}
        aria-valuemax={opciones.length - 1}
        aria-valuenow={i}
        aria-valuetext={opciones[i]![1]}
        onClick={() => ir(i + 1)}
        onKeyDown={tecla}
        className="cc-rueda"
        style={{ "--avance": `${giro + 135}deg` } as React.CSSProperties}
      >
        <span style={{ transform: `rotate(${giro}deg)` }} />
      </button>
      <div>
        <p className="text-[10px] uppercase tracking-[0.2em] text-(--cc-suave)">Periodo</p>
        <p className="font-display text-lg font-bold text-jp-hielo">{opciones[i]![1]}</p>
      </div>
    </div>
  );
}

export interface Apariencia {
  vidrio: number;
  luz: number;
  animaciones: boolean;
  ayudas: boolean;
  compacta: boolean;
}
const BASE: Apariencia = { vidrio: 50, luz: 60, animaciones: true, ayudas: true, compacta: false };
const CLAVE = "jp-admin-apariencia";

/** Preferencias visuales; se guardan solo en este navegador. */
export function useApariencia() {
  const [ap, setAp] = useState<Apariencia>(BASE);
  useEffect(() => {
    try {
      const g = localStorage.getItem(CLAVE);
      if (g) setAp({ ...BASE, ...(JSON.parse(g) as Partial<Apariencia>) });
    } catch {
      /* sin almacenamiento: se usan los valores de fábrica */
    }
  }, []);
  const cambiar = (c: Partial<Apariencia>) =>
    setAp((a) => {
      const n = { ...a, ...c };
      try {
        localStorage.setItem(CLAVE, JSON.stringify(n));
      } catch {
        /* sin almacenamiento */
      }
      return n;
    });
  return [ap, cambiar] as const;
}

function Ajuste({
  etiqueta,
  ayuda,
  valor,
  onCambiar,
}: {
  etiqueta: string;
  ayuda: string;
  valor: number;
  onCambiar: (v: number) => void;
}) {
  return (
    <label className="cc-apar-ajuste">
      <span className="cc-apar-fila">
        <span>{etiqueta}</span>
        <output>{valor}%</output>
      </span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={valor}
        aria-valuetext={`${valor}%`}
        onChange={(e) => onCambiar(Number(e.target.value))}
      />
      <small>{ayuda}</small>
    </label>
  );
}

/** Contenido de las opciones de vista: efectos de luz, efectos de vidrio y vista compacta. */
function ContenidoApariencia({
  ap,
  cambiar,
}: {
  ap: Apariencia;
  cambiar: (c: Partial<Apariencia>) => void;
}) {
  return (
    <>
      <section>
        <h3>Efectos de luz</h3>
        <Ajuste
          etiqueta="Intensidad"
          ayuda="Brillo de los LED, anillos y resplandores."
          valor={ap.luz}
          onCambiar={(v) => cambiar({ luz: v })}
        />
        <Interruptor
          texto="Animaciones"
          activo={ap.animaciones}
          onCambiar={(v) => cambiar({ animaciones: v })}
        />
      </section>
      <section>
        <h3>Efectos de vidrio</h3>
        <Ajuste
          etiqueta="Vidrio"
          ayuda="Opacidad y desenfoque de los paneles."
          valor={ap.vidrio}
          onCambiar={(v) => cambiar({ vidrio: v })}
        />
      </section>
      <section>
        <h3>Vista</h3>
        <Interruptor
          texto="Vista compacta"
          activo={ap.compacta}
          onCambiar={(v) => cambiar({ compacta: v })}
        />
        <Interruptor
          texto="Ayudas"
          activo={ap.ayudas}
          onCambiar={(v) => cambiar({ ayudas: v })}
        />
      </section>
    </>
  );
}

/** Panel de apariencia en línea; el botón que lo muestra u oculta lo gestiona quien lo usa. */
export function PanelApariencia({
  ap,
  cambiar,
}: {
  ap: Apariencia;
  cambiar: (c: Partial<Apariencia>) => void;
}) {
  return (
    <div
      role="region"
      aria-label="Opciones de vista"
      className="cc-panel cc-apar-menu cc-apar-panel print:hidden"
    >
      <ContenidoApariencia ap={ap} cambiar={cambiar} />
    </div>
  );
}

/**
 * Opciones de vista ocultas tras un icono: efectos de luz, efectos de vidrio y vista compacta.
 * Se cierra con Escape, al pulsar fuera o al volver a pulsar el icono.
 */
export function MenuApariencia({
  ap,
  cambiar,
}: {
  ap: Apariencia;
  cambiar: (c: Partial<Apariencia>) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: Event) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [abierto]);

  return (
    <div ref={caja} className="cc-apar print:hidden">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-label="Opciones de vista"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-controls={id}
        title="Opciones de vista"
        className="cc-boton !px-3"
      >
        <SlidersHorizontal size={15} aria-hidden="true" />
      </button>
      {abierto && (
        <div id={id} role="dialog" aria-label="Opciones de vista" className="cc-panel cc-apar-menu">
          <ContenidoApariencia ap={ap} cambiar={cambiar} />
        </div>
      )}
    </div>
  );
}
