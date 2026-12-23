import { useCallback, useEffect, useRef, useState, type PointerEvent as EventoPuntero } from "react";
import { Link } from "@tanstack/react-router";
import { Download, Gift, Store } from "lucide-react";
import { PACK_GRATIS_SOUNDCLOUD } from "@/lib/datos-jp";
import { useMovimientoJP } from "./AnimacionesJP";
import "./regalo.css";

/** Moño blanco con detalles en rojo oscuro (SVG propio, sin imágenes externas). */
function Mono() {
  return (
    <svg className="regalo-mono" viewBox="0 0 220 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="rg-blanco" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#e6dfe1" />
        </linearGradient>
        <linearGradient id="rg-blanco-2" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7f3f4" />
          <stop offset="1" stopColor="#d9d0d3" />
        </linearGradient>
      </defs>
      {/* colas */}
      <path
        d="M101 74 L66 114 L88 110 L104 92 Z"
        fill="url(#rg-blanco-2)"
        stroke="#6d0c1c"
        strokeOpacity=".7"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M119 74 L154 114 L132 110 L116 92 Z"
        fill="url(#rg-blanco-2)"
        stroke="#6d0c1c"
        strokeOpacity=".7"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* lazos */}
      <path
        d="M110 72 C84 6, 12 -4, 14 40 C16 80, 80 84, 110 72 Z"
        fill="url(#rg-blanco)"
        stroke="#6d0c1c"
        strokeOpacity=".75"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M110 72 C136 6, 208 -4, 206 40 C204 80, 140 84, 110 72 Z"
        fill="url(#rg-blanco)"
        stroke="#6d0c1c"
        strokeOpacity=".75"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      {/* pliegues interiores y puntada */}
      <path
        d="M100 68 C80 26, 40 16, 30 38 C28 60, 70 70, 100 68 Z"
        fill="none"
        stroke="#8a1427"
        strokeOpacity=".55"
        strokeWidth="1.3"
      />
      <path
        d="M120 68 C140 26, 180 16, 190 38 C192 60, 150 70, 120 68 Z"
        fill="none"
        stroke="#8a1427"
        strokeOpacity=".55"
        strokeWidth="1.3"
      />
      <path
        d="M96 62 C78 36, 52 28, 40 40"
        fill="none"
        stroke="#8a1427"
        strokeOpacity=".5"
        strokeWidth="1.2"
        strokeDasharray="3 3"
        strokeLinecap="round"
      />
      <path
        d="M124 62 C142 36, 168 28, 180 40"
        fill="none"
        stroke="#8a1427"
        strokeOpacity=".5"
        strokeWidth="1.2"
        strokeDasharray="3 3"
        strokeLinecap="round"
      />
      {/* nudo */}
      <rect
        x="95"
        y="58"
        width="30"
        height="28"
        rx="9"
        fill="url(#rg-blanco)"
        stroke="#6d0c1c"
        strokeOpacity=".85"
        strokeWidth="1.6"
      />
      <path
        d="M101 64 C108 61, 112 61, 119 64 M101 80 C108 83, 112 83, 119 80"
        fill="none"
        stroke="#8a1427"
        strokeOpacity=".6"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

const CLAVE_PORTADA = "jp-portada-pack-gratis";

/** Carátula oficial del pack, leída de SoundCloud (oEmbed). Si no responde, no se inventa ninguna imagen. */
function usePortadaPack(url: string): string | null {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    let cancelado = false;
    try {
      const guardada = sessionStorage.getItem(CLAVE_PORTADA);
      if (guardada) {
        setSrc(guardada);
        return;
      }
    } catch {
      /* sin almacenamiento: se consulta igual */
    }
    (async () => {
      try {
        const res = await fetch(
          `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(url)}`,
        );
        if (!res.ok) return;
        const datos = (await res.json()) as { thumbnail_url?: string };
        const imagen = datos.thumbnail_url;
        if (!imagen || cancelado) return;
        setSrc(imagen);
        try {
          sessionStorage.setItem(CLAVE_PORTADA, imagen);
        } catch {
          /* opcional */
        }
      } catch {
        /* sin red o bloqueado: se muestra el marco sin imagen */
      }
    })();
    return () => {
      cancelado = true;
    };
  }, [url]);
  return src;
}

/**
 * Tarjeta del pack musical gratis del inicio: caja de regalo en rojo esmerilado con moño blanco.
 * Botones: tienda (/store) y descarga directa (SoundCloud). La caja se abre y muestra la carátula
 * al pasar el cursor, al tocar/hacer clic o al llegar a ella con el scroll.
 */
