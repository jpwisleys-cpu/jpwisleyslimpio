import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, KeyRound, Library, Moon, Play, Sun } from "lucide-react";
import { StoreApiContext, apiReal, type StoreApi } from "@/lib/store-api";
import { apiDemo, CLAVE_DEMO } from "@/lib/store-demo";
import { conservarSolo, fijarSesionDemo, tokensGuardados } from "@/lib/store-sesion";
import {
  ETIQUETA_TIPO,
  TIPOS_PRODUCTO,
  aDjTrack,
  type AccesoProducto,
  type DjTrack,
  type StoreProducto,
  type TipoProducto,
} from "@/lib/store-tipos";
import { DetalleProducto, Portada, TarjetaProducto, VistaBiblioteca } from "./StoreVistas";
import { DjLiquidPlayer } from "./DjLiquidPlayer";
import { ConfiguracionTienda } from "./ModoAdmin";
import { AJUSTES_BASE } from "@/lib/store-ajustes";
import "./store.css";

type Vista = "tienda" | "biblioteca";

const CINTA = [
  "Packs gratis",
  "Contenido exclusivo",
  "Lanzamientos",
  "Colecciones",
  "Música para DJs",
  "JP Wisleys",
];

function Cinta() {
  const fila = CINTA.map((t) => (
    <span key={t}>
      {t}
      <b>///</b>
    </span>
  ));
  return (
    <div className="jps-ticker" aria-hidden="true">
      <div className="jps-ticker-track">
        {fila}
        {fila}
        {fila}
        {fila}
      </div>
    </div>
  );
}

type Orden = "recientes" | "titulo" | "destacados";

const ALTURAS = Array.from(
  { length: 64 },
  (_, i) =>
    Math.round((0.35 + 0.65 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37))) * 100) / 100,
);

/** Ondas decorativas: indican sonido, no reproducen nada ni muestran datos. */
function Onda() {
  return (
    <div className="jps-onda" aria-hidden="true">
      {ALTURAS.map((h, i) => (
        <i key={i} style={{ "--i": i, "--h": h } as CSSProperties} />
      ))}
    </div>
  );
}

function Seccion({
  kicker,
  titulo,
  items,
  grande = false,
  orden = 0,
  onAbrir,
  onPlay,
}: {
  kicker: string;
  titulo: string;
  items: StoreProducto[];
  grande?: boolean;
  orden?: number;
  onAbrir: (p: StoreProducto) => void;
  onPlay: (p: StoreProducto) => void;
}) {
  if (items.length === 0) return null;
  return (
    <section className="jps-section" aria-label={titulo} style={{ order: orden }}>
      <div className="jps-section-head">
        <div>
          <p className="jps-kicker">{kicker}</p>
          <h2>{titulo}</h2>
        </div>
      </div>
      <div className={`jps-rail${grande ? " big" : ""}`}>
        {items.map((p, i) => (
          <TarjetaProducto key={p.id} p={p} n={i} onAbrir={onAbrir} onPlay={onPlay} />
        ))}
      </div>
    </section>
  );
}

