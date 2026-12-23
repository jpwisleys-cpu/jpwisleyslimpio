import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ChevronLeft, ChevronRight, ExternalLink, Pause, Play } from "lucide-react";
import { REDES } from "@/lib/datos-jp";
import { EncabezadoSeccion, Seccion } from "./ui-jp";
import { IconoRed, estiloMarca } from "./IconoRed";
import { useMovimientoJP } from "./AnimacionesJP";

// Fondo de cada tarjeta, en el mismo orden que REDES (Instagram, Facebook, SoundCloud, YouTube).
const FONDOS = [
  "/redes-fondo-1.jpg",
  "/redes-fondo-2.jpg",
  "/redes-fondo-3.jpg",
  "/redes-fondo-4.jpg",
];
const N = REDES.length;
const COPIAS = [0, 1, 2]; // 3 copias: la central es la real, las otras cubren el bucle sin saltos.
const VELOCIDAD_AUTO = 28; // px por segundo: lento y suave.

interface Estado {
  x: number; // desplazamiento en px dentro de un juego de tarjetas (0 = primera tarjeta centrada)
  v: number;
  objetivo: number | null;
  arr: boolean;
  movido: boolean;
  suprimir: boolean;
  x0: number;
  xBase: number;
  lastX: number;
  lastT: number;
  w: number;
  paso: number;
  setW: number;
  viewW: number;
  izq: number[];
  visible: boolean;
  pausa: boolean;
  reanudar: number;
  corriendo: boolean;
  auto: boolean;
}

const mod = (a: number, b: number) => ((a % b) + b) % b;

