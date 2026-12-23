import { useEffect, useRef, useState, type DragEvent, type FormEvent, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Copy, KeyRound, Plus, Trash2, Upload } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import {
  adminStoreConfirmarSubida,
  adminStoreDistribucionConfig,
  adminStoreCrearClave,
  adminStoreGuardarProducto,
  adminStoreEnlaceGuardar,
  adminStoreListar,
  adminStoreQuitarArchivo,
  adminStoreQuitarMedio,
  adminStoreResolverSolicitud,
  adminStoreRevocarClave,
  adminStoreUrlSubida,
} from "@/lib/store-admin.functions";
import {
  adminStoreAjustarProducto,
  adminStoreCrearLote,
  adminStoreDuplicarProducto,
  adminStoreEliminarProducto,
  adminStoreEnRevision,
  adminStoreExtra,
  adminStoreGestion,
  adminStoreReactivarClave,
} from "@/lib/store-gestion.functions";
import { Interruptor } from "./controles";
import { Buscador, Selector, csv, useAccion } from "./music/comun";
import {
  Archivos,
  Dashboard,
  Descargas,
  Galeria,
  Reportes,
  Requisitos,
  Usuarios,
} from "./music/Secciones";
import { Actividad, Configuracion, Contenido, FichaProducto } from "./music/Contenido";
import { EnlacesProducto } from "./music/EnlacesProducto";
import { ConfiguracionDistribucion } from "./music/ConfiguracionDistribucion";
import { MediosAdicionales } from "./music/MediosAdicionales";
import "./music/music.css";
import { mensajeError } from "@/lib/etiquetas";
import {
  ACCESOS,
  ACCIONES,
  ESTADOS_PRODUCTO,
  ETIQUETA_ACCESO,
  ETIQUETA_ACCION,
  ETIQUETA_RED,
  ETIQUETA_TIPO,
  REDES,
  TIPOS_PRODUCTO,
  formatoBytes,
  type AccesoProducto,
  type Accion,
  type EstadoProducto,
  type Red,
  type TipoProducto,
} from "@/lib/store-tipos";
import { Cargando, ErrorCaja, Panel, Vacio, fechaHora } from "./ui";

type Datos = Awaited<ReturnType<typeof adminStoreListar>>;
type Producto = Datos["productos"][number];
type Solicitud = Datos["solicitudes"][number];

const campo =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm text-jp-hielo outline-none focus:border-cyan-300/50";
const etiquetaCampo =
  "mb-1 block text-[10px] font-semibold uppercase tracking-[0.14em] text-(--cc-suave)";

function Campo({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className={etiquetaCampo}>{etiqueta}</span>
      {children}
    </label>
  );
}

const Aviso = ({ tono, children }: { tono: "ok" | "warn" | "error"; children: ReactNode }) => (
  <p
    role={tono === "error" ? "alert" : "status"}
    className={`rounded-xl border px-3 py-2 text-xs leading-5 ${
      tono === "ok"
        ? "border-emerald-300/25 bg-emerald-300/[0.06] text-emerald-100"
        : tono === "warn"
          ? "border-amber-300/25 bg-amber-300/[0.06] text-amber-100"
          : "border-red-400/30 bg-red-400/10 text-red-200"
    }`}
  >
    {children}
  </p>
);

const Etiqueta = ({
  texto,
  tono = "gris",
}: {
  texto: string;
  tono?: "gris" | "verde" | "ambar" | "rojo" | "cian";
}) => (
  <span
    className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] ${
      {
        gris: "border-white/15 text-(--cc-suave)",
        verde: "border-emerald-300/30 text-emerald-200",
        ambar: "border-amber-300/30 text-amber-200",
        rojo: "border-red-300/30 text-red-200",
        cian: "border-cyan-300/30 text-cyan-200",
      }[tono]
    }`}
  >
    {texto}
  </span>
);

const slugDe = (t: string): string =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

function enlaceWhatsapp(contacto: string, texto: string): string | null {
  if (contacto.includes("@")) return null;
  let d = contacto.replace(/\D/g, "");
  if (d.length === 10 && d.startsWith("3")) d = `57${d}`;
  return d.length >= 10 ? `https://wa.me/${d}?text=${encodeURIComponent(texto)}` : null;
}

function CodigoUnico({
  codigo,
  extra,
  onCerrar,
}: {
  codigo: string;
  extra?: ReactNode;
  onCerrar: () => void;
}) {
  const [copiado, setCopiado] = useState(false);
  return (
    <div className="space-y-2 rounded-2xl border border-emerald-300/30 bg-emerald-300/[0.06] p-4">
      <p className="text-xs text-emerald-100">
        Esta clave se muestra <b>una sola vez</b>. Cópiala y envíasela al cliente; no se puede
        volver a ver.
      </p>
      <p className="select-all break-all rounded-xl bg-black/30 px-3 py-3 text-center font-mono text-lg tracking-widest text-jp-hielo">
        {codigo}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="cc-boton"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(codigo);
              setCopiado(true);
            } catch {
              /* sin portapapeles */
            }
          }}
        >
          <Copy size={14} /> {copiado ? "Copiada" : "Copiar clave"}
        </button>
        {extra}
        <button type="button" className="cc-boton" onClick={onCerrar}>
          Ya la guardé
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Subida de archivos
const LIMITE: Record<"portada" | "preview" | "archivo", number> = {
  portada: 8 * 1024 * 1024,
  preview: 30 * 1024 * 1024,
  archivo: 200 * 1024 * 1024,
};

async function sha256Archivo(file: File): Promise<string | null> {
  if (file.size > 100 * 1024 * 1024 || !globalThis.crypto?.subtle) return null;
  const h = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, "0")).join("");
}

async function subir(productoId: string, tipo: "portada" | "preview" | "archivo", file: File) {
  const config = await adminStoreDistribucionConfig();
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const categoria = tipo === "portada" ? "cover" : tipo === "preview" ? "preview" : ["zip", "rar", "7z"].includes(ext) ? "archive" : ["mp3", "wav", "flac", "aif", "aiff", "m4a", "ogg"].includes(ext) ? "audio" : "other";
  const maximo = Number(config.limits[categoria] ?? LIMITE[tipo]);
  if (file.size > maximo)
    throw new Error(`El archivo pesa ${formatoBytes(file.size)}; el máximo configurado es ${formatoBytes(maximo)}.`);
  const u = await adminStoreUrlSubida({ data: { productoId, tipo, nombre: file.name } });
  const r = await supabase.storage
    .from(u.bucket)
    .uploadToSignedUrl(u.path, u.token, file, file.type ? { contentType: file.type } : undefined);
  if (r.error)
    throw new Error(
      "No se pudo subir el archivo. Revisa el límite de tamaño de tu almacenamiento.",
    );
  const sha256 = tipo === "archivo" ? await sha256Archivo(file) : null;
  await adminStoreConfirmarSubida({
    data: { productoId, tipo, path: u.path, nombre: file.name, bytes: file.size, sha256 },
  });
}

