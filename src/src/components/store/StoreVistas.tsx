import { useEffect, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Check, Download, ExternalLink, KeyRound, Lock, Play, X } from "lucide-react";
import { useStoreApi, type StoreApi } from "@/lib/store-api";
import { guardarSesion, olvidarTodo } from "@/lib/store-sesion";
import { mensajeError } from "@/lib/etiquetas";
import { urlWhatsapp } from "@/lib/datos-jp";
import {
  ETIQUETA_ACCESO,
  ETIQUETA_ACCION,
  ETIQUETA_RED,
  ETIQUETA_TIPO,
  esDescargaDirecta,
  formatoBytes,
  type BibliotecaItem,
  type StoreArchivo,
  type StoreProducto,
} from "@/lib/store-tipos";

type ResultadoDescarga = { ok: true; url: string } | { ok: false; error: string };

/** Da formato al escribir: JPW-XXXX-XXXX-XXXX (o grupos de 4 si el código no empieza por JPW). */
function formatoClave(v: string): string {
  const limpio = v.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const cuerpo = limpio.startsWith("JPW") ? limpio.slice(3) : limpio;
  const grupos = (cuerpo.slice(0, 12).match(/.{1,4}/g) ?? []).join("-");
  return limpio.startsWith("JPW") ? (grupos ? `JPW-${grupos}` : limpio) : grupos;
}

