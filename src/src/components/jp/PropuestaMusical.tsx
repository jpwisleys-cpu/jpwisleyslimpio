import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { EncabezadoSeccion, Seccion } from "./ui-jp";
import { useMovimientoJP } from "./AnimacionesJP";

const FOTO = "/identidad-musical.jpg";

interface Tarjeta {
  clave: string;
  titulo: string;
  subtitulo: string;
  generos: string[];
  bpm: number; // pulso de la onda
  semilla: number;
}

// Orden de lectura: fila 1, fila 2, fila 3 (dos columnas).
const TARJETAS: Tarjeta[] = [
  {
    clave: "electronica",
    titulo: "ELECTRONICA",
    subtitulo: "SUB GENEROS",
    generos: ["HOUSE", "AFRO-GROOVE", "TECH HOUSE", "GUARACHA", "GROOVE", "AFRO HOUSE"],
    bpm: 128,
    semilla: 0,
  },
  {
    clave: "crossover",
    titulo: "CROSSOVER",
    subtitulo: "RITMOS SIN LÍMITES",
    generos: ["HIP HOP", "URBANO", "BANDA", "CORRIDOS", "POPULAR", "SALSA"],
    bpm: 100,
    semilla: 1,
  },
];

// Cada capa es una suma de senos con frecuencias enteras sobre 400 unidades: el bucle no tiene costuras.
function trazo(base: number, capas: [number, number, number][]): string {
  const pts: string[] = [];
  for (let x = 0; x <= 1200; x += 5) {
    let y = base;
    for (const [amp, f, fase] of capas) y += amp * Math.sin((2 * Math.PI * f * x) / 400 + fase);
    pts.push(`${x === 0 ? "M" : "L"}${x} ${y.toFixed(2)}`);
  }
  return pts.join(" ");
}

const CAPAS_ONDA = [
  // [clase, trazo, grosor, degradado]
  {
    c: "brillo",
    d: (s: number) =>
      trazo(50, [
        [14, 2, s],
        [8, 3, s * 2],
        [4, 5, 1],
      ]),
    w: 9,
    g: "oro",
  },
  {
    c: "tubo",
    d: (s: number) =>
      trazo(50, [
        [14, 2, s],
        [8, 3, s * 2],
        [4, 5, 1],
      ]),
    w: 5,
    g: "hielo",
  },
  {
    c: "oro",
    d: (s: number) =>
      trazo(50, [
        [14, 2, s],
        [8, 3, s * 2],
        [4, 5, 1],
      ]),
    w: 2.4,
    g: "oro",
  },
  {
    c: "plata",
    d: (s: number) =>
      trazo(50, [
        [11, 3, s + 1],
        [7, 4, 2],
        [3, 6, s],
      ]),
    w: 1.4,
    g: "plata",
  },
  {
    c: "rojo",
    d: (s: number) =>
      trazo(50, [
        [9, 1, s + 2],
        [6, 5, 0.5],
        [5, 2, 3],
      ]),
    w: 1.6,
    g: "rojo",
  },
] as const;

function Onda({ semilla, bpm }: { semilla: number; bpm: number }) {
  const id = useId().replace(/:/g, "");
  const s = semilla * 1.7;
  return (
    <div
      className="jp-onda-caja"
      aria-hidden="true"
      style={{ ["--beat" as string]: `${(60 / bpm).toFixed(4)}s` }}
    >
      <div className="jp-onda-pulso">
        {CAPAS_ONDA.map((capa, i) => (
          <svg
            key={capa.c}
            className={`jp-onda-capa jp-onda-${capa.c}`}
            viewBox="0 0 1200 100"
            preserveAspectRatio="none"
            style={{ ["--v" as string]: `${7 + i * 2.5}s` }}
          >
            <defs>
              <linearGradient id={`${id}-${capa.g}`} x1="0" x2="1" y1="0" y2="0">
                {capa.g === "oro" && (
                  <>
                    <stop offset="0" stopColor="#D6B46A" />
                    <stop offset=".35" stopColor="#FFD98A" />
                    <stop offset=".7" stopColor="#D6B46A" />
                    <stop offset="1" stopColor="#FFD98A" />
                  </>
                )}
                {capa.g === "hielo" && (
                  <>
                    <stop offset="0" stopColor="#FFFFFF" stopOpacity=".55" />
                    <stop offset=".5" stopColor="#E5E7EB" stopOpacity=".9" />
                    <stop offset="1" stopColor="#FFFFFF" stopOpacity=".55" />
                  </>
                )}
                {capa.g === "plata" && (
                  <>
                    <stop offset="0" stopColor="#E5E7EB" />
                    <stop offset=".5" stopColor="#FFFFFF" />
                    <stop offset="1" stopColor="#E5E7EB" />
                  </>
                )}
                {capa.g === "rojo" && (
                  <>
                    <stop offset="0" stopColor="#D9273F" />
                    <stop offset=".5" stopColor="#D9273F" stopOpacity=".7" />
                    <stop offset="1" stopColor="#D9273F" />
                  </>
                )}
              </linearGradient>
            </defs>
            <path
              d={capa.d(s)}
              fill="none"
              stroke={`url(#${id}-${capa.g})`}
              strokeWidth={capa.w}
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ))}
      </div>
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <i
          key={i}
          className="jp-particula"
          style={{
            left: `${8 + ((i * 37 + semilla * 11) % 84)}%`,
            ["--t" as string]: `${3 + (i % 4)}s`,
            ["--r" as string]: `${i * 0.7}s`,
          }}
        />
      ))}
    </div>
  );
}

