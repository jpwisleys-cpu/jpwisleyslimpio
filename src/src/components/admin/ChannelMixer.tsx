import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import { MODULOS, type Modulo, type Tab } from "./modulos";
import "./channel-mixer.css";

/* ------------------------------------------------------------------ */
/* Tipos: el mixer solo dibuja; todas las cifras vienen de DjControlCenter */
/* ------------------------------------------------------------------ */

export type EstadoCanal = "alerta" | "activo" | "apagado";

export interface FilaDato {
  etiqueta: string;
  valor: string;
  tono?: "sube" | "baja" | undefined;
  /** Índice de color (0..2) cuando la fila es una parte de una distribución. */
  marca?: number | undefined;
}

export type Visual =
  /** Barras verticales (actividad por día, espectro por hora). */
  | { tipo: "barras"; valores: number[]; leyenda: string; pico?: boolean | undefined }
  /** Forma de onda espejada (un valor por día). */
  | { tipo: "onda"; valores: number[]; leyenda: string }
  /** Curva de evolución. */
  | { tipo: "curva"; valores: number[]; leyenda: string }
  /** Ecualizador de columnas segmentadas con su cifra y su rótulo. */
  | {
      tipo: "ecualizador";
      columnas: { etiqueta: string; valor: number }[];
      max: number;
      leyenda: string;
    }
  /** Barra repartida en partes proporcionales. */
  | { tipo: "distribucion"; partes: number[]; leyenda: string }
  /** Indicador de señal de 5 barras. */
  | { tipo: "senal"; nivel: number; leyenda: string }
  /** Medidor horizontal segmentado. */
  | { tipo: "segmentos"; nivel: number; leyenda: string }
  /** Rótulos de las áreas del módulo (sin cifras). */
  | { tipo: "areas"; items: string[] };

export interface InfoCanal {
  dato: string;
  nota: string;
  estado: EstadoCanal;
  visual?: Visual | undefined;
  filas?: FilaDato[] | undefined;
}

export const ESTADO_TEXTO: Record<EstadoCanal, string> = {
  alerta: "Requiere atención",
  activo: "Al día",
  apagado: "Sin datos",
};

const c01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

/* ------------------------------------------------------------------ */
/* Visualizaciones                                                     */
/* ------------------------------------------------------------------ */

function Leyenda({ texto, vacio }: { texto: string; vacio?: boolean }) {
  return <p className="mx-leyenda">{vacio ? `${texto} · sin actividad` : texto}</p>;
}

function Barras({ valores, leyenda, pico }: { valores: number[]; leyenda: string; pico?: boolean }) {
  const max = Math.max(...valores, 0);
  const iPico = pico && max > 0 ? valores.indexOf(max) : -1;
  return (
    <div className="mx-vis" role="img" aria-label={leyenda}>
      <div className="mx-barras" aria-hidden="true">
        {valores.map((v, i) => (
          <i
            key={i}
            data-pico={i === iPico}
            style={{ "--h": Math.max(max ? v / max : 0, 0.06), "--i": i } as CSSProperties}
          />
        ))}
      </div>
      <Leyenda texto={leyenda} vacio={max === 0} />
    </div>
  );
}

function Onda({ valores, leyenda }: { valores: number[]; leyenda: string }) {
  const max = Math.max(...valores, 0);
  return (
    <div className="mx-vis" role="img" aria-label={leyenda}>
      <div className="mx-onda" aria-hidden="true">
        {valores.map((v, i) => (
          <i
            key={i}
            style={{ "--h": Math.max(max ? v / max : 0, 0.07), "--i": i } as CSSProperties}
          />
        ))}
      </div>
      <Leyenda texto={leyenda} vacio={max === 0} />
    </div>
  );
}

function Curva({ valores, leyenda }: { valores: number[]; leyenda: string }) {
  const id = useId();
  const max = Math.max(...valores, 0);
  const n = valores.length;
  const pts = valores.map((v, i) => ({
    x: n > 1 ? (i / (n - 1)) * 100 : 50,
    y: 36 - (max ? v / max : 0) * 32,
  }));
  // Curva suave: tangentes horizontales en el punto medio entre muestras.
  const linea = pts.reduce((d, p, i, a) => {
    if (i === 0) return `M${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    const q = a[i - 1]!;
    const mx = ((q.x + p.x) / 2).toFixed(2);
    return `${d} C${mx} ${q.y.toFixed(2)} ${mx} ${p.y.toFixed(2)} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
  }, "");
  const ultimo = pts[pts.length - 1];
  return (
    <div className="mx-vis" role="img" aria-label={leyenda}>
      <div className="mx-curva" aria-hidden="true">
        <svg viewBox="0 0 100 40" preserveAspectRatio="none">
          <defs>
            <linearGradient id={`mx-c-${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--tono)" stopOpacity="0.38" />
              <stop offset="100%" stopColor="var(--tono)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="0" y1="39" x2="100" y2="39" className="mx-curva-base" />
          {linea && (
            <>
              <path d={`${linea} L100 40 L0 40 Z`} fill={`url(#mx-c-${id})`} />
              <path d={linea} className="mx-curva-linea" />
            </>
          )}
        </svg>
        {ultimo && max > 0 && (
          <i className="mx-punto" style={{ left: `${ultimo.x}%`, top: `${(ultimo.y / 40) * 100}%` }} />
        )}
      </div>
      <Leyenda texto={leyenda} vacio={max === 0} />
    </div>
  );
}