export function TarjetaRegalo() {
  const raiz = useRef<HTMLDivElement>(null);
  const movimiento = useMovimientoJP();
  const portada = usePortadaPack(PACK_GRATIS_SOUNDCLOUD);
  const [encima, setEncima] = useState(false);
  const [fijada, setFijada] = useState(false);
  const [porScroll, setPorScroll] = useState(false);
  const abierta = encima || fijada || porScroll;

  // Holograma con el desplazamiento + apertura al llegar a la tarjeta (una vez por visita a la zona).
  useEffect(() => {
    const el = raiz.current;
    if (!el || !movimiento) return;
    let raf = 0;
    const calcular = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const alto = window.innerHeight || 1;
      const t = 1 - (r.top + r.height / 2) / alto;
      el.style.setProperty("--sc", Math.max(0, Math.min(1, t)).toFixed(3));
    };
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(calcular);
    };
    calcular();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);

    let temporizador = 0;
    let yaAbrio = false;
    const obs =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver(
            ([e]) => {
              if (!e) return;
              if (e.intersectionRatio >= 0.7 && !yaAbrio) {
                yaAbrio = true;
                setPorScroll(true);
                window.clearTimeout(temporizador);
                temporizador = window.setTimeout(() => setPorScroll(false), 4200);
              } else if (e.intersectionRatio < 0.1) {
                yaAbrio = false;
                window.clearTimeout(temporizador);
                setPorScroll(false);
              }
            },
            { threshold: [0, 0.1, 0.7] },
          );
    obs?.observe(el);
    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
      if (raf) cancelAnimationFrame(raf);
      window.clearTimeout(temporizador);
      obs?.disconnect();
    };
  }, [movimiento]);

  // Cerrar la carátula fijada con Escape o tocando fuera.
  useEffect(() => {
    if (!fijada) return;
    const alTecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setFijada(false);
    };
    const alFuera = (e: globalThis.PointerEvent) => {
      if (raiz.current && !raiz.current.contains(e.target as Node)) setFijada(false);
    };
    document.addEventListener("keydown", alTecla);
    document.addEventListener("pointerdown", alFuera);
    return () => {
      document.removeEventListener("keydown", alTecla);
      document.removeEventListener("pointerdown", alFuera);
    };
  }, [fijada]);

  const alMover = useCallback(
    (e: EventoPuntero<HTMLDivElement>) => {
      if (!movimiento || e.pointerType !== "mouse") return;
      const el = raiz.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      el.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
      el.style.setProperty("--tx", ((0.5 - y) * 6).toFixed(2));
      el.style.setProperty("--ty", ((x - 0.5) * 8).toFixed(2));
    },
    [movimiento],
  );

  const alEntrar = (e: EventoPuntero<HTMLDivElement>) => {
    if (e.pointerType === "mouse") setEncima(true);
  };
  const alSalir = (e: EventoPuntero<HTMLDivElement>) => {
    if (e.pointerType === "mouse") setEncima(false);
    const el = raiz.current;
    if (!el) return;
    for (const p of ["--mx", "--my", "--tx", "--ty"]) el.style.removeProperty(p);
  };

  return (
    <div
      ref={raiz}
      className="regalo revelar"
      data-abierta={abierta ? "true" : "false"}
      onPointerMove={alMover}
      onPointerEnter={alEntrar}
      onPointerLeave={alSalir}
    >
      <Mono />
      <span className="regalo-tapa-ext" aria-hidden="true" />

      {/* Carátula que sale de la caja */}
      <a
        className="regalo-pop"
        href={PACK_GRATIS_SOUNDCLOUD}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Abrir el pack musical gratis en SoundCloud"
        tabIndex={abierta ? 0 : -1}
      >
        <span className="regalo-pop-marco">
          {portada ? (
            <img src={portada} alt="Carátula del pack musical gratis" draggable={false} />
          ) : (
            <span className="regalo-pop-vacia" aria-hidden="true">
              <Gift className="h-10 w-10" />
            </span>
          )}
        </span>
        <span className="regalo-pop-pie">Pack musical gratis</span>
      </a>

      <div className="regalo-caja">
        <span className="regalo-tapa" aria-hidden="true" />
        <span className="regalo-grabado" aria-hidden="true" />
        <span className="regalo-holo" aria-hidden="true" />
        <span className="regalo-cinta" aria-hidden="true" />
        <span className="regalo-brillo" aria-hidden="true" />

        {/* Toca o haz clic en la caja para abrirla y fijar la carátula */}
        <button
          type="button"
          className="regalo-abrir"
          aria-expanded={abierta}
          aria-label={abierta ? "Cerrar la caja de regalo" : "Abrir la caja de regalo y ver la carátula"}
          onClick={() => setFijada((v) => !v)}
        />

        <span className="regalo-texto">
          <span className="regalo-etiqueta">Gratis</span>
          <span className="regalo-titulo">Pack musical gratis</span>
          <span className="regalo-sub">Un regalo de JP Wisleys</span>
        </span>

        <span className="regalo-accion">
          <Link
            to="/store"
            search={{ acceso: "gratuito", tipo: "pack" }}
            className="regalo-boton"
            aria-label="Obtener packs gratis en la tienda de JP Wisleys"
          >
            <span className="regalo-capsula">
              <Store className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="regalo-obtener">Obtener</span>
          </Link>
          <a
            href={PACK_GRATIS_SOUNDCLOUD}
            target="_blank"
            rel="noopener noreferrer"
            className="regalo-boton"
            aria-label="Descarga directa del pack gratis en SoundCloud (se abre en otra pestaña)"
          >
            <span className="regalo-capsula">
              <Download className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="regalo-obtener">Descargar</span>
          </a>
        </span>
      </div>
    </div>
  );
}