function Medios({ p, refrescar }: { p: Producto; refrescar: () => void }) {
  const [ocupado, setOcupado] = useState("");
  const [error, setError] = useState("");
  const [progreso, setProgreso] = useState("");
  const cancelar = useRef(false);

  const subirVarios = async (tipo: "portada" | "preview" | "archivo", files: File[]) => {
    cancelar.current = false;
    try {
      for (const [i, f] of files.entries()) {
        if (cancelar.current) break;
        setProgreso(`${i + 1} de ${files.length}: ${f.name}`);
        await subir(p.id, tipo, f);
      }
    } finally {
      setProgreso("");
      refrescar(); // también muestra lo que sí alcanzó a subir
    }
  };
  const soltar = (e: DragEvent) => {
    e.preventDefault();
    const files = [...e.dataTransfer.files];
    if (files.length && !ocupado) void ejecutar("archivo", () => subirVarios("archivo", files));
  };

  const ejecutar = async (etiqueta: string, fn: () => Promise<unknown>) => {
    setOcupado(etiqueta);
    setError("");
    try {
      await fn();
      refrescar();
    } catch (e) {
      setError(mensajeError(e, "No se pudo completar la acción."));
    } finally {
      setOcupado("");
    }
  };
  const elegir = (tipo: "portada" | "preview" | "archivo", accept: string, multiple = false) => (
    <label className="cc-boton cursor-pointer">
      <Upload size={14} />{" "}
      {ocupado === tipo
        ? "Subiendo…"
        : tipo === "archivo"
          ? "Subir archivos"
          : tipo === "portada"
            ? "Subir portada"
            : "Subir adelanto"}
      <input
        type="file"
        className="sr-only"
        accept={accept}
        multiple={multiple}
        disabled={!!ocupado}
        onChange={(e) => {
          const files = [...(e.target.files ?? [])];
          e.target.value = "";
          if (files.length) void ejecutar(tipo, () => subirVarios(tipo, files));
        }}
      />
    </label>
  );

  return (
    <div className="space-y-4">
      {error && <Aviso tono="error">{error}</Aviso>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2 rounded-2xl border border-white/10 p-3">
          <p className={etiquetaCampo}>Portada (JPG, PNG o WebP · máx. 8 MB)</p>
          {p.portada ? (
            <img src={p.portada} alt="Portada" className="h-32 w-32 rounded-xl object-cover" />
          ) : (
            <p className="text-xs text-(--cc-suave)">
              Sin portada: la tienda mostrará una por defecto.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {elegir("portada", "image/jpeg,image/png,image/webp")}
            {p.portada && (
              <button
                type="button"
                className="cc-boton"
                disabled={!!ocupado}
                onClick={() =>
                  void ejecutar("q", () =>
                    adminStoreQuitarMedio({ data: { productoId: p.id, tipo: "portada" } }),
                  )
                }
              >
                Quitar
              </button>
            )}
          </div>
        </div>
        <div className="space-y-2 rounded-2xl border border-white/10 p-3">
          <p className={etiquetaCampo}>Adelanto de audio (MP3, M4A, WAV, OGG · máx. 30 MB)</p>
          {p.preview ? (
            <audio controls src={p.preview} className="w-full" />
          ) : (
            <p className="text-xs text-(--cc-suave)">
              Sin adelanto. El adelanto es público: sube solo un fragmento.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {elegir("preview", "audio/mpeg,audio/mp4,audio/wav,audio/ogg,.mp3,.m4a,.wav,.ogg")}
            {p.preview && (
              <button
                type="button"
                className="cc-boton"
                disabled={!!ocupado}
                onClick={() =>
                  void ejecutar("q", () =>
                    adminStoreQuitarMedio({ data: { productoId: p.id, tipo: "preview" } }),
                  )
                }
              >
                Quitar
              </button>
            )}
          </div>
        </div>
      </div>

      {progreso && (
        <div role="status" className="flex flex-wrap items-center gap-3 text-xs">
          <span>Subiendo {progreso}</span>
          <button type="button" className="cc-boton" onClick={() => (cancelar.current = true)}>
            Cancelar los siguientes
          </button>
        </div>
      )}
      <div
        className="space-y-2 rounded-2xl border border-dashed border-white/20 p-3"
        onDragOver={(e) => e.preventDefault()}
        onDrop={soltar}
      >
        <p className="text-xs text-(--cc-suave)">Arrastra aquí uno o varios archivos.</p>
        <p className={etiquetaCampo}>Archivos descargables (privados · límite configurable por formato)</p>
        {p.archivos.length === 0 ? (
          <p className="text-xs text-(--cc-suave)">
            Aún no hay archivos. Súbelos aquí; solo se entregan con enlaces temporales.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {p.archivos.map((a) => (
              <li
                key={a.id}
                className="flex items-center gap-3 rounded-xl bg-white/[0.03] px-3 py-2 text-xs"
              >
                <span className="min-w-0 flex-1 break-all text-jp-hielo">{a.nombre}</span>
                <span className="shrink-0 text-(--cc-suave)">{formatoBytes(a.bytes)}</span>
                <button
                  type="button"
                  aria-label={`Quitar ${a.nombre}`}
                  className="shrink-0 text-red-300 hover:text-red-200"
                  disabled={!!ocupado}
                  onClick={() => {
                    if (
                      window.confirm(
                        `¿Quitar «${a.nombre}»? Los clientes ya no podrán descargarlo.`,
                      )
                    )
                      void ejecutar("q", () =>
                        adminStoreQuitarArchivo({ data: { archivoId: a.id } }),
                      );
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {elegir("archivo", ".zip,.rar,.7z,.mp3,.wav,.flac,.aif,.aiff,.m4a,.mp4,.mov,.pdf", true)}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Editor de producto
interface Borrador {
  id: string | undefined;
  slug: string;
  titulo: string;
  tipo: TipoProducto;
  acceso: AccesoProducto;
  estado: EstadoProducto;
  descripcion: string;
  destacado: boolean;
  orden: number;
  requisitos: { red: Red; accion: Accion; url: string }[];
  items: string[];
}

const nuevoBorrador = (): Borrador => ({
  id: undefined,
  slug: "",
  titulo: "",
  tipo: "pack",
  acceso: "gratuito",
  estado: "borrador",
  descripcion: "",
  destacado: false,
  orden: 0,
  requisitos: [],
  items: [],
});

const deProducto = (p: Producto): Borrador => ({
  id: p.id,
  slug: p.slug,
  titulo: p.titulo,
  tipo: p.tipo,
  acceso: p.acceso,
  estado: p.estado,
  descripcion: p.descripcion,
  destacado: p.destacado,
  orden: p.orden,
  requisitos: p.requisitos.map((r) => ({ red: r.red, accion: r.accion, url: r.url })),
  items: p.items,
});

function Editor({
  inicial,
  producto,
  todos,
  alGuardar,
  alCerrar,
  refrescar,
}: {
  inicial: Borrador;
  producto: Producto | undefined;
  todos: Producto[];
  alGuardar: (id: string) => void;
  alCerrar: () => void;
  refrescar: () => void;
}) {
  const [b, setB] = useState<Borrador>(inicial);
  const [slugManual, setSlugManual] = useState(!!inicial.id);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [ok, setOk] = useState("");
  const cambiar = <K extends keyof Borrador>(k: K, v: Borrador[K]) =>
    setB((x) => ({ ...x, [k]: v }));

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    setGuardando(true);
    setError("");
    setOk("");
    try {
      const r = await adminStoreGuardarProducto({
        data: {
          ...b,
          requisitos: b.acceso === "gratuito" && b.tipo !== "coleccion" ? b.requisitos : [],
        },
      });
      setOk("Guardado.");
      alGuardar(r.id);
    } catch (err) {
      setError(mensajeError(err, "No se pudo guardar."));
    } finally {
      setGuardando(false);
    }
  };

  const hijosPosibles = todos.filter((x) => x.id !== b.id && x.tipo !== "coleccion");

  return (
    <Panel
      titulo={b.id ? `Editar: ${inicial.titulo || "producto"}` : "Nuevo producto"}
      accion={
        <button type="button" className="cc-boton" onClick={alCerrar}>
          Cerrar
        </button>
      }
    >
      <form onSubmit={guardar} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Título">
            <input
              className={campo}
              value={b.titulo}
              required
              minLength={2}
              maxLength={160}
              onChange={(e) => {
                cambiar("titulo", e.target.value);
                if (!slugManual) cambiar("slug", slugDe(e.target.value));
              }}
            />
          </Campo>
          <Campo etiqueta="Enlace (slug) · /store#…">
            <input
              className={campo}
              value={b.slug}
              required
              pattern="[a-z0-9\-]{2,80}"
              onChange={(e) => {
                setSlugManual(true);
                cambiar("slug", e.target.value);
              }}
            />
          </Campo>
          <Campo etiqueta="Tipo">
            <select
              className={campo}
              value={b.tipo}
              onChange={(e) => cambiar("tipo", e.target.value as TipoProducto)}
            >
              {TIPOS_PRODUCTO.map((t) => (
                <option key={t} value={t}>
                  {ETIQUETA_TIPO[t]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Acceso">
            <select
              className={campo}
              value={b.acceso}
              onChange={(e) => cambiar("acceso", e.target.value as AccesoProducto)}
            >
              {ACCESOS.map((a) => (
                <option key={a} value={a}>
                  {ETIQUETA_ACCESO[a]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Estado">
            <select
              className={campo}
              value={b.estado}
              onChange={(e) => cambiar("estado", e.target.value as EstadoProducto)}
            >
              {ESTADOS_PRODUCTO.map((s) => (
                <option key={s} value={s}>
                  {s === "borrador"
                    ? "Borrador (oculto)"
                    : s === "publicado"
                      ? "Publicado"
                      : "Archivado (oculto)"}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Orden (menor = primero)">
            <input
              type="number"
              className={campo}
              value={b.orden}
              min={-9999}
              max={9999}
              onChange={(e) => cambiar("orden", Number(e.target.value) || 0)}
            />
          </Campo>
        </div>
        <Campo etiqueta="Descripción">
          <textarea
            className={`${campo} min-h-24`}
            value={b.descripcion}
            maxLength={4000}
            onChange={(e) => cambiar("descripcion", e.target.value)}
          />
        </Campo>
        <label className="flex items-center gap-2 text-xs text-jp-hielo">
          <input
            type="checkbox"
            checked={b.destacado}
            onChange={(e) => cambiar("destacado", e.target.checked)}
          />{" "}
          Mostrar como destacado en la portada de la tienda
        </label>

        {b.acceso === "gratuito" && b.tipo !== "coleccion" && (
          <div className="space-y-2 rounded-2xl border border-white/10 p-3">
            <p className={etiquetaCampo}>Social Download Gate (opcional)</p>
            <p className="text-xs text-(--cc-suave)">
              Sin requisitos, el pack se descarga directamente. Con requisitos, cada cliente envía
              su solicitud y tú la apruebas.
            </p>
            {b.requisitos.map((r, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[1fr_1fr_2fr_auto]">
                <select
                  className={campo}
                  value={r.red}
                  aria-label="Red"
                  onChange={(e) =>
                    cambiar(
                      "requisitos",
                      b.requisitos.map((x, j) =>
                        j === i ? { ...x, red: e.target.value as Red } : x,
                      ),
                    )
                  }
                >
                  {REDES.map((x) => (
                    <option key={x} value={x}>
                      {ETIQUETA_RED[x]}
                    </option>
                  ))}
                </select>
                <select
                  className={campo}
                  value={r.accion}
                  aria-label="Acción"
                  onChange={(e) =>
                    cambiar(
                      "requisitos",
                      b.requisitos.map((x, j) =>
                        j === i ? { ...x, accion: e.target.value as Accion } : x,
                      ),
                    )
                  }
                >
                  {ACCIONES.map((x) => (
                    <option key={x} value={x}>
                      {ETIQUETA_ACCION[x]}
                    </option>
                  ))}
                </select>
                <input
                  className={campo}
                  type="url"
                  placeholder="https://…"
                  value={r.url}
                  required
                  aria-label="Enlace"
                  onChange={(e) =>
                    cambiar(
                      "requisitos",
                      b.requisitos.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)),
                    )
                  }
                />
                <button
                  type="button"
                  className="cc-boton"
                  aria-label="Quitar requisito"
                  onClick={() =>
                    cambiar(
                      "requisitos",
                      b.requisitos.filter((_, j) => j !== i),
                    )
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
            {b.requisitos.length < 8 && (
              <button
                type="button"
                className="cc-boton"
                onClick={() =>
                  cambiar("requisitos", [
                    ...b.requisitos,
                    { red: "instagram", accion: "seguir", url: "" },
                  ])
                }
              >
                <Plus size={14} /> Añadir requisito
              </button>
            )}
          </div>
        )}

        {b.tipo === "coleccion" && (
          <div className="space-y-2 rounded-2xl border border-white/10 p-3">
            <p className={etiquetaCampo}>Productos de la colección</p>
            {hijosPosibles.length === 0 ? (
              <p className="text-xs text-(--cc-suave)">
                Crea primero otros productos para agruparlos aquí.
              </p>
            ) : (
              <ul className="grid gap-1.5 sm:grid-cols-2">
                {hijosPosibles.map((h) => (
                  <li key={h.id}>
                    <label className="flex items-center gap-2 text-xs text-jp-hielo">
                      <input
                        type="checkbox"
                        checked={b.items.includes(h.id)}
                        onChange={(e) =>
                          cambiar(
                            "items",
                            e.target.checked
                              ? [...b.items, h.id]
                              : b.items.filter((x) => x !== h.id),
                          )
                        }
                      />
                      {h.titulo}{" "}
                      <span className="text-(--cc-suave)">({ETIQUETA_TIPO[h.tipo]})</span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {b.tipo === "coleccion" && b.items.length > 1 && (
          <ol className="space-y-1 rounded-2xl border border-white/10 p-3 text-xs">
            <li className={etiquetaCampo}>Orden dentro de la colección</li>
            {b.items.map((id, i) => {
              const nombre = todos.find((x) => x.id === id)?.titulo ?? "Producto";
              const mover = (j: number) => {
                const n = [...b.items];
                [n[i], n[j]] = [n[j]!, n[i]!];
                cambiar("items", n);
              };
              return (
                <li key={id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate">
                    {i + 1}. {nombre}
                  </span>
                  <button
                    type="button"
                    className="cc-boton"
                    disabled={i === 0}
                    aria-label={`Subir ${nombre}`}
                    onClick={() => mover(i - 1)}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="cc-boton"
                    disabled={i === b.items.length - 1}
                    aria-label={`Bajar ${nombre}`}
                    onClick={() => mover(i + 1)}
                  >
                    ↓
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        {error && <Aviso tono="error">{error}</Aviso>}
        {ok && <Aviso tono="ok">{ok}</Aviso>}
        <button type="submit" className="cc-boton cc-primario" disabled={guardando}>
          {guardando ? "Guardando…" : b.id ? "Guardar cambios" : "Crear como borrador"}
        </button>
      </form>

      {producto ? (
        <div className="mt-5 border-t border-white/10 pt-4">
          <h4 className="mb-3 font-display text-sm font-bold uppercase tracking-wide text-jp-hielo">
            Portada, adelanto y archivos
          </h4>
          <Medios p={producto} refrescar={refrescar} />
        </div>
      ) : (
        <p className="mt-4 text-xs text-(--cc-suave)">
          Guarda el producto para poder subir su portada, su adelanto y sus archivos.
        </p>
      )}
    </Panel>
  );
}

// ---------------------------------------------------------------- Pestañas
function Catalogo({
  d,
  refrescar,
  editar,
  soloColecciones,
}: {
  d: Datos;
  refrescar: () => void;
  editar: (id: string) => void;
  soloColecciones?: boolean;
}) {
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState("");
  const [estado, setEstado] = useState("");
  const [acceso, setAcceso] = useState("");
  const { ocupado, ejecutar, aviso } = useAccion(refrescar);
  const base = soloColecciones ? d.productos.filter((p) => p.tipo === "coleccion") : d.productos;
  const lista = base.filter(
    (p) =>
      `${p.titulo} ${p.slug} ${p.descripcion}`.toLowerCase().includes(q.toLowerCase()) &&
      (!tipo || p.tipo === tipo) &&
      (!estado || p.estado === estado) &&
      (!acceso || p.acceso === acceso),
  );
  const ajustar = (
    id: string,
    cambios: { estado?: EstadoProducto; destacado?: boolean; orden?: number },
  ) =>
    void ejecutar(
      () => adminStoreAjustarProducto({ data: { id, ...cambios } }),
      "Cambio guardado.",
    );

  return (
    <Panel
      titulo={soloColecciones ? "Colecciones" : "Catálogo musical"}
      subtitulo={
        soloColecciones
          ? "Agrupa productos y ordénalos desde «Editar»."
          : "Menor número de orden aparece primero."
      }
      accion={
        <button
          type="button"
          className="cc-boton cc-primario"
          onClick={() => editar(soloColecciones ? "coleccion" : "nuevo")}
        >
          <Plus size={14} /> {soloColecciones ? "Nueva colección" : "Nuevo producto"}
        </button>
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        <Buscador valor={q} onCambiar={setQ} texto="Buscar producto" />
        {!soloColecciones && (
          <Selector
            etiqueta="Categoría"
            valor={tipo}
            onCambiar={setTipo}
            opciones={[
              ["", "Todas las categorías"],
              ...TIPOS_PRODUCTO.map((t) => [t, ETIQUETA_TIPO[t]] as const),
            ]}
          />
        )}
        <Selector
          etiqueta="Disponibilidad"
          valor={estado}
          onCambiar={setEstado}
          opciones={[
            ["", "Todos los estados"],
            ["publicado", "Publicado"],
            ["borrador", "Borrador"],
            ["archivado", "Archivado"],
          ]}
        />
        <Selector
          etiqueta="Tipo de acceso"
          valor={acceso}
          onCambiar={setAcceso}
          opciones={[
            ["", "Todo acceso"],
            ["gratuito", "Gratis"],
            ["exclusivo", "Exclusivo"],
          ]}
        />
      </div>
      {aviso}
      {lista.length === 0 ? (
        <Vacio texto={base.length ? "Nada coincide con el filtro." : "Todavía no hay registros."} />
      ) : (
        <ul className="space-y-2">
          {lista.map((p) => (
            <li key={p.id} className="cc-ficha flex flex-wrap items-center gap-3 p-3">
              {p.portada ? (
                <img
                  src={p.portada}
                  alt=""
                  className="h-12 w-12 shrink-0 rounded-lg object-cover"
                />
              ) : (
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-white/5 text-[10px] text-(--cc-suave)">
                  {ETIQUETA_TIPO[p.tipo].slice(0, 4)}
                </span>
              )}
              <span className="min-w-40 flex-1">
                <span className="block truncate text-sm font-semibold text-jp-hielo">
                  {p.titulo}
                </span>
                <span className="block text-[11px] text-(--cc-suave)">
                  {ETIQUETA_TIPO[p.tipo]} ·{" "}
                  {p.tipo === "coleccion"
                    ? `${p.items.length} productos`
                    : `${p.archivos.length} archivos`}{" "}
                  · {p.descargas} descargas
                </span>
              </span>
              <Etiqueta
                texto={ETIQUETA_ACCESO[p.acceso]}
                tono={p.acceso === "gratuito" ? "cian" : "ambar"}
              />
              <Etiqueta texto={p.estado} tono={p.estado === "publicado" ? "verde" : "gris"} />
              <Interruptor
                texto="Publicado"
                activo={p.estado === "publicado"}
                onCambiar={(v) => ajustar(p.id, { estado: v ? "publicado" : "borrador" })}
              />
              <Interruptor
                texto="Destacado"
                activo={p.destacado}
                onCambiar={(v) => ajustar(p.id, { destacado: v })}
              />
              <label className="text-[11px] text-(--cc-suave)">
                Orden{" "}
                <input
                  key={p.orden}
                  type="number"
                  min={-9999}
                  max={9999}
                  defaultValue={p.orden}
                  disabled={ocupado}
                  className="w-20 px-2 py-1"
                  onBlur={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isInteger(n) && n !== p.orden) ajustar(p.id, { orden: n });
                  }}
                />
              </label>
              <span className="flex flex-wrap gap-2">
                <button type="button" className="cc-boton" onClick={() => editar(p.id)}>
                  Editar
                </button>
                <button
                  type="button"
                  className="cc-boton"
                  disabled={ocupado}
                  onClick={() =>
                    void ejecutar(
                      () => adminStoreDuplicarProducto({ data: { id: p.id } }),
                      "Copia creada como borrador (sin archivos ni imágenes).",
                    )
                  }
                >
                  Duplicar
                </button>
                <button
                  type="button"
                  className="cc-boton"
                  disabled={ocupado}
                  onClick={() => ajustar(p.id, { estado: "archivado" })}
                >
                  Archivar
                </button>
                <button
                  type="button"
                  className="cc-boton !text-red-300"
                  disabled={ocupado}
                  onClick={() => {
                    if (
                      window.confirm(
                        `¿Eliminar «${p.titulo}»? Se borran sus archivos, solicitudes e historial de descargas. No se puede deshacer. Si solo quieres ocultarlo, usa «Archivar».`,
                      )
                    )
                      void ejecutar(
                        () => adminStoreEliminarProducto({ data: { id: p.id } }),
                        "Producto eliminado.",
                      );
                  }}
                >
                  Eliminar
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Solicitudes({ d, refrescar }: { d: Datos; refrescar: () => void }) {
  const [filtro, setFiltro] = useState("pendiente");
  const [busca, setBusca] = useState("");
  const [abierta, setAbierta] = useState<string | null>(null);
  const [dias, setDias] = useState("30");
  const [usos, setUsos] = useState("3");
  const [nota, setNota] = useState("");
  const [error, setError] = useState("");
  const [trabajando, setTrabajando] = useState(false);
  const [entregada, setEntregada] = useState<{ codigo: string; wa: string | null } | null>(null);

  const lista = d.solicitudes.filter(
    (s) =>
      (!filtro || s.estado === filtro) &&
      `${s.nombre} ${s.contacto} ${s.producto}`.toLowerCase().includes(busca.toLowerCase()),
  );

  const resolver = async (s: Solicitud, decision: "aprobada" | "rechazada") => {
    setTrabajando(true);
    setError("");
    try {
      const r = await adminStoreResolverSolicitud({
        data: {
          id: s.id,
          decision,
          nota,
          diasVigencia: dias.trim() ? Number(dias) : null,
          maxUsos: usos.trim() ? Number(usos) : null,
        },
      });
      setAbierta(null);
      setNota("");
      if (r.codigo) {
        const texto = `Hola ${r.nombre}, ya aprobamos tu acceso a «${r.producto}». Tu clave es ${r.codigo}. Actívala en ${window.location.origin}/store (Mi biblioteca).`;
        setEntregada({ codigo: r.codigo, wa: enlaceWhatsapp(r.contacto, texto) });
      }
      refrescar();
    } catch (e) {
      setError(mensajeError(e, "No se pudo resolver la solicitud."));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <div className="space-y-3">
      {entregada && (
        <CodigoUnico
          codigo={entregada.codigo}
          onCerrar={() => setEntregada(null)}
          extra={
            entregada.wa ? (
              <a
                className="cc-boton no-underline"
                href={entregada.wa}
                target="_blank"
                rel="noopener noreferrer"
              >
                Enviar por WhatsApp
              </a>
            ) : undefined
          }
        />
      )}
      <Panel
        titulo="Solicitudes"
        subtitulo="Social Gate y accesos exclusivos pendientes de revisión."
      >
        <div className="mb-3 flex flex-wrap gap-2">
          <Buscador valor={busca} onCambiar={setBusca} texto="Buscar solicitud" />
          <Selector
            etiqueta="Estado de la solicitud"
            valor={filtro}
            onCambiar={setFiltro}
            opciones={[
              ["pendiente", `Pendientes (${d.metricas.pendientes})`],
              ["en_revision", "En revisión"],
              ["aprobada", "Aprobadas"],
              ["rechazada", "Rechazadas"],
              ["", "Todas"],
            ]}
          />
        </div>
        {error && <Aviso tono="error">{error}</Aviso>}
        {lista.length === 0 ? (
          <Vacio texto="No hay solicitudes con este filtro." />
        ) : (
          <ul className="space-y-2">
            {lista.map((s) => (
              <li key={s.id} className="cc-ficha space-y-2 p-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-jp-hielo">{s.nombre}</span>
                  <Etiqueta
                    texto={s.tipo === "exclusivo" ? "Exclusivo" : "Social Gate"}
                    tono={s.tipo === "exclusivo" ? "ambar" : "cian"}
                  />
                  <Etiqueta
                    texto={s.estado === "en_revision" ? "en revisión" : s.estado}
                    tono={
                      s.estado === "pendiente" || s.estado === "en_revision"
                        ? "ambar"
                        : s.estado === "aprobada"
                          ? "verde"
                          : "rojo"
                    }
                  />
                  <span className="ml-auto text-[11px] text-(--cc-suave)">
                    {fechaHora(s.creada)}
                  </span>
                </div>
                <p className="text-xs text-(--cc-suave)">
                  {s.producto} · contacto: <span className="text-jp-hielo">{s.contacto}</span>
                </p>
                {s.mensaje && <p className="text-xs text-jp-hielo">«{s.mensaje}»</p>}
                {s.evidencia.length > 0 && (
                  <ul className="text-xs text-(--cc-suave)">
                    {s.evidencia.map((e, i) => (
                      <li key={i}>
                        {ETIQUETA_ACCION[e.accion as Accion] ?? e.accion} en{" "}
                        {ETIQUETA_RED[e.red as Red] ?? e.red}:{" "}
                        <span className="text-jp-hielo">{e.usuario}</span>
                      </li>
                    ))}
                  </ul>
                )}
                {s.estado !== "pendiente" && s.estado !== "en_revision" && s.nota && (
                  <p className="text-[11px] text-(--cc-suave)">Nota: {s.nota}</p>
                )}
                {s.estado === "aprobada" && s.claveUltimos4 && (
                  <p className="text-[11px] text-(--cc-suave)">
                    Clave emitida terminada en {s.claveUltimos4}.
                  </p>
                )}
                {s.estado === "pendiente" && (
                  <button
                    type="button"
                    className="cc-boton"
                    disabled={trabajando}
                    onClick={async () => {
                      setError("");
                      try {
                        await adminStoreEnRevision({ data: { id: s.id } });
                        refrescar();
                      } catch (e) {
                        setError(mensajeError(e, "No se pudo cambiar el estado."));
                      }
                    }}
                  >
                    Poner en revisión
                  </button>
                )}
                {(s.estado === "pendiente" || s.estado === "en_revision") &&
                  (abierta === s.id ? (
                    <div className="space-y-2 rounded-xl border border-white/10 p-3">
                      <div className="grid gap-2 sm:grid-cols-3">
                        <Campo etiqueta="Vigencia (días)">
                          <input
                            className={campo}
                            inputMode="numeric"
                            value={dias}
                            onChange={(e) => setDias(e.target.value.replace(/\D/g, ""))}
                            placeholder="Sin vencimiento"
                          />
                        </Campo>
                        <Campo etiqueta="Máx. descargas">
                          <input
                            className={campo}
                            inputMode="numeric"
                            value={usos}
                            onChange={(e) => setUsos(e.target.value.replace(/\D/g, ""))}
                            placeholder="Sin límite"
                          />
                        </Campo>
                        <Campo etiqueta="Nota interna">
                          <input
                            className={campo}
                            value={nota}
                            maxLength={1000}
                            onChange={(e) => setNota(e.target.value)}
                          />
                        </Campo>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          className="cc-boton cc-primario"
                          disabled={trabajando}
                          onClick={() => void resolver(s, "aprobada")}
                        >
                          Aprobar y generar clave
                        </button>
                        <button
                          type="button"
                          className="cc-boton"
                          disabled={trabajando}
                          onClick={() => void resolver(s, "rechazada")}
                        >
                          Rechazar
                        </button>
                        <button type="button" className="cc-boton" onClick={() => setAbierta(null)}>
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="cc-boton"
                      onClick={() => {
                        setAbierta(s.id);
                        setError("");
                      }}
                    >
                      Revisar
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

function Claves({
  d,
  refrescar,
  activaciones,
}: {
  d: Datos;
  refrescar: () => void;
  activaciones: { id: string; claveId: string; fecha: string }[] | undefined;
}) {
  const [sel, setSel] = useState<string[]>([]);
  const [etiqueta, setEtiqueta] = useState("");
  const [vence, setVence] = useState("");
  const [usos, setUsos] = useState("");
  const [error, setError] = useState("");
  const [trabajando, setTrabajando] = useState(false);
  const [codigo, setCodigo] = useState<string | null>(null);
  const [cantidad, setCantidad] = useState("1");
  const [lote, setLote] = useState<string[]>([]);
  const [busca, setBusca] = useState("");
  const [estado, setEstado] = useState("");
  const accion = useAccion(refrescar);
  const claves = d.claves.filter(
    (k) =>
      (!estado || k.estado === estado) &&
      `${k.ultimos4} ${k.etiqueta} ${k.productos.join(" ")}`
        .toLowerCase()
        .includes(busca.toLowerCase()),
  );

  const crear = async (e: FormEvent) => {
    e.preventDefault();
    setTrabajando(true);
    setError("");
    try {
      const n = Math.min(100, Math.max(1, Number(cantidad) || 1));
      const datos = {
        productIds: sel,
        etiqueta,
        venceEn: vence ? new Date(`${vence}T23:59:59`).toISOString() : null,
        maxUsos: usos.trim() ? Number(usos) : null,
      };
      if (n === 1) setCodigo((await adminStoreCrearClave({ data: datos })).codigo);
      else {
        const r = await adminStoreCrearLote({ data: { ...datos, cantidad: n } });
        setLote(r.codigos);
        if (r.codigos.length < n) setError(`Solo se crearon ${r.codigos.length} de ${n} claves.`);
      }
      setSel([]);
      setEtiqueta("");
      setVence("");
      setUsos("");
      refrescar();
    } catch (err) {
      setError(mensajeError(err, "No se pudo crear la clave."));
    } finally {
      setTrabajando(false);
    }
  };

  return (
    <div className="space-y-3">
      {codigo && <CodigoUnico codigo={codigo} onCerrar={() => setCodigo(null)} />}
      {lote.length > 0 && (
        <Panel
          titulo={`Lote de ${lote.length} claves`}
          subtitulo="Solo se muestran ahora. Cópialas o expórtalas antes de cerrar."
        >
          <textarea
            readOnly
            aria-label="Claves del lote"
            className="h-40 w-full px-3 py-2 font-mono text-xs"
            value={lote.join("\n")}
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <button
              type="button"
              className="cc-boton"
              onClick={() =>
                void accion.ejecutar(
                  () => navigator.clipboard.writeText(lote.join("\n")),
                  "Lote copiado.",
                )
              }
            >
              <Copy size={14} /> Copiar lote
            </button>
            <button
              type="button"
              className="cc-boton"
              onClick={() => csv("claves-lote", [["Clave"], ...lote.map((c) => [c])])}
            >
              Exportar CSV
            </button>
            <button
              type="button"
              className="cc-boton"
              onClick={() => {
                if (window.confirm("¿Ya guardaste el lote? No se puede recuperar.")) setLote([]);
              }}
            >
              Ya las guardé
            </button>
          </div>
        </Panel>
      )}
      <Panel
        titulo="Crear clave manual"
        subtitulo="Para regalar o entregar contenido sin pasar por una solicitud."
      >
        <form onSubmit={crear} className="space-y-3">
          {d.productos.length === 0 ? (
            <Vacio texto="Crea productos primero." />
          ) : (
            <ul className="grid max-h-48 gap-1.5 overflow-y-auto sm:grid-cols-2">
              {d.productos.map((p) => (
                <li key={p.id}>
                  <label className="flex items-center gap-2 text-xs text-jp-hielo">
                    <input
                      type="checkbox"
                      checked={sel.includes(p.id)}
                      onChange={(e) =>
                        setSel(e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id))
                      }
                    />
                    {p.titulo} <span className="text-(--cc-suave)">({p.estado})</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <div className="grid gap-2 sm:grid-cols-4">
            <Campo etiqueta="Cantidad (1 a 100)">
              <input
                className={campo}
                inputMode="numeric"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value.replace(/\D/g, ""))}
              />
            </Campo>
            <Campo etiqueta="Etiqueta interna">
              <input
                className={campo}
                value={etiqueta}
                maxLength={120}
                onChange={(e) => setEtiqueta(e.target.value)}
                placeholder="Ej. DJ invitado"
              />
            </Campo>
            <Campo etiqueta="Vence el (opcional)">
              <input
                type="date"
                className={campo}
                value={vence}
                onChange={(e) => setVence(e.target.value)}
              />
            </Campo>
            <Campo etiqueta="Máx. descargas (opcional)">
              <input
                className={campo}
                inputMode="numeric"
                value={usos}
                onChange={(e) => setUsos(e.target.value.replace(/\D/g, ""))}
              />
            </Campo>
          </div>
          {error && <Aviso tono="error">{error}</Aviso>}
          <button
            type="submit"
            className="cc-boton cc-primario"
            disabled={trabajando || sel.length === 0 || lote.length > 0}
          >
            <KeyRound size={14} />{" "}
            {trabajando ? "Creando…" : Number(cantidad) > 1 ? "Generar lote" : "Generar clave"}
          </button>
        </form>
      </Panel>

      <Panel
        titulo="Claves emitidas"
        subtitulo="Las claves completas nunca se guardan: solo se conservan los últimos 4 caracteres."
      >
        <div className="mb-3 flex flex-wrap gap-2">
          <Buscador
            valor={busca}
            onCambiar={setBusca}
            texto="Buscar por terminación, etiqueta o producto"
          />
          <Selector
            etiqueta="Estado de la clave"
            valor={estado}
            onCambiar={setEstado}
            opciones={[
              ["", "Todas"],
              ["activa", "Activas"],
              ["agotada", "Agotadas"],
              ["vencida", "Vencidas"],
              ["revocada", "Revocadas"],
            ]}
          />
          <button
            type="button"
            className="cc-boton"
            disabled={!claves.length}
            onClick={() =>
              csv("claves", [
                ["Termina en", "Etiqueta", "Estado", "Usos", "Vence", "Productos"],
                ...claves.map((k) => [
                  k.ultimos4,
                  k.etiqueta,
                  k.estado,
                  k.usos,
                  k.vence ?? "",
                  k.productos.join(" | "),
                ]),
              ])
            }
          >
            Exportar CSV
          </button>
        </div>
        {accion.aviso}
        {claves.length === 0 ? (
          <Vacio texto="No hay claves con este filtro." />
        ) : (
          <ul className="space-y-2">
            {claves.map((k) => (
              <li key={k.id} className="cc-ficha flex flex-wrap items-center gap-2 p-3 text-xs">
                <span className="font-mono text-sm text-jp-hielo">JPW-····-····-{k.ultimos4}</span>
                <Etiqueta
                  texto={k.estado}
                  tono={
                    k.estado === "activa" ? "verde" : k.estado === "revocada" ? "rojo" : "ambar"
                  }
                />
                <span className="min-w-0 flex-1 text-(--cc-suave)">
                  {k.etiqueta && <>{k.etiqueta} · </>}
                  {k.productos.join(", ")} · {k.usos}
                  {k.maxUsos ? `/${k.maxUsos}` : ""} descargas
                  {k.vence ? ` · vence ${fechaHora(k.vence)}` : ""}
                </span>
                {!!activaciones?.some((a) => a.claveId === k.id) && (
                  <details className="w-full text-[11px]">
                    <summary>Historial de activaciones</summary>
                    <ul>
                      {activaciones
                        .filter((a) => a.claveId === k.id)
                        .map((a) => (
                          <li key={a.id}>{fechaHora(a.fecha)}</li>
                        ))}
                    </ul>
                  </details>
                )}
                {k.estado === "revocada" && (
                  <button
                    type="button"
                    className="cc-boton"
                    disabled={accion.ocupado}
                    onClick={() => {
                      if (window.confirm("¿Reactivar esta clave?"))
                        void accion.ejecutar(
                          () => adminStoreReactivarClave({ data: { id: k.id } }),
                          "Clave reactivada.",
                        );
                    }}
                  >
                    Reactivar
                  </button>
                )}
                {k.estado === "activa" && (
                  <button
                    type="button"
                    className="cc-boton"
                    onClick={async () => {
                      if (!window.confirm("¿Revocar esta clave? Dejará de funcionar de inmediato."))
                        return;
                      try {
                        await adminStoreRevocarClave({ data: { id: k.id } });
                        refrescar();
                      } catch (e) {
                        setError(mensajeError(e, "No se pudo revocar."));
                      }
                    }}
                  >
                    Revocar
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}

// ---------------------------------------------------------------- Publicar contenido (flujo guiado)
const ESTADOS_ETIQUETA: Record<EstadoProducto, string> = {
  borrador: "Borrador (oculto)",
  publicado: "Publicado (visible en la tienda)",
  archivado: "Archivado",
};

/**
 * Formulario único para subir contenido a la tienda:
 * nombre, tipo de acceso, carátula, descripción, archivo MP3, tipo, estado y orden.
 * Al terminar permite generar la clave que desbloquea la descarga de ESTE producto.
 */
function PublicarProducto({ refrescar, irCatalogo }: { refrescar: () => void; irCatalogo: () => void }) {
  const [titulo, setTitulo] = useState("");
  const [acceso, setAcceso] = useState<AccesoProducto>("exclusivo");
  const [descripcion, setDescripcion] = useState("");
  const [tipo, setTipo] = useState<TipoProducto>("cancion");
  const [estado, setEstado] = useState<EstadoProducto>("publicado");
  const [orden, setOrden] = useState("0");
  const [caratula, setCaratula] = useState<File | null>(null);
  const [mp3, setMp3] = useState<File[]>([]);
  const [urlDescarga, setUrlDescarga] = useState("");
  const [modoUrl, setModoUrl] = useState<"page" | "direct">("direct");
  const enlaceGuardado = useRef(false);
  const [progreso, setProgreso] = useState("");
  const [error, setError] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [listo, setListo] = useState<{ id: string; slug: string; titulo: string } | null>(null);
  // Si algo falla a medias, el siguiente intento continúa con el mismo producto (no lo duplica)
  const creado = useRef<{ id: string; slug: string } | null>(null);

  // Clave de descarga
  const [usos, setUsos] = useState("");
  const [vence, setVence] = useState("");
  const [codigo, setCodigo] = useState("");
  const [generando, setGenerando] = useState(false);
  const [errorClave, setErrorClave] = useState("");

  const [vista, setVista] = useState("");
  useEffect(() => {
    if (!caratula) return setVista("");
    const u = URL.createObjectURL(caratula);
    setVista(u);
    return () => URL.revokeObjectURL(u);
  }, [caratula]);

  const base = (slug: string, id: string | undefined, est: EstadoProducto) => ({
    id,
    slug,
    titulo: titulo.trim(),
    tipo,
    acceso,
    descripcion,
    estado: est,
    destacado: false,
    orden: Number.isFinite(Number(orden)) ? Math.trunc(Number(orden)) : 0,
    requisitos: [],
    items: [],
  });

  const publicar = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (titulo.trim().length < 2) return setError("Escribe el nombre del producto.");
    if (!creado.current && mp3.length === 0 && !urlDescarga.trim() && estado === "publicado")
      return setError("Sube un archivo descargable o agrega una URL externa para poder publicar el producto.");
    if (urlDescarga.trim()) {
      try {
        const u = new URL(urlDescarga.trim());
        if (u.protocol !== "https:" || u.username || u.password)
          return setError("La URL de descarga debe ser HTTPS y no puede contener credenciales.");
      } catch {
        return setError("Introduce una URL de descarga válida (https://...).");
      }
    }
    setOcupado(true);
    try {
      if (!creado.current) {
        setProgreso("Creando el producto…");
        const slug0 = slugDe(titulo) || "producto";
        let r: { id: string } | null = null;
        let slug = slug0;
        try {
          r = await adminStoreGuardarProducto({ data: base(slug, undefined, "borrador") });
        } catch {
          // El enlace ya existía: se reintenta con un sufijo corto
          slug = `${slug0.slice(0, 72)}-${Date.now().toString(36).slice(-4)}`;
          r = await adminStoreGuardarProducto({ data: base(slug, undefined, "borrador") });
        }
        creado.current = { id: r.id, slug };
      }
      const { id, slug } = creado.current;
      if (caratula) {
        setProgreso("Subiendo la carátula…");
        await subir(id, "portada", caratula);
        setCaratula(null);
      }
      for (const [i, f] of mp3.entries()) {
        setProgreso(`Subiendo archivo ${i + 1} de ${mp3.length}: ${f.name}`);
        await subir(id, "archivo", f);
      }
      setMp3([]);
      if (urlDescarga.trim() && !enlaceGuardado.current) {
        setProgreso("Guardando URL de descarga externa…");
        await adminStoreEnlaceGuardar({
          data: {
            productId: id,
            label: `${titulo.trim()} · Descarga externa`.slice(0, 160),
            url: urlDescarga.trim(),
            provider: "otro",
            deliveryMode: modoUrl,
            accessScope: "product",
            active: true,
            sortOrder: 0,
          },
        });
        enlaceGuardado.current = true;
      }
      setProgreso("Guardando…");
      await adminStoreGuardarProducto({ data: base(slug, id, estado) });
      refrescar();
      setListo({ id, slug, titulo: titulo.trim() });
    } catch (err) {
      setError(mensajeError(err, "No se pudo publicar. Revisa los datos y vuelve a intentarlo."));
      refrescar();
    } finally {
      setOcupado(false);
      setProgreso("");
    }
  };

  const generarClave = async () => {
    if (!listo) return;
    setGenerando(true);
    setErrorClave("");
    try {
      const r = await adminStoreCrearClave({
        data: {
          productIds: [listo.id],
          etiqueta: `Clave: ${listo.titulo}`.slice(0, 120),
          venceEn: vence ? new Date(`${vence}T23:59:59`).toISOString() : null,
          maxUsos: usos.trim() ? Number(usos) : null,
        },
      });
      setCodigo(r.codigo);
      refrescar();
    } catch (err) {
      setErrorClave(mensajeError(err, "No se pudo crear la clave."));
    } finally {
      setGenerando(false);
    }
  };

  const reiniciar = () => {
    creado.current = null;
    setListo(null);
    setCodigo("");
    setTitulo("");
    setDescripcion("");
    setOrden("0");
    setCaratula(null);
    setMp3([]);
    setUrlDescarga("");
    setModoUrl("direct");
    enlaceGuardado.current = false;
    setUsos("");
    setVence("");
    setError("");
  };

  if (listo)
    return (
      <Panel
        titulo="Producto publicado"
        subtitulo={`«${listo.titulo}» ya está en la tienda (${estado}).`}
      >
        <div className="space-y-4">
          <Aviso tono="ok">
            El enlace de descarga se habilita solo: el cliente lo ve en <b>Mi biblioteca</b> cuando
            desbloquea el contenido con la clave. Enlace directo del producto:{" "}
            <b>/store#{listo.slug}</b>
          </Aviso>

          {codigo ? (
            <CodigoUnico codigo={codigo} onCerrar={() => setCodigo("")} />
          ) : (
            <div className="space-y-3 rounded-2xl border border-white/10 p-4">
              <p className="text-sm font-semibold text-jp-hielo">
                <KeyRound size={14} className="mr-1 inline" /> Generar clave para descargar este
                producto
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <Campo etiqueta="Usos máximos (vacío = sin límite)">
                  <input
                    className={campo}
                    inputMode="numeric"
                    value={usos}
                    onChange={(e) => setUsos(e.target.value.replace(/\D/g, ""))}
                    placeholder="Ej. 1"
                  />
                </Campo>
                <Campo etiqueta="Vence el (opcional)">
                  <input
                    className={campo}
                    type="date"
                    value={vence}
                    onChange={(e) => setVence(e.target.value)}
                  />
                </Campo>
              </div>
              {errorClave && <Aviso tono="error">{errorClave}</Aviso>}
              <button
                type="button"
                className="cc-boton cc-primario"
                disabled={generando}
                onClick={() => void generarClave()}
              >
                <KeyRound size={14} /> {generando ? "Generando…" : "Generar clave"}
              </button>
              {acceso === "gratuito" && (
                <p className="text-xs text-(--cc-suave)">
                  Este producto es gratuito: se descarga directo sin clave. La clave es opcional.
                </p>
              )}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button type="button" className="cc-boton" onClick={reiniciar}>
              <Plus size={14} /> Publicar otro
            </button>
            <button type="button" className="cc-boton" onClick={irCatalogo}>
              Ir al catálogo
            </button>
          </div>
        </div>
      </Panel>
    );

  return (
    <Panel titulo="Publicar contenido" subtitulo="Sube un producto a la tienda en un solo paso.">
      <form onSubmit={publicar} className="space-y-4">
        {error && <Aviso tono="error">{error}</Aviso>}
        <div className="grid gap-3 sm:grid-cols-2">
          <Campo etiqueta="Nombre del producto">
            <input
              className={campo}
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              maxLength={160}
              required
              disabled={ocupado || !!creado.current}
              placeholder="Ej. Pack Reggaetón Vol. 1"
            />
          </Campo>
          <Campo etiqueta="Tipo de acceso">
            <select
              className={campo}
              value={acceso}
              onChange={(e) => setAcceso(e.target.value as AccesoProducto)}
              disabled={ocupado}
            >
              {ACCESOS.map((a) => (
                <option key={a} value={a}>
                  {ETIQUETA_ACCESO[a]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Tipo">
            <select
              className={campo}
              value={tipo}
              onChange={(e) => setTipo(e.target.value as TipoProducto)}
              disabled={ocupado}
            >
              {TIPOS_PRODUCTO.filter((t) => t !== "coleccion").map((t) => (
                <option key={t} value={t}>
                  {ETIQUETA_TIPO[t]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Estado">
            <select
              className={campo}
              value={estado}
              onChange={(e) => setEstado(e.target.value as EstadoProducto)}
              disabled={ocupado}
            >
              {ESTADOS_PRODUCTO.map((s) => (
                <option key={s} value={s}>
                  {ESTADOS_ETIQUETA[s]}
                </option>
              ))}
            </select>
          </Campo>
          <Campo etiqueta="Orden (menor número = aparece primero)">
            <input
              className={campo}
              inputMode="numeric"
              value={orden}
              onChange={(e) => setOrden(e.target.value.replace(/[^\d-]/g, ""))}
              disabled={ocupado}
            />
          </Campo>
        </div>

        <Campo etiqueta="Descripción">
          <textarea
            className={`${campo} min-h-24`}
            value={descripcion}
            onChange={(e) => setDescripcion(e.target.value)}
            maxLength={4000}
            disabled={ocupado}
            placeholder="Qué incluye, géneros, BPM, créditos…"
          />
        </Campo>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-2 rounded-2xl border border-white/10 p-3">
            <p className={etiquetaCampo}>Carátula (JPG, PNG o WebP · máx. 8 MB)</p>
            {caratula && vista && (
              <img
                src={vista}
                alt="Vista previa de la carátula"
                className="h-28 w-28 rounded-xl object-cover"
              />
            )}
            <label className="cc-boton cursor-pointer">
              <Upload size={14} /> {caratula ? caratula.name : "Elegir carátula"}
              <input
                type="file"
                className="sr-only"
                accept="image/jpeg,image/png,image/webp"
                disabled={ocupado}
                onChange={(e) => {
                  setCaratula(e.target.files?.[0] ?? null);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          <div className="space-y-2 rounded-2xl border border-white/10 p-3">
            <p className={etiquetaCampo}>Archivo MP3 descargable (límite configurable por formato)</p>
            {mp3.length > 0 && (
              <ul className="text-xs text-(--cc-suave)">
                {mp3.map((f) => (
                  <li key={f.name + f.size}>
                    {f.name} · {formatoBytes(f.size)}
                  </li>
                ))}
              </ul>
            )}
            <label className="cc-boton cursor-pointer">
              <Upload size={14} /> {mp3.length ? "Cambiar archivos" : "Elegir MP3"}
              <input
                type="file"
                className="sr-only"
                multiple
                accept="audio/mpeg,audio/mp3,.mp3,audio/mp4,.m4a,audio/wav,.wav,application/zip,.zip"
                disabled={ocupado}
                onChange={(e) => {
                  setMp3([...(e.target.files ?? [])]);
                  e.target.value = "";
                }}
              />
            </label>
            <p className="text-xs text-(--cc-suave)">
              Para un pack puedes elegir varios archivos. Solo se descargan con la clave.
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-2xl border border-white/10 p-3">
          <div>
            <p className={etiquetaCampo}>URL externa de descarga (opcional)</p>
            <p className="mt-1 text-xs text-(--cc-suave)">
              Si el pack o la canción ya está alojado en Drive, Dropbox u otro servidor, pega aquí su enlace HTTPS. Puedes combinarlo con archivos subidos.
            </p>
          </div>
          <Campo etiqueta="Enlace del pack o canción">
            <input
              className={campo}
              type="url"
              inputMode="url"
              autoComplete="url"
              value={urlDescarga}
              onChange={(e) => setUrlDescarga(e.target.value)}
              disabled={ocupado || enlaceGuardado.current}
              placeholder="https://..."
            />
          </Campo>
          <Campo etiqueta="Comportamiento del enlace">
            <select
              className={campo}
              value={modoUrl}
              onChange={(e) => setModoUrl(e.target.value as "page" | "direct")}
              disabled={ocupado || enlaceGuardado.current}
            >
              <option value="direct">Descarga directa</option>
              <option value="page">Abrir página del proveedor</option>
            </select>
          </Campo>
          <p className="text-xs text-(--cc-suave)">
            El enlace se guardará asociado al producto y se entregará respetando sus permisos de acceso. Solo se admiten URLs HTTPS.
          </p>
        </div>

        {progreso && (
          <p role="status" className="text-xs text-cyan-200">
            {progreso}
          </p>
        )}
        <button type="submit" className="cc-boton cc-primario" disabled={ocupado}>
          <Plus size={14} />{" "}
          {ocupado ? "Publicando…" : creado.current ? "Reintentar y terminar" : "Publicar producto"}
        </button>
      </form>
    </Panel>
  );
}

const GRUPOS_SECCIONES = [
  { titulo: "OPERACIÓN", items: [["dashboard", "Dashboard"], ["publicar", "Publicar contenido"]] },
  { titulo: "CATÁLOGO Y CONTENIDO", items: [["catalogo", "Catálogo musical"], ["crear", "Crear producto"], ["colecciones", "Colecciones"], ["contenido", "Contenido de la tienda"]] },
  { titulo: "BIBLIOTECA MULTIMEDIA", items: [["archivos", "Archivos y descargas"], ["portadas", "Portadas e imágenes"], ["reproductor", "Reproductor musical"]] },
  { titulo: "ACCESOS Y COMUNIDAD", items: [["claves", "Claves de activación"], ["solicitudes", "Solicitudes de acceso"], ["requisitos", "Requisitos sociales"], ["usuarios", "Usuarios y accesos"]] },
  { titulo: "CONTROL DEL SISTEMA", items: [["descargas", "Registro de descargas"], ["reportes", "Estadísticas y reportes"], ["notificaciones", "Notificaciones"], ["configuracion", "Configuración"], ["distribucion", "Límites y distribución"]] },
] as const;
type Seccion = (typeof GRUPOS_SECCIONES)[number]["items"][number][0];

export function MusicManager() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin", "store"], queryFn: () => adminStoreListar() });
  const extra = useQuery({
    queryKey: ["admin", "store", "gestion"],
    queryFn: () => adminStoreGestion(),
    enabled: !!q.data?.disponible,
  });
  const ampliacion = useQuery({
    queryKey: ["admin", "store", "extra"],
    queryFn: () => adminStoreExtra(),
    enabled: !!q.data?.disponible,
  });
  const [seccion, setSeccion] = useState<Seccion>("dashboard");
  const [editando, setEditando] = useState<string | null>(null);
  const refrescar = () => void qc.invalidateQueries({ queryKey: ["admin", "store"] });

  if (q.isLoading) return <Cargando />;
  if (!q.data) return <ErrorCaja error={q.error} />;
  const d = q.data;
  const actual = editando ? d.productos.find((p) => p.id === editando) : undefined;
  const editar = (id: string) => setEditando(id);
  const ir = (s: Seccion) => {
    setSeccion(s);
    setEditando(s === "crear" ? "nuevo" : null);
  };

  const contenido = () => {
    if (editando)
      return (
        <>
          <Editor
            key={editando}
            inicial={
              actual
                ? deProducto(actual)
                : {
                    ...nuevoBorrador(),
                    ...(editando === "coleccion" ? { tipo: "coleccion" as const } : {}),
                  }
            }
            producto={actual}
            todos={d.productos}
            alGuardar={(id) => {
              refrescar();
              setEditando(id);
            }}
            alCerrar={() => ir(seccion === "crear" ? "catalogo" : seccion)}
            refrescar={refrescar}
          />
          {actual && ampliacion.data && (
            <FichaProducto
              key={`ficha-${actual.id}`}
              id={actual.id}
              x={ampliacion.data}
              refrescar={refrescar}
            />
          )}
        </>
      );
    if (seccion === "publicar")
      return <PublicarProducto refrescar={refrescar} irCatalogo={() => ir("catalogo")} />;
    if (seccion === "catalogo" || seccion === "crear")
      return <Catalogo d={d} refrescar={refrescar} editar={editar} />;
    if (seccion === "colecciones")
      return <Catalogo key="col" d={d} refrescar={refrescar} editar={editar} soloColecciones />;
    if (seccion === "claves")
      return <Claves d={d} refrescar={refrescar} activaciones={ampliacion.data?.activaciones} />;
    if (seccion === "solicitudes") return <Solicitudes d={d} refrescar={refrescar} />;
    if (seccion === "contenido" || seccion === "configuracion" || seccion === "notificaciones") {
      if (ampliacion.error) return <ErrorCaja error={ampliacion.error} />;
      const x = ampliacion.data;
      if (!x) return <Cargando />;
      if (seccion === "contenido") return <Contenido x={x} refrescar={refrescar} />;
      if (seccion === "configuracion") return <Configuracion x={x} refrescar={refrescar} />;
      return (
        <Actividad
          d={d}
          x={x}
          pendientes={d.metricas.pendientes}
          verSolicitudes={() => ir("solicitudes")}
        />
      );
    }
    if (seccion === "distribucion") return <ConfiguracionDistribucion />;
    if (extra.error) return <ErrorCaja error={extra.error} />;
    if (!extra.data) return <Cargando />;
    const props = { d, g: extra.data, refrescar, editar };
    if (seccion === "archivos") return <Archivos {...props} />;
    if (seccion === "portadas") return <Galeria {...props} modo="portadas" />;
    if (seccion === "reproductor") return <Galeria {...props} modo="reproductor" />;
    if (seccion === "requisitos") return <Requisitos {...props} />;
    if (seccion === "descargas") return <Descargas {...props} />;
    if (seccion === "usuarios") return <Usuarios {...props} />;
    if (seccion === "reportes") return <Reportes {...props} />;
    return <Dashboard {...props} />;
  };

  return (
    <div className="mm-glass space-y-4">
      <Panel
        titulo="JP WISLEYS MUSIC MANAGER"
        subtitulo="Centro de control de la tienda."
        accion={
          <Link to="/store" className="cc-boton no-underline">
            Ver tienda <ArrowUpRight size={14} />
          </Link>
        }
      >
        {!d.disponible ? (
          <Aviso tono="warn">
            La base de datos de la tienda aún no está creada. En Lovable, aplica{" "}
            <b>docs/STORE-SCHEMA-COMPLETO.sql</b> (instrucciones en docs/ACTIVAR-TIENDA.md) y
            recarga esta página.
          </Aviso>
        ) : (
          <>
            {!d.sesionesConfiguradas && (
              <div className="mb-3">
                <Aviso tono="warn">
                  Falta el secreto <b>STORE_SESSION_SECRET</b> (mínimo 32 caracteres) en Lovable.
                  Sin él los clientes no pueden activar claves ni descargar contenido exclusivo.
                </Aviso>
              </div>
            )}
            <nav className="mm-navigation" aria-label="Secciones del Music Manager">
              {GRUPOS_SECCIONES.map((grupo) => (
                <section className="mm-navigation-group" key={grupo.titulo}>
                  <h3>{grupo.titulo}</h3>
                  <div className="mm-navigation-items">
                    {grupo.items.map(([id, texto]) => (
                      <button key={id} type="button" aria-pressed={seccion === id} onClick={() => ir(id)}>
                        {texto}
                        {id === "solicitudes" && d.metricas.pendientes
                          ? ` (${d.metricas.pendientes})`
                          : ""}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </nav>
          </>
        )}
      </Panel>
      {d.disponible && contenido()}
    </div>
  );
}
