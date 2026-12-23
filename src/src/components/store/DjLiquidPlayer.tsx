import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as TeclaReact,
  type PointerEvent as PunteroReact,
  type RefObject,
} from "react";
import { Disc3, Pause, Play, X } from "lucide-react";
import { BPM_PREAJUSTES, type DjTrack } from "@/lib/store-tipos";

/* ------------------------------------------------------------------ */
/* 1. Gama del dispositivo                                             */
/* ------------------------------------------------------------------ */

export type Gama = "high" | "mid" | "low";

interface Perfil {
  /** Tope de devicePixelRatio del canvas. */
  dprMax: number;
  /** Muestras de la forma de onda que se calculan al decodificar el audio. */
  picos: number;
  anchoBarra: number;
  hueco: number;
  /** Redibuja la onda a cada fotograma mientras suena (si no, solo en timeupdate/seek). */
  raf: boolean;
  /** Barras redondeadas y brillo del cabezal. */
  detalle: boolean;
  /** Tamaño máximo del audio que se decodifica para dibujar la onda. */
  maxBytes: number;
}

const MB = 1024 * 1024;
const PERFILES: Record<Gama, Perfil> = {
  high: { dprMax: 2, picos: 320, anchoBarra: 3, hueco: 1.5, raf: true, detalle: true, maxBytes: 48 * MB },
  mid: { dprMax: 1.5, picos: 200, anchoBarra: 3, hueco: 2, raf: true, detalle: false, maxBytes: 24 * MB },
  low: { dprMax: 1, picos: 90, anchoBarra: 4, hueco: 3, raf: false, detalle: false, maxBytes: 8 * MB },
};

const MOVIMIENTO_REDUCIDO = "(prefers-reduced-motion: reduce)";

/** Clasifica el equipo con la información que el navegador permite leer. */
export function detectarGama(): Gama {
  if (typeof window === "undefined" || typeof navigator === "undefined") return "mid";
  const reducir = window.matchMedia?.(MOVIMIENTO_REDUCIDO).matches ?? false;
  const nucleos = navigator.hardwareConcurrency || 4;
  const memoria = (navigator as Navigator & { deviceMemory?: number }).deviceMemory;
  if (reducir || nucleos <= 2 || (memoria !== undefined && memoria <= 2)) return "low";
  if (nucleos >= 8 && (memoria === undefined || memoria >= 6)) return "high";
  return "mid";
}

function useGama(): Gama {
  const [gama, setGama] = useState<Gama>(detectarGama);
  useEffect(() => {
    const mq = window.matchMedia?.(MOVIMIENTO_REDUCIDO);
    const actualizar = () => setGama(detectarGama());
    mq?.addEventListener?.("change", actualizar);
    return () => mq?.removeEventListener?.("change", actualizar);
  }, []);
  return gama;
}

/* ------------------------------------------------------------------ */
/* 2. Forma de onda (se decodifica una sola vez; sin FFT en tiempo real) */
/* ------------------------------------------------------------------ */

type EstadoOnda = "cargando" | "lista" | "sin-onda";

function calcularPicos(b: AudioBuffer, n: number): Float32Array {
  const picos = new Float32Array(n);
  const canales = Array.from({ length: Math.min(b.numberOfChannels, 2) }, (_, i) => b.getChannelData(i));
  const tam = b.length / n;
  let max = 0;
  for (let i = 0; i < n; i++) {
    const ini = Math.floor(i * tam);
    const fin = Math.min(b.length, Math.floor((i + 1) * tam));
    const paso = Math.max(1, Math.floor((fin - ini) / 48)); // ≤48 muestras por barra: rápido incluso en gama baja
    let m = 0;
    for (const c of canales) {
      for (let j = ini; j < fin; j += paso) {
        const v = Math.abs(c[j] ?? 0);
        if (v > m) m = v;
      }
    }
    picos[i] = m;
    if (m > max) max = m;
  }
  if (max > 0) for (let i = 0; i < n; i++) picos[i] = (picos[i] ?? 0) / max;
  return picos;
}