function dispararDescarga(url: string) {
  const a = document.createElement("a");
  a.href = url;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

const semilla = (t: string): number => [...t].reduce((a, c) => a + c.charCodeAt(0), 0);

export function Portada({ p }: { p: StoreProducto }) {
  return (
    <div className="jps-cover">
      {p.portada ? (
        <img src={p.portada} alt={`Portada de ${p.titulo}`} loading="lazy" />
      ) : (
        <div className={`jps-cover-art t${semilla(p.titulo) % 4}`} aria-hidden="true">
          <b>{p.titulo.slice(0, 16)}</b>
        </div>
      )}
      <div className="jps-tags">
        <span className={`jps-tag ${p.acceso === "gratuito" ? "free" : "excl"}`}>
          {ETIQUETA_ACCESO[p.acceso]}
        </span>
        <span className="jps-tag">{ETIQUETA_TIPO[p.tipo]}</span>
      </div>
    </div>
  );
}

export function TarjetaProducto({
  p,
  onAbrir,
  onPlay,
  n = 0,
}: {
  p: StoreProducto;
  onAbrir: (p: StoreProducto) => void;
  onPlay: (p: StoreProducto) => void;
  /** Posición en la lista: escalona la animación de entrada. */
  n?: number;
}) {
  const detalle =
    p.tipo === "coleccion"
      ? `${p.items.length} ${p.items.length === 1 ? "producto" : "productos"}`
      : p.numArchivos > 0
        ? `${p.numArchivos} ${p.numArchivos === 1 ? "archivo" : "archivos"}`
        : "Para escuchar";
  const estado = p.acceso === "gratuito" ? "Disponible" : "Acceso con clave";
  return (
    <article className="jps-card" style={{ "--n": Math.min(n, 10) } as React.CSSProperties}>
      <button
        type="button"
        className="jps-card-open"
        onClick={() => onAbrir(p)}
        aria-label={`Abrir ${p.titulo}`}
      >
        <Portada p={p} />
        <div className="jps-card-body">
          <span className="jps-kicker">
            {[ETIQUETA_TIPO[p.tipo], p.artista].filter(Boolean).join(" · ")}
          </span>
          <h3>{p.titulo}</h3>
          {p.descripcion && <p className="jps-card-desc">{p.descripcion}</p>}
          <p className={`jps-card-meta${p.acceso === "exclusivo" ? " excl" : ""}`}>
            {estado} · {detalle}
          </p>
        </div>
      </button>
      {p.preview && (
        <button
          type="button"
          className="jps-play"
          onClick={() => onPlay(p)}
          aria-label={`Escuchar ${p.titulo}`}
        >
          <Play size={17} fill="currentColor" />
        </button>
      )}
    </article>
  );
}

function BotonDescarga({
  run,
  etiqueta = "Descargar",
}: {
  run: () => Promise<ResultadoDescarga>;
  etiqueta?: string;
}) {
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  return (
    <span style={{ display: "grid", gap: 6, justifyItems: "end" }}>
      <button
        type="button"
        className="jps-btn small"
        disabled={cargando}
        onClick={async () => {
          setCargando(true);
          setError("");
          try {
            const r = await run();
            if (r.ok) dispararDescarga(r.url);
            else setError(r.error);
          } catch (e) {
            setError(mensajeError(e, "No se pudo descargar."));
          } finally {
            setCargando(false);
          }
        }}
      >
        <Download size={14} /> {cargando ? "Preparando…" : etiqueta}
      </button>
      {error && <span className="jps-error">{error}</span>}
    </span>
  );
}

function ListaArchivos({
  archivos,
  descargar,
}: {
  archivos: StoreArchivo[];
  descargar: (a: StoreArchivo) => Promise<ResultadoDescarga>;
}) {
  return (
    <ul className="jps-files">
      {archivos.map((a) => (
        <li key={a.id}>
          <div>
            <b>{a.nombre}</b>
            <small>
              {[a.formato?.toUpperCase(), formatoBytes(a.bytes)].filter(Boolean).join(" · ")}
            </small>
          </div>
          <BotonDescarga run={() => descargar(a)} />
        </li>
      ))}
    </ul>
  );
}

async function descargarConClaves(
  api: StoreApi,
  tokens: string[],
  archivoId: string,
): Promise<ResultadoDescarga> {
  let ultimo = "No se pudo descargar este archivo.";
  for (const token of tokens) {
    const r = await api.descargarConClave(token, archivoId);
    if (r.ok) return r;
    ultimo = r.error;
  }
  return { ok: false, error: ultimo };
}

function FormularioSolicitud({ p }: { p: StoreProducto }) {
  const api = useStoreApi();
  const exclusivo = p.acceso === "exclusivo";
  const [nombre, setNombre] = useState("");
  const [contacto, setContacto] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [usuarios, setUsuarios] = useState<Record<string, string>>({});
  const [trap, setTrap] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [enlaceWa, setEnlaceWa] = useState("");

  // Tras guardar la solicitud, llevamos al cliente al WhatsApp de JP con el mensaje ya escrito.
  useEffect(() => {
    if (!enlaceWa) return;
    const t = window.setTimeout(() => window.location.assign(enlaceWa), 1500);
    return () => window.clearTimeout(t);
  }, [enlaceWa]);

  const mensajeWhatsapp = () => {
    const redes = exclusivo
      ? ""
      : p.requisitos
          .map(
            (q) =>
              `${ETIQUETA_ACCION[q.accion]} en ${ETIQUETA_RED[q.red]}: ${(usuarios[q.id] ?? "").trim()}`,
          )
          .join("\n");
    return [
      "Hola JP, acabo de enviar mi solicitud en la tienda.",
      `Producto: ${p.titulo}`,
      `Tipo: ${exclusivo ? "acceso exclusivo (pago / autorización)" : "Social Gate (ya completé las acciones)"}`,
      `Nombre: ${nombre.trim()}`,
      redes && `Mis usuarios:\n${redes}`,
      "Quedo atento(a) para recibir mi clave por este chat.",
    ]
      .filter(Boolean)
      .join("\n");
  };

  if (enviado)
    return (
      <div className="jps-box ok" role="status">
        <h3>Solicitud enviada</h3>
        {api.demo ? (
          <p className="jps-note">
            Modo demo: no se guardó ninguna solicitud ni se abrió WhatsApp. En la tienda real, aquí
            se te llevaría al WhatsApp de JP con tu solicitud ya escrita. Para probar el desbloqueo
            usa la clave de prueba en <b>Mi biblioteca</b>.
          </p>
        ) : (
          <p className="jps-note">
            Te estamos llevando a WhatsApp para que JP reciba tu solicitud y te envíe la clave por
            ese chat. Cuando la tengas, actívala en <b>Mi biblioteca</b> para descargar.
          </p>
        )}
        {enlaceWa && (
          <a className="jps-btn" href={enlaceWa} target="_blank" rel="noopener noreferrer">
            Abrir WhatsApp <ArrowRight size={15} />
          </a>
        )}
      </div>
    );

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    try {
      const r = await api.solicitar({
        productoId: p.id,
        nombre,
        contacto,
        mensaje,
        evidencia: p.requisitos.map((q) => ({ requisitoId: q.id, usuario: usuarios[q.id] ?? "" })),
        trap,
      });
      if (r.ok) {
        if (!api.demo) setEnlaceWa(urlWhatsapp(mensajeWhatsapp()));
        setEnviado(true);
      } else setError(r.error);
    } catch (err) {
      setError(mensajeError(err, "No se pudo enviar la solicitud."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <form className="jps-box" onSubmit={enviar}>
      <h3>{exclusivo ? "Pide tu acceso" : "Desbloquea la descarga"}</h3>
      <p className="jps-note">
        {exclusivo
          ? "Este contenido es de acceso privado. Cuéntanos quién eres y revisaremos tu solicitud."
          : "Completa estas acciones y escribe tu usuario en cada red. Revisamos cada solicitud antes de enviarte tu clave."}
      </p>
      {!exclusivo && (
        <ol className="jps-req">
          {p.requisitos.map((r) => (
            <li key={r.id}>
              <strong>
                {ETIQUETA_ACCION[r.accion]} · {ETIQUETA_RED[r.red]}
              </strong>
              <a href={r.url} target="_blank" rel="noopener noreferrer">
                Abrir enlace <ExternalLink size={11} style={{ display: "inline" }} />
              </a>
              <input
                className="jps-input"
                placeholder="Tu usuario en esa red"
                value={usuarios[r.id] ?? ""}
                onChange={(ev) => setUsuarios((u) => ({ ...u, [r.id]: ev.target.value }))}
                required
                maxLength={80}
                aria-label={`Tu usuario en ${ETIQUETA_RED[r.red]}`}
              />
            </li>
          ))}
        </ol>
      )}
      <div className="jps-field">
        <label htmlFor={`n-${p.id}`}>Tu nombre</label>
        <input
          id={`n-${p.id}`}
          className="jps-input"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
          minLength={2}
          maxLength={120}
          autoComplete="name"
        />
      </div>
      <div className="jps-field">
        <label htmlFor={`c-${p.id}`}>Tu WhatsApp (por ahí recibirás la clave)</label>
        <input
          id={`c-${p.id}`}
          className="jps-input"
          value={contacto}
          onChange={(e) => setContacto(e.target.value)}
          required
          minLength={3}
          maxLength={160}
          autoComplete="off"
        />
      </div>
      {exclusivo && (
        <div className="jps-field">
          <label htmlFor={`m-${p.id}`}>Mensaje (opcional)</label>
          <textarea
            id={`m-${p.id}`}
            className="jps-input"
            value={mensaje}
            onChange={(e) => setMensaje(e.target.value)}
            maxLength={1000}
          />
        </div>
      )}
      <input
        className="jps-trap"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        value={trap}
        onChange={(e) => setTrap(e.target.value)}
        name="sitio-web"
      />
      {error && (
        <p className="jps-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="jps-btn" disabled={enviando}>
        {enviando ? "Enviando…" : "Enviar solicitud"} <ArrowRight size={15} />
      </button>
    </form>
  );
}

export function DetalleProducto({
  p,
  todos,
  biblioteca,
  tokens,
  onCerrar,
  onAbrir,
  onPlay,
  irBiblioteca,
}: {
  p: StoreProducto;
  todos: StoreProducto[];
  biblioteca: BibliotecaItem[];
  tokens: string[];
  onCerrar: () => void;
  onAbrir: (p: StoreProducto) => void;
  onPlay: (p: StoreProducto) => void;
  irBiblioteca: () => void;
}) {
  const poseido = biblioteca.find((i) => i.producto.id === p.id);
  const directo = !poseido && esDescargaDirecta(p);
  const api = useStoreApi();
  const libres = useQuery({ queryKey: ["store", "libres", api.demo, p.id], queryFn: () => api.archivosLibres(p.id), enabled: directo });
  const enlacesLibres = useQuery({ queryKey: ["store", "enlaces-libres", api.demo, p.id], queryFn: () => api.enlacesLibres(p.id), enabled: directo });
  const hijos = p.items
    .map((id) => todos.find((x) => x.id === id))
    .filter((x): x is StoreProducto => !!x);
  const pideSolicitud =
    !poseido &&
    !directo &&
    (p.acceso === "exclusivo" || p.requisitos.length > 0) &&
    p.tipo !== "coleccion";
  const pideSolicitudColeccion = !poseido && p.tipo === "coleccion" && p.acceso === "exclusivo";

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", tecla);
    const previo = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", tecla);
      document.body.style.overflow = previo;
    };
  }, [onCerrar]);

  return (
    <div className="jps-overlay" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div
        className="jps-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={p.titulo}
        style={
          p.portada ? ({ "--portada": `url("${p.portada}")` } as React.CSSProperties) : undefined
        }
      >
        <div className="jps-sheet-bar">
          <span>
            {ETIQUETA_TIPO[p.tipo]} / {ETIQUETA_ACCESO[p.acceso]}
          </span>
          <button type="button" className="jps-close" onClick={onCerrar} aria-label="Cerrar">
            <X size={18} />
          </button>
        </div>
        <div className="jps-sheet-body">
          <div className="jps-sheet-top">
            <Portada p={p} />
            <div style={{ display: "grid", gap: 14 }}>
              <h2>{p.titulo}</h2>
              {(p.artista || p.lanzamiento || p.promo) && (
                <p className="jps-card-meta">
                  {[p.promo, p.artista, p.lanzamiento, p.etiquetas].filter(Boolean).join(" · ")}
                </p>
              )}
              {p.resumen && <p className="jps-desc">{p.resumen}</p>}
              {p.descripcion && <p className="jps-desc">{p.descripcion}</p>}
              {p.preview && (
                <button
                  type="button"
                  className="jps-btn alt small"
                  style={{ justifySelf: "start" }}
                  onClick={() => onPlay(p)}
                >
                  <Play size={14} fill="currentColor" /> Escuchar adelanto
                </button>
              )}
            </div>
          </div>

          {p.imagenes && p.imagenes.length > 0 && <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{p.imagenes.map((src,i)=><img key={`${p.id}-gallery-${i}`} src={src} alt={`${p.titulo} imagen ${i+1}`} loading="lazy" className="aspect-square w-full rounded-xl border border-white/10 object-cover"/>)}</div>}

          {poseido && poseido.archivos.length > 0 && (
            <div className="jps-box ok">
              <h3>
                <Check size={18} style={{ display: "inline", verticalAlign: "-3px" }} /> Tienes
                acceso
              </h3>
              <ListaArchivos
                archivos={poseido.archivos}
                descargar={(a) => descargarConClaves(api, tokens, a.id)}
              />
            </div>
          )}

          {directo && (
            <div className="jps-box">
              <h3>Descarga gratuita</h3>
              {libres.isLoading || enlacesLibres.isLoading ? (
                <p className="jps-note">Cargando archivos…</p>
              ) : libres.data && libres.data.length > 0 ? (
                <ListaArchivos archivos={libres.data} descargar={(a) => api.descargarLibre(a.id)} />
              ) : null}
              {enlacesLibres.data?.map((link) => <a key={link.id} className="jps-btn alt small" href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => { void api.registrarClickEnlace(p.id, link.id); }}><ExternalLink size={14}/>{link.nombre}</a>)}
              {(!libres.data?.length && !enlacesLibres.data?.length) && <p className="jps-note">Los archivos no están disponibles por ahora.</p>}
            </div>
          )}

          {(pideSolicitud || pideSolicitudColeccion) && <FormularioSolicitud p={p} />}

          {(pideSolicitud || pideSolicitudColeccion) && (
            <button
              type="button"
              className="jps-btn alt small"
              style={{ justifySelf: "start" }}
              onClick={() => {
                onCerrar();
                irBiblioteca();
              }}
            >
              <KeyRound size={14} /> Ya tengo una clave
            </button>
          )}

          {p.tipo === "coleccion" && (
            <div style={{ display: "grid", gap: 12 }}>
              <p className="jps-kicker">Contenido de la colección</p>
              {hijos.length === 0 ? (
                <p className="jps-note">Esta colección aún no tiene productos publicados.</p>
              ) : (
                <div className="jps-sub-items">
                  {hijos.map((h) => (
                    <TarjetaProducto key={h.id} p={h} onAbrir={onAbrir} onPlay={onPlay} />
                  ))}
                </div>
              )}
            </div>
          )}

          {!poseido &&
            !directo &&
            !pideSolicitud &&
            !pideSolicitudColeccion &&
            p.tipo !== "coleccion" && (
              <div className="jps-box">
                <h3>Solo para escuchar</h3>
                <p className="jps-note">
                  Este lanzamiento no tiene archivos para descargar por ahora.
                </p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}

export function VistaBiblioteca({
  items,
  tokens,
  cargando,
  alActivar,
  alOlvidar,
  onAbrir,
}: {
  items: BibliotecaItem[];
  tokens: string[];
  cargando: boolean;
  alActivar: () => void;
  alOlvidar: () => void;
  onAbrir: (p: StoreProducto) => void;
}) {
  const api = useStoreApi();
  const [codigo, setCodigo] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [exito, setExito] = useState(false);

  const activar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError("");
    setExito(false);
    try {
      const r = await api.activarClave(codigo);
      if (r.ok) {
        guardarSesion(r.token, r.expira);
        setCodigo("");
        setExito(true);
        alActivar();
      } else setError(r.error);
    } catch (err) {
      setError(mensajeError(err, "No se pudo activar la clave."));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="jps-wrap">
      <div className="jps-lib">
        <div style={{ display: "grid", gap: 18 }}>
          <p className="jps-kicker">Mi biblioteca</p>
          <h2>Tus claves, tu música.</h2>
          <form className="jps-box" onSubmit={activar}>
            <h3>Activar una clave</h3>
            <p className="jps-note">
              Escribe el código que recibiste. Se guarda solo en este dispositivo.
            </p>
            <div className="jps-field">
              <label htmlFor="jps-clave">Código de acceso</label>
              <input
                id="jps-clave"
                className="jps-input jps-clave"
                placeholder="JPW-XXXX-XXXX-XXXX"
                value={codigo}
                onChange={(e) => {
                  setCodigo(formatoClave(e.target.value));
                  setError("");
                  setExito(false);
                }}
                autoComplete="off"
                spellCheck={false}
                maxLength={18}
                aria-invalid={!!error}
              />
            </div>
            {error && (
              <p className="jps-error" role="alert">
                {error}
              </p>
            )}
            {exito && (
              <p className="jps-note" role="status" style={{ color: "var(--ok)" }}>
                <Check size={15} style={{ display: "inline", verticalAlign: "-3px" }} /> Clave
                activada: tu acceso ya está desbloqueado en la biblioteca.
              </p>
            )}
            <button
              type="submit"
              className="jps-btn"
              disabled={enviando || codigo.trim().length < 6}
            >
              <KeyRound size={15} /> {enviando ? "Activando…" : "Activar"}
            </button>
          </form>
          {tokens.length > 0 && (
            <button
              type="button"
              className="jps-btn alt small"
              style={{ justifySelf: "start" }}
              onClick={() => {
                olvidarTodo();
                alOlvidar();
              }}
            >
              Quitar mis claves de este dispositivo
            </button>
          )}
        </div>

        <div className="jps-lib-list">
          {cargando ? (
            <p className="jps-loading">Cargando</p>
          ) : items.length === 0 ? (
            <div className="jps-empty">
              <Lock size={30} />
              <h3>Aún no hay nada aquí</h3>
              <p>Cuando actives una clave, tus packs y canciones aparecerán en esta biblioteca.</p>
            </div>
          ) : (
            items.map((i) => (
              <section className="jps-lib-item" key={i.producto.id}>
                <header>
                  <h3>{i.producto.titulo}</h3>
                  <button
                    type="button"
                    className="jps-btn alt small"
                    onClick={() => onAbrir(i.producto)}
                  >
                    Ver
                  </button>
                </header>
                {i.archivos.length > 0 && <ListaArchivos archivos={i.archivos} descargar={(a) => descargarConClaves(api, tokens, a.id)} />}
                {i.enlaces && i.enlaces.length > 0 && <ul className="jps-files">{i.enlaces.map((link) => <li key={link.id}><div><b>{link.nombre}</b><small>{link.proveedor.replace("_", " ")} · {link.modo === "direct" ? "Descarga directa" : "Abrir página de descarga"}</small></div><a className="jps-btn alt small" href={link.url} target="_blank" rel="noopener noreferrer" onClick={() => { void api.registrarClickEnlace(i.producto.id, link.id, tokens); }}><ExternalLink size={14}/> Abrir</a></li>)}</ul>}
                {i.archivos.length === 0 && (!i.enlaces || i.enlaces.length === 0) && <p className="jps-note" style={{ padding: 14 }}>{i.producto.tipo === "coleccion" ? "Colección: sus productos están en esta biblioteca." : "Sin archivos ni enlaces disponibles por ahora."}</p>}
              </section>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