export function StorePage({
  demo = false,
  filtroInicial,
}: {
  demo?: boolean;
  /** Filtro con el que se abre el catálogo (p. ej. desde la tarjeta "Pack musical gratis" del inicio). */
  filtroInicial?: { acceso?: AccesoProducto | undefined; tipo?: TipoProducto | undefined };
}) {
  const api: StoreApi = demo ? apiDemo : apiReal;
  fijarSesionDemo(demo);
  const [vista, setVista] = useState<Vista>("tienda");
  // El tema se lee tras montar (en el servidor no hay localStorage) para no crear diferencias de hidratación,
  // y solo se guarda cuando la persona lo cambia: así el valor guardado nunca se pisa con el valor inicial.
  const [tema, setTema] = useState<"light" | "dark">("light");
  useEffect(() => {
    try {
      if (window.localStorage.getItem("jps-store-theme") === "dark") setTema("dark");
    } catch {
      // La tienda sigue funcionando aunque el navegador bloquee el almacenamiento local.
    }
  }, []);
  const alternarTema = () => {
    const siguiente = tema === "light" ? "dark" : "light";
    setTema(siguiente);
    try {
      window.localStorage.setItem("jps-store-theme", siguiente);
    } catch {
      // El selector permanece operativo durante la sesión aunque no se pueda persistir.
    }
  };
  const [tokens, setTokens] = useState<string[]>([]);
  const [tipo, setTipo] = useState<TipoProducto | "todos">(filtroInicial?.tipo ?? "todos");
  const [acceso, setAcceso] = useState<AccesoProducto | "todos">(filtroInicial?.acceso ?? "todos");
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState<Orden>("recientes");
  const [detalleId, setDetalleId] = useState<string | null>(null);
  // Un único reproductor para toda la tienda: elegir otra pista reemplaza la actual.
  const [pista, setPista] = useState<DjTrack | null>(null);
  const [ordenPlay, setOrdenPlay] = useState(0);
  const [altoPlayer, setAltoPlayer] = useState(0);
  const reproducir = useCallback((p: StoreProducto) => {
    const t = aDjTrack(p);
    if (!t) return;
    setPista(t);
    setOrdenPlay((n) => n + 1);
  }, []);

  useEffect(() => setTokens(tokensGuardados()), []);

  // Si la URL trae un filtro (p. ej. ?acceso=gratuito&tipo=pack), aplicarlo también al navegar dentro de la tienda.
  const claveFiltro = `${filtroInicial?.acceso ?? ""}|${filtroInicial?.tipo ?? ""}`;
  const desplazado = useRef("");
  useEffect(() => {
    setAcceso(filtroInicial?.acceso ?? "todos");
    setTipo(filtroInicial?.tipo ?? "todos");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveFiltro]);

  const cat = useQuery({
    queryKey: ["store", demo ? "catalogo-demo" : "catalogo"],
    queryFn: () => api.catalogo(),
    staleTime: 60_000,
  });
  const bib = useQuery({
    queryKey: ["store", demo ? "biblioteca-demo" : "biblioteca", tokens],
    queryFn: async () => {
      const r = await api.biblioteca(tokens);
      conservarSolo(r.tokensValidos);
      return r;
    },
    enabled: tokens.length > 0,
  });

  // Si el servidor descarta claves caducadas o revocadas, se actualiza la lista local.
  useEffect(() => {
    if (bib.data && bib.data.tokensValidos.length !== tokens.length)
      setTokens(bib.data.tokensValidos);
  }, [bib.data, tokens.length]);

  const productos = useMemo(() => cat.data?.productos ?? [], [cat.data]);

  // Con filtro desde la URL, llevar al visitante al catálogo en cuanto está disponible.
  const hayCatalogo = productos.length > 0;
  useEffect(() => {
    if (!claveFiltro.replace("|", "") || !hayCatalogo || vista !== "tienda") return;
    if (desplazado.current === claveFiltro) return;
    desplazado.current = claveFiltro;
    const t = window.setTimeout(() => {
      const el = document.getElementById("jps-catalogo");
      if (!el) return;
      const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: sinMovimiento ? "auto" : "smooth", block: "start" });
    }, 120);
    return () => window.clearTimeout(t);
  }, [claveFiltro, hayCatalogo, vista]);
  const biblioteca = useMemo(
    () => (tokens.length > 0 ? (bib.data?.items ?? []) : []),
    [bib.data, tokens.length],
  );

  const abrir = useCallback((p: StoreProducto) => {
    setDetalleId(p.id);
    try {
      window.history.replaceState(null, "", `#${p.slug}`);
    } catch {
      /* nada */
    }
  }, []);
  const cerrar = useCallback(() => {
    setDetalleId(null);
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch {
      /* nada */
    }
  }, []);

  // Enlace directo a un producto: /store#slug-del-producto
  useEffect(() => {
    if (!productos.length) return;
    const h = decodeURIComponent(window.location.hash.slice(1));
    const p = h ? productos.find((x) => x.slug === h) : undefined;
    if (p) setDetalleId(p.id);
  }, [productos]);

  const detalle = productos.find((p) => p.id === detalleId) ?? null;
  const destacado = productos.find((p) => p.destacado) ?? null;
  const a = cat.data?.ajustes ?? AJUSTES_BASE;

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    const lista = productos.filter(
      (p) =>
        (tipo === "todos" || p.tipo === tipo) &&
        (acceso === "todos" || p.acceso === acceso) &&
        (!q ||
          [p.titulo, p.descripcion, p.artista, p.etiquetas].join(" ").toLowerCase().includes(q)),
    );
    const fecha = (p: StoreProducto) => (p.publicado ? Date.parse(p.publicado) : 0);
    if (orden === "titulo")
      return [...lista].sort((x, y) => x.titulo.localeCompare(y.titulo, "es"));
    if (orden === "destacados")
      return [...lista].sort(
        (x, y) => Number(y.destacado) - Number(x.destacado) || fecha(y) - fecha(x),
      );
    return [...lista].sort((x, y) => fecha(y) - fecha(x));
  }, [productos, tipo, acceso, busqueda, orden]);

  // Secciones del catálogo real: solo aparecen las que tienen contenido.
  const filtrando = tipo !== "todos" || acceso !== "todos" || busqueda.trim() !== "";
  const secciones = useMemo(() => {
    const fecha = (p: StoreProducto) => (p.publicado ? Date.parse(p.publicado) : 0);
    return {
      destacados: productos.filter((p) => p.destacado),
      ultimos: [...productos].sort((x, y) => fecha(y) - fecha(x)).slice(0, 8),
      gratis: productos.filter((p) => p.tipo === "pack" && p.acceso === "gratuito"),
      exclusivos: productos.filter((p) => p.tipo === "pack" && p.acceso === "exclusivo"),
      canciones: productos.filter((p) => p.tipo === "cancion"),
      colecciones: productos.filter((p) => p.tipo === "coleccion"),
    };
  }, [productos]);

  const irTienda = () => {
    setVista("tienda");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const irBiblioteca = () => {
    setVista("biblioteca");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <StoreApiContext.Provider value={api}>
      <main
        data-theme={tema}
        className={`jps-root${pista ? " jps-con-reproductor" : ""}`}
        style={
          pista && altoPlayer > 0
            ? ({ "--jpl-alto": `${altoPlayer}px` } as CSSProperties)
            : undefined
        }
      >
        {demo && (
          <div className="jps-demo" role="note">
            <b>MODO DEMO</b> · Canciones, archivos y descargas de ejemplo; nada se guarda ni se
            envía. Clave de prueba para el contenido exclusivo: <code>{CLAVE_DEMO}</code>
          </div>
        )}
        {a.verCinta && <Cinta />}
        <header className="jps-header">
          <div className="jps-header-in">
            <Link
              to="/"
              className="jps-back"
              aria-label="Volver a la página principal de JP Wisleys"
            >
              ← JP Wisleys
            </Link>
            <button
              type="button"
              className="jps-mark"
              onClick={irTienda}
              aria-label="Ir al inicio de la tienda"
            >
              {a.logoUrl && <img src={a.logoUrl} alt="" height={28} width={28} />}
              <span>
                <b>{a.nombre || "JP WISLEYS"}</b>
                <i>Multimedia Store</i>
              </span>
            </button>
            <nav className="jps-nav" aria-label="Tienda">
              <button type="button" aria-current={vista === "tienda"} onClick={irTienda}>
                Tienda
              </button>
              <button type="button" aria-current={vista === "biblioteca"} onClick={irBiblioteca}>
                Activar clave
              </button>
            </nav>
            <button
              type="button"
              className="jps-theme-btn"
              onClick={alternarTema}
              aria-label={tema === "light" ? "Activar modo noche" : "Activar modo día"}
              aria-pressed={tema === "dark"}
              title={tema === "light" ? "Modo noche" : "Modo día"}
            >
              {tema === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
            <button type="button" className="jps-lib-btn" onClick={irBiblioteca}>
              <Library size={15} /> Mi biblioteca{" "}
              {biblioteca.length > 0 && <em>{biblioteca.length}</em>}
            </button>
            <ConfiguracionTienda />
          </div>
        </header>

        {vista === "biblioteca" ? (
          <VistaBiblioteca
            items={biblioteca}
            tokens={tokens}
            cargando={bib.isLoading}
            alActivar={() => {
              setTokens(tokensGuardados());
              void bib.refetch();
            }}
            alOlvidar={() => setTokens([])}
            onAbrir={abrir}
          />
        ) : (
          <div className="jps-wrap" style={{ display: "flex", flexDirection: "column" }}>
            {a.bienvenida && <p className="jps-hero-sub">{a.bienvenida}</p>}
            {a.verHero && (
              <section className="jps-hero">
                <div>
                  <p className="jps-kicker">{a.antetitulo || "Música · Packs · Lanzamientos"}</p>
                  <h1>
                    {a.titulo || "JP WISLEYS"}
                    <span>{a.tituloDestacado || "Multimedia Store"}</span>
                  </h1>
                  <p className="jps-hero-sub">
                    {a.subtitulo ||
                      "Bienvenido a la tienda musical de JP Wisleys. Descarga lo gratuito, pide acceso a lo exclusivo y guarda todo en tu biblioteca personal con tus claves."}
                  </p>
                  <div className="jps-hero-cta">
                    <a className="jps-btn" href="#catalogo">
                      Explorar catálogo <ArrowRight size={16} />
                    </a>
                    <button type="button" className="jps-btn alt" onClick={irBiblioteca}>
                      <KeyRound size={15} /> Tengo una clave
                    </button>
                  </div>
                </div>
                <div className="jps-hero-card">
                  {a.imagenUrl ? (
                    <div className="jps-cover">
                      <img src={a.imagenUrl} alt="" />
                    </div>
                  ) : destacado ? (
                    <Portada p={destacado} />
                  ) : null}
                  <div className="jps-hero-info">
                    <p className="jps-kicker">{destacado ? "Destacado" : "Sonido para llevar"}</p>
                    {destacado && <h3>{destacado.titulo}</h3>}
                    <Onda />
                    {destacado && (
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                        {destacado.preview && (
                          <button
                            type="button"
                            className="jps-btn small"
                            onClick={() => reproducir(destacado)}
                          >
                            <Play size={14} fill="currentColor" /> Escuchar
                          </button>
                        )}
                        <button
                          type="button"
                          className="jps-btn alt small"
                          onClick={() => abrir(destacado)}
                        >
                          Ver detalles
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            )}

            {cat.data?.disponible && productos.length > 0 && !filtrando && (
              <>
                {a.verDestacado && (
                  <Seccion
                    kicker="Destacado"
                    titulo="Lanzamientos destacados"
                    items={secciones.destacados}
                    grande
                    orden={a.destacadoDespues ? 1 : 0}
                    onAbrir={abrir}
                    onPlay={reproducir}
                  />
                )}
                <Seccion
                  kicker="Novedades"
                  titulo="Últimos lanzamientos"
                  items={secciones.ultimos}
                  onAbrir={abrir}
                  onPlay={reproducir}
                />
                <Seccion
                  kicker="Sin costo"
                  titulo="Packs gratuitos"
                  items={secciones.gratis}
                  onAbrir={abrir}
                  onPlay={reproducir}
                />
                <Seccion
                  kicker="Con clave"
                  titulo="Packs exclusivos"
                  items={secciones.exclusivos}
                  onAbrir={abrir}
                  onPlay={reproducir}
                />
                <Seccion
                  kicker="Sencillos"
                  titulo="Canciones individuales"
                  items={secciones.canciones}
                  onAbrir={abrir}
                  onPlay={reproducir}
                />
                <Seccion
                  kicker="Selecciones"
                  titulo="Colecciones musicales"
                  items={secciones.colecciones}
                  onAbrir={abrir}
                  onPlay={reproducir}
                />
              </>
            )}

            <section className="jps-section" id="catalogo">
              <div className="jps-section-head">
                <div>
                  <p className="jps-kicker">Catálogo</p>
                  <h2>Explorar todo el catálogo</h2>
                </div>
                {cat.data?.disponible && (
                  <span className="jps-count">
                    {visibles.length} de {productos.length}
                  </span>
                )}
              </div>

              {cat.isLoading ? (
                <div className="jps-grid" aria-busy="true" aria-label="Cargando catálogo">
                  {Array.from({ length: 6 }, (_, i) => (
                    <div key={i} className="jps-skel" />
                  ))}
                </div>
              ) : cat.error ? (
                <div className="jps-empty">
                  <h3>No pudimos cargar la tienda</h3>
                  <p>Revisa tu conexión e inténtalo de nuevo en unos segundos.</p>
                  <button type="button" className="jps-btn" onClick={() => void cat.refetch()}>
                    Reintentar
                  </button>
                </div>
              ) : !cat.data?.disponible ? (
                <div className="jps-empty">
                  <h3>La tienda se está preparando</h3>
                  <p>
                    Muy pronto encontrarás aquí los packs, canciones y lanzamientos de JP Wisleys.
                  </p>
                </div>
              ) : productos.length === 0 ? (
                <div className="jps-empty">
                  <h3>Aún no hay publicaciones</h3>
                  <p>Cuando se publique el primer pack o lanzamiento aparecerá aquí.</p>
                </div>
              ) : (
                <>
                  <div className="jps-filters" id="jps-catalogo">
                    <div className="jps-chips" role="group" aria-label="Filtrar por tipo">
                      <button
                        type="button"
                        className="jps-chip"
                        aria-pressed={tipo === "todos"}
                        onClick={() => setTipo("todos")}
                      >
                        Todo
                      </button>
                      {TIPOS_PRODUCTO.map((t) => (
                        <button
                          key={t}
                          type="button"
                          className="jps-chip"
                          aria-pressed={tipo === t}
                          onClick={() => setTipo(t)}
                        >
                          {ETIQUETA_TIPO[t]}s
                        </button>
                      ))}
                    </div>
                    <div className="jps-chips" role="group" aria-label="Filtrar por acceso">
                      {(["todos", "gratuito", "exclusivo"] as const).map((ac) => (
                        <button
                          key={ac}
                          type="button"
                          className="jps-chip"
                          aria-pressed={acceso === ac}
                          onClick={() => setAcceso(ac)}
                        >
                          {ac === "todos" ? "Todos" : ac === "gratuito" ? "Gratis" : "Exclusivos"}
                        </button>
                      ))}
                    </div>
                    <select
                      className="jps-select"
                      value={orden}
                      onChange={(e) => setOrden(e.target.value as Orden)}
                      aria-label="Ordenar productos"
                    >
                      <option value="recientes">Más recientes</option>
                      <option value="destacados">Destacados primero</option>
                      <option value="titulo">Título A–Z</option>
                    </select>
                    <input
                      className="jps-search"
                      type="search"
                      placeholder="Buscar…"
                      value={busqueda}
                      onChange={(e) => setBusqueda(e.target.value)}
                      aria-label="Buscar en la tienda"
                    />
                  </div>
                  {visibles.length === 0 ? (
                    <div className="jps-empty">
                      <h3>Sin resultados</h3>
                      <p>Prueba con otro filtro o con otra búsqueda.</p>
                      <button
                        type="button"
                        className="jps-btn alt small"
                        onClick={() => {
                          setTipo("todos");
                          setAcceso("todos");
                          setBusqueda("");
                        }}
                      >
                        Quitar filtros
                      </button>
                    </div>
                  ) : (
                    <div className="jps-grid">
                      {visibles.map((p, i) => (
                        <TarjetaProducto
                          key={p.id}
                          p={p}
                          n={i}
                          onAbrir={abrir}
                          onPlay={reproducir}
                        />
                      ))}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}

        <footer className="jps-footer">
          <div className="jps-wrap jps-footer-in">
            <div>
              <b>{a.nombre || "JP WISLEYS"}</b>
              <br />
              <small>{a.descripcion || "Una plataforma musical de JP Wisleys"}</small>
            </div>
            <div className="jps-footer-links">
              <button type="button" onClick={irTienda}>
                Tienda
              </button>
              <button type="button" onClick={irBiblioteca}>
                Mi biblioteca
              </button>
              <Link to="/">Página principal</Link>
            </div>
            <small>© {new Date().getFullYear()} JP Wisleys · Todos los derechos reservados</small>
          </div>
        </footer>

        {detalle && (
          <DetalleProducto
            p={detalle}
            todos={productos}
            biblioteca={biblioteca}
            tokens={tokens}
            onCerrar={cerrar}
            onAbrir={abrir}
            onPlay={reproducir}
            irBiblioteca={irBiblioteca}
          />
        )}
        {pista && (
          <DjLiquidPlayer
            track={pista}
            orden={ordenPlay}
            onCerrar={() => setPista(null)}
            onAltura={setAltoPlayer}
          />
        )}
      </main>
    </StoreApiContext.Provider>
  );
}