function useOnda(url: string, perfil: Perfil): { picos: Float32Array | null; estado: EstadoOnda } {
  const [res, setRes] = useState<{ url: string; picos: Float32Array | null; estado: EstadoOnda }>({
    url: "",
    picos: null,
    estado: "cargando",
  });
  useEffect(() => {
    const ctl = new AbortController();
    let vivo = true;
    const fin = (picos: Float32Array | null, estado: EstadoOnda) => {
      if (vivo) setRes({ url, picos, estado });
    };
    void (async () => {
      try {
        const red = navigator as Navigator & { connection?: { saveData?: boolean } };
        const Ctx =
          (window.AudioContext as typeof AudioContext | undefined) ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (red.connection?.saveData || !Ctx) return fin(null, "sin-onda");
        const r = await fetch(url, { signal: ctl.signal });
        if (!r.ok) return fin(null, "sin-onda");
        const datos = await r.arrayBuffer();
        if (datos.byteLength > perfil.maxBytes) return fin(null, "sin-onda");
        const ctx = new Ctx();
        try {
          const audio = await ctx.decodeAudioData(datos);
          fin(calcularPicos(audio, perfil.picos), "lista");
        } finally {
          void ctx.close().catch(() => undefined);
        }
      } catch {
        // CORS, red o formato no decodificable: la pista suena igual, solo se dibuja la línea base.
        fin(null, "sin-onda");
      }
    })();
    return () => {
      vivo = false;
      ctl.abort();
    };
  }, [url, perfil.picos, perfil.maxBytes]);
  return res.url === url ? res : { picos: null, estado: "cargando" };
}

/* ------------------------------------------------------------------ */
/* 3. Canvas: onda + rejilla de beats + progreso                       */
/* ------------------------------------------------------------------ */

interface Capas {
  tenue: HTMLCanvasElement;
  vivo: HTMLCanvasElement;
  w: number;
  h: number;
  dpr: number;
}

const c01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);

function nuevaCapa(w: number, h: number, dpr: number) {
  const c = document.createElement("canvas");
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const x = c.getContext("2d");
  if (x) x.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { c, x };
}

/**
 * Las barras y la rejilla no cambian mientras suena la pista, así que se pintan una vez en dos capas
 * (apagada y encendida). En cada fotograma solo se componen: recorte de la capa encendida + cabezal.
 */
function construirCapas(
  w: number,
  h: number,
  dpr: number,
  picos: Float32Array | null,
  duracion: number,
  bpmBase: number | undefined,
  perfil: Perfil,
): Capas | null {
  const a = nuevaCapa(w, h, dpr);
  const b = nuevaCapa(w, h, dpr);
  if (!a.x || !b.x) return null;

  const n = Math.max(8, Math.floor(w / (perfil.anchoBarra + perfil.hueco)));
  const paso = w / n;
  const alturas = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (!picos) {
      alturas[i] = 0.14; // línea base neutra: no se inventa una onda
      continue;
    }
    const ini = Math.floor((i * picos.length) / n);
    const fin = Math.max(ini + 1, Math.floor(((i + 1) * picos.length) / n));
    let m = 0;
    for (let j = ini; j < fin; j++) m = Math.max(m, picos[j] ?? 0);
    alturas[i] = m;
  }

  // Rejilla: una línea por beat (más fuerte cada 4). Si no caben, se agrupa de 4 en 4.
  const rejilla = (x: CanvasRenderingContext2D, suave: number, fuerte: number) => {
    if (!bpmBase || duracion <= 0) return;
    const beat = 60 / bpmBase;
    let mult = 1;
    while (((beat * mult) / duracion) * w < 4 && mult < 256) mult *= 4;
    for (let i = 0; i * beat < duracion; i += mult) {
      const marcado = i % (mult * 4) === 0;
      x.fillStyle = `rgba(189, 167, 122, ${marcado ? fuerte : suave})`;
      const px = Math.round(((i * beat) / duracion) * w);
      x.fillRect(px, marcado ? 0 : h * 0.28, 1, marcado ? h : h * 0.44);
    }
  };

  const barras = (x: CanvasRenderingContext2D, relleno: string | CanvasGradient) => {
    x.fillStyle = relleno;
    for (let i = 0; i < n; i++) {
      const alto = Math.max(2, (alturas[i] ?? 0) * h * 0.88);
      const bx = i * paso + (paso - perfil.anchoBarra) / 2;
      const by = (h - alto) / 2;
      if (perfil.detalle && typeof x.roundRect === "function") {
        x.beginPath();
        x.roundRect(bx, by, perfil.anchoBarra, alto, perfil.anchoBarra / 2);
        x.fill();
      } else {
        x.fillRect(bx, by, perfil.anchoBarra, alto);
      }
    }
  };

  rejilla(a.x, 0.18, 0.4);
  barras(a.x, "rgba(255, 246, 214, 0.30)");

  const oro = b.x.createLinearGradient(0, 0, w, 0);
  oro.addColorStop(0, "#e6d6b0");
  oro.addColorStop(0.55, "#bda77a");
  oro.addColorStop(1, "#8c7a55");
  rejilla(b.x, 0.3, 0.6);
  barras(b.x, oro);

  return { tenue: a.c, vivo: b.c, w, h, dpr };
}