const SEG_EQ = 8;
function Ecualizador({
  columnas,
  max,
  leyenda,
}: {
  columnas: { etiqueta: string; valor: number }[];
  max: number;
  leyenda: string;
}) {
  return (
    <div className="mx-vis" role="img" aria-label={`${leyenda}: ${columnas.map((c) => `${c.etiqueta} ${c.valor}`).join(", ")}`}>
      <div className="mx-eq" aria-hidden="true">
        {columnas.map((c, ci) => {
          const on = c.valor > 0 && max > 0 ? Math.max(1, Math.round(c01(c.valor / max) * SEG_EQ)) : 0;
          return (
            <div key={c.etiqueta} className="mx-eq-col">
              <span className="mx-eq-num font-display">{c.valor.toLocaleString("es-CO")}</span>
              <div className="mx-eq-seg">
                {Array.from({ length: SEG_EQ }, (_, i) => (
                  <span
                    key={i}
                    data-on={i < on}
                    style={{ "--i": i, "--c": ci } as CSSProperties}
                  />
                ))}
              </div>
              <span className="mx-eq-et">{c.etiqueta}</span>
            </div>
          );
        })}
      </div>
      <Leyenda texto={leyenda} />
    </div>
  );
}

function Distribucion({ partes, leyenda }: { partes: number[]; leyenda: string }) {
  const total = partes.reduce((s, v) => s + v, 0);
  return (
    <div className="mx-vis" role="img" aria-label={leyenda}>
      <div className="mx-dist" aria-hidden="true" data-vacio={total === 0}>
        {total === 0 ? (
          <span style={{ "--g": 1 } as CSSProperties} />
        ) : (
          partes.map((v, i) =>
            v > 0 ? <span key={i} data-p={i} style={{ "--g": v, "--i": i } as CSSProperties} /> : null,
          )
        )}
      </div>
      <Leyenda texto={leyenda} vacio={total === 0} />
    </div>
  );
}

function Senal({ nivel, leyenda }: { nivel: number; leyenda: string }) {
  const n = c01(nivel);
  const on = n > 0 ? Math.max(1, Math.round(n * 5)) : 0;
  return (
    <div className="mx-vis mx-vis-fila" role="img" aria-label={`${leyenda}: ${Math.round(n * 100)}%`}>
      <div className="mx-senal" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => (
          <i key={i} data-on={i < on} style={{ "--k": i } as CSSProperties} />
        ))}
      </div>
      <Leyenda texto={leyenda} />
    </div>
  );
}

function Segmentos({ nivel, leyenda }: { nivel: number; leyenda: string }) {
  const n = c01(nivel);
  const SEG = 20;
  const on = n > 0 ? Math.max(1, Math.round(n * SEG)) : 0;
  return (
    <div className="mx-vis" role="img" aria-label={`${leyenda}: ${Math.round(n * 100)}%`}>
      <div className="mx-seg" aria-hidden="true">
        {Array.from({ length: SEG }, (_, i) => (
          <span key={i} data-on={i < on} style={{ "--i": i } as CSSProperties} />
        ))}
      </div>
      <Leyenda texto={leyenda} />
    </div>
  );
}