/** Aviso global para el ruido de página durante la entrada de una tarjeta. */
const EVENTO_TV = "jp-tv-entra";

function RuidoPagina() {
  const [montado, setMontado] = useState(false);
  const [on, setOn] = useState(false);
  useEffect(() => {
    setMontado(true);
    let t = 0;
    let raf = 0;
    const alEntrar = () => {
      // Reinicia también el ruido global si el usuario vuelve a entrar rápidamente.
      setOn(false);
      window.cancelAnimationFrame(raf);
      raf = window.requestAnimationFrame(() => setOn(true));
      window.clearTimeout(t);
      t = window.setTimeout(() => setOn(false), 1500);
    };
    window.addEventListener(EVENTO_TV, alEntrar);
    return () => {
      window.removeEventListener(EVENTO_TV, alEntrar);
      window.clearTimeout(t);
      window.cancelAnimationFrame(raf);
    };
  }, []);
  return montado
    ? createPortal(
        <div className="jp-tv-ruido-pagina" data-on={on ? "1" : "0"} aria-hidden="true" />,
        document.body,
      )
    : null;
}

function TarjetaMusical({ t }: { t: Tarjeta }) {
  const ref = useRef<HTMLElement>(null);
  const movimiento = useMovimientoJP();
  const vivo = useRef(movimiento);
  vivo.current = movimiento;
  const [fase, setFase] = useState<"espera" | "corre" | "listo">("espera");
  const [visible, setVisible] = useState(false);
  const [lite, setLite] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let hecho = false;
    let timer = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e) return;
        setVisible(e.isIntersecting);
        if (!e.isIntersecting) {
          // La siguiente entrada, tanto al bajar como al subir, debe volver a disparar el efecto.
          if (hecho) {
            hecho = false;
            window.clearTimeout(timer);
            setFase("listo");
          }
          return;
        }
        if (hecho) return;
        hecho = true;
        if (reducido || !vivo.current) return setFase("listo");
        setLite(el.closest(".jp-escena")?.getAttribute("data-jp-nivel") === "bajo");
        setFase("corre");
        window.dispatchEvent(new Event(EVENTO_TV));
        timer = window.setTimeout(() => setFase("listo"), 1800);
      },
      { threshold: 0.2, rootMargin: "120px 0px -4% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <article
      ref={ref}
      className={`jp-prop jp-prop-${t.clave}`}
      data-tv={fase}
      data-vivo={visible ? "1" : "0"}
      data-lite={lite ? "1" : "0"}
      aria-label={`${t.titulo} — ${t.subtitulo}`}
    >
      <div
        className="jp-prop-ambiente"
        aria-hidden="true"
        style={{ backgroundImage: `url(${FOTO})` }}
      />
      <div className="jp-prop-foto">
        <img
          src={FOTO}
          alt="JP WISLEYS, DJ y productor, tocando junto a su logotipo"
          width={1600}
          height={900}
          loading="lazy"
          decoding="async"
        />
        <Onda semilla={t.semilla} bpm={t.bpm} />
      </div>
      <div className="jp-prop-cristal">
        <header className="jp-prop-texto" style={{ ["--d" as string]: "0.75s" }}>
          <h3 className="font-display">{t.titulo}</h3>
          <p>{t.subtitulo}</p>
        </header>
        <ul className="jp-prop-lista">
          {t.generos.map((g, i) => (
            <li
              key={g}
              className="jp-prop-texto font-display"
              style={{ ["--d" as string]: `${0.9 + i * 0.07}s` }}
            >
              <span>{g}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="jp-prop-tv" aria-hidden="true">
        <i className="jp-tv-barras" />
        <i className="jp-tv-lineas" />
        <i className="jp-tv-ruido" />
        <i className="jp-tv-banda" />
      </div>
    </article>
  );
}

export function Generos() {
  return (
    <Seccion id="generos">
      <EncabezadoSeccion kicker="Identidad musical" titulo="MI PROPUESTA MUSICAL." />
      <div className="grid gap-4 md:grid-cols-2">
        {TARJETAS.map((t) => (
          <TarjetaMusical key={t.clave} t={t} />
        ))}
      </div>
      <RuidoPagina />
    </Seccion>
  );
}