function Onda({
  audioRef,
  picos,
  estado,
  duracion,
  tiempo,
  bpmBase,
  perfil,
  sonando,
  onBuscar,
}: {
  audioRef: RefObject<HTMLAudioElement | null>;
  picos: Float32Array | null;
  estado: EstadoOnda;
  duracion: number;
  tiempo: number;
  bpmBase: number | undefined;
  perfil: Perfil;
  sonando: boolean;
  onBuscar: (segundos: number) => void;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const lienzo = useRef<HTMLCanvasElement>(null);
  const capas = useRef<Capas | null>(null);
  const arrastrando = useRef(false);
  const [tam, setTam] = useState({ w: 0, h: 0 });

  const dibujar = useCallback(() => {
    const cv = lienzo.current;
    const c = capas.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !c || !ctx) return;
    const a = audioRef.current;
    const x = duracion > 0 && a ? c01(a.currentTime / duracion) * c.w : 0;
    ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
    ctx.clearRect(0, 0, c.w, c.h);
    ctx.drawImage(c.tenue, 0, 0, c.w, c.h);
    if (x > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, x, c.h);
      ctx.clip();
      ctx.drawImage(c.vivo, 0, 0, c.w, c.h);
      ctx.restore();
    }
    ctx.fillStyle = "#f4f5f7";
    if (perfil.detalle) {
      ctx.shadowColor = "rgba(189, 167, 122, 0.9)";
      ctx.shadowBlur = 8;
    }
    ctx.fillRect(Math.min(c.w - 2, Math.max(0, x - 1)), 0, 2, c.h);
    ctx.shadowBlur = 0;
  }, [audioRef, duracion, perfil.detalle]);

  // Tamaño del contenedor
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => {
      const r = el.getBoundingClientRect();
      setTam((t) =>
        Math.abs(t.w - r.width) < 1 && Math.abs(t.h - r.height) < 1 ? t : { w: r.width, h: r.height },
      );
    };
    medir();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", medir);
      return () => window.removeEventListener("resize", medir);
    }
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Capas estáticas: se rehacen solo si cambia el tamaño, la onda, la duración o el BPM base
  useEffect(() => {
    const cv = lienzo.current;
    if (!cv || tam.w < 10 || tam.h < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, perfil.dprMax);
    cv.width = Math.round(tam.w * dpr);
    cv.height = Math.round(tam.h * dpr);
    capas.current = construirCapas(tam.w, tam.h, dpr, picos, duracion, bpmBase, perfil);
    dibujar();
  }, [tam, picos, duracion, bpmBase, perfil, dibujar]);

  // Progreso: eventos del audio (gama baja) y bucle de fotogramas solo mientras suena (media y alta)
  useEffect(() => {
    const a = audioRef.current;
    if (!a) return;
    const eventos = ["timeupdate", "seeking", "seeked", "loadedmetadata"] as const;
    for (const e of eventos) a.addEventListener(e, dibujar);
    return () => {
      for (const e of eventos) a.removeEventListener(e, dibujar);
    };
  }, [audioRef, dibujar]);
  useEffect(() => {
    if (!sonando || !perfil.raf) return;
    let id = 0;
    const bucle = () => {
      dibujar();
      id = requestAnimationFrame(bucle);
    };
    id = requestAnimationFrame(bucle);
    return () => cancelAnimationFrame(id);
  }, [sonando, perfil.raf, dibujar]);

  const buscar = (e: PunteroReact<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    if (r.width <= 0 || duracion <= 0) return;
    onBuscar(c01((e.clientX - r.left) / r.width) * duracion);
  };
  const alTeclear = (e: TeclaReact<HTMLCanvasElement>) => {
    if (duracion <= 0) return;
    const salto = e.shiftKey ? 15 : 5;
    const destino: Record<string, number> = {
      ArrowLeft: tiempo - salto,
      ArrowRight: tiempo + salto,
      Home: 0,
      End: duracion,
    };
    const t = destino[e.key];
    if (t === undefined) return;
    e.preventDefault();
    onBuscar(Math.min(duracion, Math.max(0, t)));
  };

  return (
    <div ref={caja} className="jpl-onda-caja" data-estado={estado}>
      <canvas
        ref={lienzo}
        className="jpl-canvas"
        role="slider"
        tabIndex={0}
        aria-label="Posición de la pista"
        aria-valuemin={0}
        aria-valuemax={Math.round(duracion)}
        aria-valuenow={Math.round(tiempo)}
        aria-valuetext={`${mmss(tiempo)} de ${mmss(duracion)}`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture?.(e.pointerId);
          arrastrando.current = true;
          buscar(e);
        }}
        onPointerMove={(e) => arrastrando.current && buscar(e)}
        onPointerUp={() => (arrastrando.current = false)}
        onPointerCancel={() => (arrastrando.current = false)}
        onKeyDown={alTeclear}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Utilidades de tempo                                              */