function Visualizacion({ v }: { v: Visual }) {
  switch (v.tipo) {
    case "barras":
      return <Barras valores={v.valores} leyenda={v.leyenda} {...(v.pico ? { pico: true } : {})} />;
    case "onda":
      return <Onda valores={v.valores} leyenda={v.leyenda} />;
    case "curva":
      return <Curva valores={v.valores} leyenda={v.leyenda} />;
    case "ecualizador":
      return <Ecualizador columnas={v.columnas} max={v.max} leyenda={v.leyenda} />;
    case "distribucion":
      return <Distribucion partes={v.partes} leyenda={v.leyenda} />;
    case "senal":
      return <Senal nivel={v.nivel} leyenda={v.leyenda} />;
    case "segmentos":
      return <Segmentos nivel={v.nivel} leyenda={v.leyenda} />;
    case "areas":
      return (
        <ul className="mx-areas">
          {v.items.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      );
  }
}

/* ------------------------------------------------------------------ */
/* Interruptor estilo Apple (conectado a la apertura real del módulo)  */
/* ------------------------------------------------------------------ */

/**
 * Al activarlo se desliza la perilla y, tras la animación, abre el módulo con `onAbrir`
 * (la misma navegación que ya existía). No modifica ningún dato.
 */
function Interruptor({
  modulo,
  alerta,
  onAbrir,
}: {
  modulo: Modulo;
  alerta: boolean;
  onAbrir: () => void;
}) {
  const [on, setOn] = useState(false);
  const t = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (t.current) clearTimeout(t.current);
    },
    [],
  );
  const texto = on ? "Activado" : alerta ? "Requiere atención" : "Desactivado";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={`Abrir ${modulo.nombre}`}
      className="mx-sw"
      data-on={on}
      data-atencion={!on && alerta}
      onClick={() => {
        if (on) return;
        setOn(true);
        t.current = setTimeout(onAbrir, 320);
      }}
    >
      <span className="mx-sw-pista" aria-hidden="true">
        <span className="mx-sw-perilla" />
      </span>
      <span className="mx-sw-texto" aria-hidden="true">
        {texto}
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Tarjeta de canal                                                    */
/* ------------------------------------------------------------------ */

function Canal({
  n,
  modulo,
  info,
  ultimo,
  onAbrir,
}: {
  n: number;
  modulo: Modulo;
  info: InfoCanal;
  ultimo: boolean;
  onAbrir: () => void;
}) {
  const Icono = modulo.icono;
  return (
    <article
      className="mx-canal"
      data-estado={info.estado}
      data-ultimo={ultimo}
      style={{ "--tono": modulo.color, "--n": n } as CSSProperties}
    >
      <header className="mx-cab">
        <span className="mx-num font-display">{String(n).padStart(2, "0")}</span>
        <span
          className="dj-led"
          data-estado={info.estado}
          role="img"
          aria-label={ESTADO_TEXTO[info.estado]}
          title={ESTADO_TEXTO[info.estado]}
        />
      </header>

      <div className="mx-id">
        <span className="mx-icono" aria-hidden="true">
          <Icono size={18} />
        </span>
        <div className="min-w-0">
          <h3 className="mx-nombre font-display">{modulo.nombre}</h3>
          <p className="mx-desc">{modulo.descripcion}</p>
        </div>
      </div>

      <div className="mx-lectura">
        <p className="mx-dato font-display">{info.dato}</p>
        <p className="mx-nota">{info.nota}</p>
        {ultimo && <span className="mx-ultimo">Último abierto</span>}
      </div>

      <div className="mx-cuerpo">
        {info.visual && <Visualizacion v={info.visual} />}
        {info.filas && info.filas.length > 0 && (
          <dl className="mx-filas">
            {info.filas.map((f) => (
              <div key={f.etiqueta} data-marca={f.marca}>
                <dt>{f.etiqueta}</dt>
                <dd className={f.tono ? `mx-${f.tono}` : undefined}>{f.valor}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <footer className="mx-pie">
        <Interruptor modulo={modulo} alerta={info.estado === "alerta"} onAbrir={onAbrir} />
      </footer>
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Channel Mixer                                                       */
/* ------------------------------------------------------------------ */

export function ChannelMixer({
  canales,
  ultimo,
  irA,
}: {
  canales: Record<Tab, InfoCanal>;
  ultimo: Tab | null;
  irA: (t: Tab) => void;
}) {
  return (
    <section className="cc-panel dj-mezcladora" aria-label="Channel Mixer">
      <header className="dj-mezcla-cab">
        <div>
          <h2 className="font-display">CHANNEL MIXER</h2>
          <p>
            Cada canal es un módulo. Activa su interruptor para abrirlo; el LED indica si requiere
            atención.
          </p>
        </div>
        <ul className="dj-leyenda-led" aria-label="Significado de los LED">
          <li>
            <span className="dj-led" data-estado="alerta" /> Requiere atención
          </li>
          <li>
            <span className="dj-led" data-estado="activo" /> Al día
          </li>
          <li>
            <span className="dj-led" data-estado="apagado" /> Sin datos
          </li>
        </ul>
      </header>
      <div className="mx-rejilla">
        {MODULOS.map((m, i) => (
          <Canal
            key={m.id}
            n={i + 1}
            modulo={m}
            info={canales[m.id]}
            ultimo={ultimo === m.id}
            onAbrir={() => irA(m.id)}
          />
        ))}
      </div>
    </section>
  );
}