export function Redes() {
  const movimiento = useMovimientoJP();
  const [auto, setAuto] = useState(true);
  const [reducido, setReducido] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const ventana = useRef<HTMLDivElement>(null);
  const pista = useRef<HTMLUListElement>(null);
  const est = useRef<Estado>({
    x: 0,
    v: 0,
    objetivo: null,
    arr: false,
    movido: false,
    suprimir: false,
    x0: 0,
    xBase: 0,
    lastX: 0,
    lastT: 0,
    w: 0,
    paso: 0,
    setW: 0,
    viewW: 0,
    izq: [],
    visible: true,
    pausa: false,
    reanudar: 0,
    corriendo: false,
    auto: true,
  });
  const api = useRef({ arrancar: () => {}, ir: (_d: number) => {}, enfocar: (_i: number) => {} });

  useEffect(() => {
    est.current.auto = auto && movimiento && !reducido;
    api.current.arrancar();
  }, [auto, movimiento, reducido]);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const leer = () => setReducido(mq.matches);
    leer();
    mq.addEventListener("change", leer);
    return () => mq.removeEventListener("change", leer);
  }, []);

  useEffect(() => {
    const s = est.current;
    const v = ventana.current;
    const p = pista.current;
    if (!v || !p) return;
    let raf = 0;
    let ultimo = 0;

    const aplicar = () => {
      if (!s.setW) return;
      const centrado = (s.viewW - s.w) / 2;
      p.style.transform = `translate3d(${centrado - s.setW - s.x}px,0,0)`;
      const lis = p.children;
      for (let i = 0; i < lis.length; i++) {
        const centro = (s.izq[i] ?? 0) + s.w / 2 - s.setW - s.x + centrado - s.viewW / 2;
        const d = Math.max(-1.6, Math.min(1.6, centro / s.paso));
        const li = lis[i] as HTMLElement;
        li.style.setProperty("--d", d.toFixed(3));
        li.style.setProperty("--ad", Math.min(1, Math.abs(d)).toFixed(3));
      }
    };

    const medir = () => {
      const lis = p.children;
      if (lis.length < N * 2) return;
      const anterior = s.setW;
      s.w = (lis[0] as HTMLElement).offsetWidth;
      s.paso = (lis[1] as HTMLElement).offsetLeft - (lis[0] as HTMLElement).offsetLeft;
      s.setW = (lis[N] as HTMLElement).offsetLeft - (lis[0] as HTMLElement).offsetLeft;
      s.viewW = v.clientWidth;
      s.izq = Array.from(lis).map((l) => (l as HTMLElement).offsetLeft);
      if (anterior) s.x = (s.x / anterior) * s.setW;
      if (s.objetivo !== null && anterior) s.objetivo = (s.objetivo / anterior) * s.setW;
      aplicar();
      v.dataset["listo"] = "1";
    };

    const cuadro = (t: number) => {
      const dt = Math.min(0.05, (t - ultimo) / 1000);
      ultimo = t;
      let mueve = false;
      if (s.arr) {
        mueve = true;
      } else if (s.objetivo !== null) {
        s.x += (s.objetivo - s.x) * (1 - Math.exp(-dt * 8));
        if (Math.abs(s.objetivo - s.x) < 0.3) {
          s.x = s.objetivo;
          s.objetivo = null;
        }
        mueve = true;
      } else if (Math.abs(s.v) > 20) {
        s.x += s.v * dt;
        s.v *= Math.exp(-dt * 4);
        if (Math.abs(s.v) <= 20) {
          s.v = 0;
          s.objetivo = Math.round(s.x / s.paso) * s.paso;
        }
        mueve = true;
      } else if (s.auto && !s.pausa && t > s.reanudar) {
        s.x += VELOCIDAD_AUTO * dt;
        mueve = true;
      }
      const desvio = Math.floor(s.x / s.setW) * s.setW;
      if (desvio) {
        s.x -= desvio;
        s.xBase -= desvio;
        if (s.objetivo !== null) s.objetivo -= desvio;
      }
      aplicar();
      if (mueve && s.visible && !document.hidden) raf = requestAnimationFrame(cuadro);
      else s.corriendo = false;
    };

    const arrancar = () => {
      if (s.corriendo || !s.setW) return;
      s.corriendo = true;
      ultimo = performance.now();
      raf = requestAnimationFrame(cuadro);
    };

    const base = () => s.objetivo ?? Math.round(s.x / s.paso) * s.paso;
    api.current = {
      arrancar,
      ir: (d) => {
        s.v = 0;
        s.objetivo = base() + d * s.paso;
        s.reanudar = performance.now() + 3000;
        arrancar();
      },
      enfocar: (i) => {
        const k = i * s.paso;
        s.v = 0;
        s.objetivo = k + Math.round((s.x - k) / s.setW) * s.setW;
        arrancar();
      },
    };

    medir();
    arrancar();
    const ro = new ResizeObserver(() => {
      medir();
      arrancar();
    });
    ro.observe(v);
    const io = new IntersectionObserver((entradas) => {
      s.visible = entradas[0]?.isIntersecting ?? true;
      if (s.visible) arrancar();
    });
    io.observe(v);
    const vis = () => !document.hidden && arrancar();
    document.addEventListener("visibilitychange", vis);
    return () => {
      cancelAnimationFrame(raf);
      s.corriendo = false;
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, []);

  const alBajar = (e: PointerEvent<HTMLDivElement>) => {
    const s = est.current;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    s.arr = true;
    s.movido = false;
    s.x0 = e.clientX;
    s.xBase = s.x;
    s.lastX = e.clientX;
    s.lastT = e.timeStamp;
    s.v = 0;
    s.objetivo = null;
  };
  const alMover = (e: PointerEvent<HTMLDivElement>) => {
    const s = est.current;
    if (!s.arr) return;
    const dx = e.clientX - s.x0;
    if (!s.movido && Math.abs(dx) > 6) {
      s.movido = true;
      ventana.current?.setPointerCapture(e.pointerId);
      setArrastrando(true);
    }
    if (!s.movido) return;
    s.x = s.xBase - dx;
    const dt = Math.max(1, e.timeStamp - s.lastT) / 1000;
    s.v = 0.8 * (-(e.clientX - s.lastX) / dt) + 0.2 * s.v;
    s.lastX = e.clientX;
    s.lastT = e.timeStamp;
    api.current.arrancar();
  };
  const alSoltar = () => {
    const s = est.current;
    if (!s.arr) return;
    s.arr = false;
    if (s.movido) {
      s.suprimir = true;
      setTimeout(() => (s.suprimir = false), 0);
      s.v = Math.max(-2500, Math.min(2500, s.v));
      if (Math.abs(s.v) <= 20) s.objetivo = Math.round(s.x / s.paso) * s.paso;
      s.reanudar = performance.now() + 3000;
      setArrastrando(false);
    }
    api.current.arrancar();
  };

  return (
    <Seccion id="redes">
      <EncabezadoSeccion kicker="Redes oficiales" titulo="Conéctate con el sonido." />
      <div
        className="redes-carrusel"
        role="region"
        aria-roledescription="carrusel"
        aria-label="Redes oficiales de JP WISLEYS"
      >
        <button
          type="button"
          className="redes-flecha redes-flecha-izq"
          aria-label="Red anterior"
          onClick={() => api.current.ir(-1)}
        >
          <ChevronLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <div
          ref={ventana}
          className={`redes-ventana ${arrastrando ? "arrastrando" : ""}`}
          onPointerDown={alBajar}
          onPointerMove={alMover}
          onPointerUp={alSoltar}
          onPointerCancel={alSoltar}
          onPointerEnter={(e) => {
            if (e.pointerType === "mouse") est.current.pausa = true;
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === "mouse") {
              est.current.pausa = false;
              api.current.arrancar();
            }
          }}
          onFocus={() => (est.current.pausa = true)}
          onBlur={() => {
            est.current.pausa = false;
            api.current.arrancar();
          }}
          onClickCapture={(e) => {
            if (est.current.suprimir) {
              e.preventDefault();
              e.stopPropagation();
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") api.current.ir(-1);
            if (e.key === "ArrowRight") api.current.ir(1);
          }}
        >
          <ul ref={pista} className="redes-pista">
            {COPIAS.flatMap((c) =>
              REDES.map((r, i) => (
                <li
                  key={`${c}-${r.nombre}`}
                  className="redes-item"
                  aria-hidden={c !== 1 || undefined}
                >
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    draggable={false}
                    tabIndex={c === 1 ? undefined : -1}
                    className="redes-tarjeta"
                    style={estiloMarca(r.marca)}
                    aria-label={`${r.nombre} ${r.usuario}: visitar perfil`}
                    onDragStart={(e) => e.preventDefault()}
                    onFocus={(e) =>
                      e.currentTarget.matches(":focus-visible") && api.current.enfocar(i)
                    }
                  >
                    <span
                      className="redes-fondo"
                      style={{ backgroundImage: `url(${FONDOS[i]})` } as CSSProperties}
                      aria-hidden="true"
                    />
                    <span className="redes-brillo" aria-hidden="true" />
                    <IconoRed nombre={r.nombre} />
                    <span className="redes-texto">
                      <span className="redes-nombre">{r.nombre}</span>
                      <span className="redes-usuario">{r.usuario}</span>
                    </span>
                    <span className="redes-boton">
                      Visitar perfil <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </a>
                </li>
              )),
            )}
          </ul>
        </div>
        <button
          type="button"
          className="redes-flecha redes-flecha-der"
          aria-label="Red siguiente"
          onClick={() => api.current.ir(1)}
        >
          <ChevronRight className="h-5 w-5" aria-hidden="true" />
        </button>
        <div className="redes-controles">
          <button
            type="button"
            className="redes-auto"
            aria-pressed={auto}
            onClick={() => setAuto((a) => !a)}
          >
            {auto ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4" aria-hidden="true" />
            )}
            {auto ? "Pausar desplazamiento" : "Reanudar desplazamiento"}
          </button>
        </div>
      </div>
    </Seccion>
  );
}