/* ------------------------------------------------------------------ */

const mmss = (s: number) => {
  const v = Number.isFinite(s) && s > 0 ? s : 0;
  return `${Math.floor(v / 60)}:${String(Math.floor(v % 60)).padStart(2, "0")}`;
};

/** Rango seguro de playbackRate: ±20 % hacia abajo y +25 % hacia arriba. */
const RATE_MIN = 0.8;
const RATE_MAX = 1.25;
const fmtBpm = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/* ------------------------------------------------------------------ */
/* 5. Reproductor                                                      */
/* ------------------------------------------------------------------ */

export function DjLiquidPlayer({
  track,
  orden,
  onCerrar,
  onAltura,
}: {
  track: DjTrack;
  /** Cambia cada vez que se pulsa «escuchar»: permite reanudar la misma pista sin recargarla. */
  orden: number;
  onCerrar: () => void;
  /** Alto ocupado por el reproductor (px), para dejar espacio libre en la tienda. */
  onAltura?: (px: number) => void;
}) {
  const gama = useGama();
  const perfil = PERFILES[gama];
  const raiz = useRef<HTMLElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [sonando, setSonando] = useState(false);
  const [t, setT] = useState(0);
  const [dur, setDur] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(false);
  const [bpmElegido, setBpmElegido] = useState<number | null>(track.bpmBase ?? null);
  const { picos, estado: estadoOnda } = useOnda(track.previewUrl, perfil);

  const base = track.bpmBase;
  const rate = base && bpmElegido ? Math.min(RATE_MAX, Math.max(RATE_MIN, bpmElegido / base)) : 1;
  const bpmActual = base ? Math.round(base * rate * 10) / 10 : null;
  const fueraDeRango = (bpm: number) => !base || bpm / base < RATE_MIN || bpm / base > RATE_MAX;

  // Nueva pista: vuelve al BPM original
  useEffect(() => {
    setBpmElegido(track.bpmBase ?? null);
    setT(0);
    setDur(0);
    setError(false);
    setCargando(true);
  }, [track.id, track.bpmBase]);

  // Reproduce al elegir pista (o al volver a pulsar «escuchar» en la misma)
  useEffect(() => {
    void audioRef.current?.play().catch(() => setSonando(false));
  }, [track.id, track.previewUrl, orden]);

  // Tempo sin cambiar la tonalidad
  useEffect(() => {
    const a = audioRef.current as
      | (HTMLAudioElement & { preservesPitch?: boolean; webkitPreservesPitch?: boolean })
      | null;
    if (!a) return;
    a.preservesPitch = true;
    a.webkitPreservesPitch = true;
    a.defaultPlaybackRate = rate;
    a.playbackRate = rate;
  }, [rate, track.previewUrl]);

  // Espacio libre en la tienda
  useEffect(() => {
    const el = raiz.current;
    if (!el || !onAltura) return;
    const medir = () => onAltura(Math.ceil(el.getBoundingClientRect().height));
    medir();
    if (typeof ResizeObserver === "undefined") return () => onAltura(0);
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => {
      ro.disconnect();
      onAltura(0);
    };
  }, [onAltura]);

  // Controles del sistema (pantalla de bloqueo, auriculares)
  useEffect(() => {
    const ms = typeof navigator !== "undefined" ? navigator.mediaSession : undefined;
    if (!ms || typeof MediaMetadata === "undefined") return;
    try {
      ms.metadata = new MediaMetadata({
        title: track.titulo,
        artist: track.artista ?? "JP Wisleys",
        ...(track.portadaUrl ? { artwork: [{ src: track.portadaUrl }] } : {}),
      });
      ms.setActionHandler("play", () => void audioRef.current?.play());
      ms.setActionHandler("pause", () => audioRef.current?.pause());
    } catch {
      /* el navegador no admite alguna de estas acciones */
    }
    return () => {
      try {
        ms.setActionHandler("play", null);
        ms.setActionHandler("pause", null);
        ms.metadata = null;
      } catch {
        /* nada */
      }
    };
  }, [track.titulo, track.artista, track.portadaUrl]);

  // Al cerrar se libera el audio
  useEffect(() => {
    const a = audioRef.current;
    return () => {
      if (!a) return;
      a.pause();
      a.removeAttribute("src");
      a.load();
    };
  }, []);

  const alternar = () => {
    const a = audioRef.current;
    if (!a) return;
    if (a.paused) void a.play().catch(() => setSonando(false));
    else a.pause();
  };
  const buscar = (s: number) => {
    const a = audioRef.current;
    if (!a) return;
    a.currentTime = s;
    setT(s);
  };

  const estadoTxt = error
    ? "No se pudo cargar el adelanto"
    : cargando
      ? "Cargando…"
      : estadoOnda === "cargando"
        ? "Analizando onda…"
        : estadoOnda === "sin-onda"
          ? "Onda no disponible"
          : "Adelanto";

  return (
    <section
      ref={raiz}
      className="jpl"
      data-gama={gama}
      data-sonando={sonando}
      role="region"
      aria-label="Reproductor de música"
    >
      <audio
        ref={audioRef}
        src={track.previewUrl}
        preload="auto"
        onPlay={() => setSonando(true)}
        onPause={() => setSonando(false)}
        onEnded={() => setSonando(false)}
        onWaiting={() => setCargando(true)}
        onCanPlay={() => setCargando(false)}
        onError={() => {
          setError(true);
          setCargando(false);
          setSonando(false);
        }}
        onTimeUpdate={(e) => setT(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const a = e.currentTarget;
          setDur(Number.isFinite(a.duration) ? a.duration : 0);
          a.playbackRate = rate; // la carga restablece el tempo
        }}
        onDurationChange={(e) => setDur(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
      />

      <div className="jpl-portada" aria-hidden="true">
        {track.portadaUrl ? <img src={track.portadaUrl} alt="" loading="lazy" draggable={false} /> : <Disc3 size={26} />}
      </div>

      <div className="jpl-info">
        <p className="jpl-titulo">{track.titulo}</p>
        <p className="jpl-artista">{track.artista ?? "JP Wisleys · Adelanto"}</p>
      </div>

      <dl className="jpl-meta">
        <div>
          <dt>Tono</dt>
          <dd>{track.tonalidad ?? "—"}</dd>
        </div>
        <div>
          <dt>BPM</dt>
          <dd className="jpl-bpm">{bpmActual !== null ? fmtBpm(bpmActual) : "—"}</dd>
        </div>
      </dl>

      <div className="jpl-controles">
        <button
          type="button"
          className="jpl-play"
          onClick={alternar}
          aria-label={sonando ? "Pausar" : "Reproducir"}
        >
          {sonando ? <Pause size={22} fill="currentColor" /> : <Play size={22} fill="currentColor" />}
        </button>
        <button type="button" className="jpl-cerrar" onClick={onCerrar} aria-label="Cerrar reproductor">
          <X size={18} />
        </button>
      </div>

      <div className="jpl-zona-onda">
        <Onda
          audioRef={audioRef}
          picos={picos}
          estado={estadoOnda}
          duracion={dur}
          tiempo={t}
          bpmBase={base}
          perfil={perfil}
          sonando={sonando}
          onBuscar={buscar}
        />
        <div className="jpl-tiempos" aria-live="off">
          <span>{mmss(t)}</span>
          <span className="jpl-estado" data-error={error}>
            {estadoTxt}
          </span>
          <span>{mmss(dur)}</span>
        </div>
      </div>

      <div className="jpl-tempo" role="group" aria-label="Cambiar BPM">
        <span className="jpl-tempo-et">Tempo</span>
        {base ? (
          <button
            type="button"
            className="jpl-chip"
            aria-pressed={bpmElegido === base}
            onClick={() => setBpmElegido(base)}
          >
            Original {fmtBpm(base)}
          </button>
        ) : null}
        {BPM_PREAJUSTES.map((bpm) => (
          <button
            key={bpm}
            type="button"
            className="jpl-chip"
            aria-pressed={bpmElegido === bpm}
            disabled={fueraDeRango(bpm)}
            onClick={() => setBpmElegido(bpm)}
          >
            {bpm}
          </button>
        ))}
        {!base && <span className="jpl-nota">Tempo no disponible para esta pista</span>}
      </div>
    </section>
  );
}
