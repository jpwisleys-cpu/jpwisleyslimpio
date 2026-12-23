import { useState } from "react";
import { adminStoreQuitarArchivo, adminStoreRevocarClave } from "@/lib/store-admin.functions";
import { adminStoreRevisarAlmacen } from "@/lib/store-gestion.functions";
import type { adminStoreListar } from "@/lib/store-admin.functions";
import type { GestionDatos } from "@/lib/store-gestion.server";
import {
  ETIQUETA_ACCION,
  ETIQUETA_RED,
  ETIQUETA_TIPO,
  formatoBytes,
  type Accion,
  type Red,
} from "@/lib/store-tipos";
import { Panel, Vacio, fechaHora } from "../ui";
import { Buscador, Cifra, Selector, Tabla, csv, useAccion } from "./comun";

export type Datos = Awaited<ReturnType<typeof adminStoreListar>>;
export type Props = {
  d: Datos;
  g: GestionDatos;
  refrescar: () => void;
  editar: (id: string) => void;
};

const dia = (iso: string) =>
  new Date(iso).toLocaleDateString("sv-SE", { timeZone: "America/Bogota" });
const titulos = (d: Datos) => new Map(d.productos.map((p) => [p.id, p.titulo]));

function contar<T>(filas: T[], clave: (f: T) => string): [string, number][] {
  const m = new Map<string, number>();
  for (const f of filas) m.set(clave(f), (m.get(clave(f)) ?? 0) + 1);
  return [...m].sort((a, b) => b[1] - a[1]);
}

export function Dashboard({ d, g, editar }: Props) {
  const nombres = titulos(d);
  const n = (f: (p: Datos["productos"][number]) => boolean) => d.productos.filter(f).length;
  const sol = (e: string) => d.solicitudes.filter((s) => s.estado === e).length;
  const dias = Array.from({ length: 30 }, (_, i) =>
    dia(new Date(Date.now() - (29 - i) * 86_400_000).toISOString()),
  );
  const porDia = new Map(contar(g.descargas, (x) => dia(x.fecha)));
  const max = Math.max(1, ...dias.map((x) => porDia.get(x) ?? 0));
  const ranking = contar(g.descargas, (x) => x.productoId).slice(0, 8);
  const lanzamientos = d.productos.filter((p) => p.tipo === "lanzamiento");
  const recientes = [...d.productos].filter((p) => p.estado === "publicado").slice(0, 5);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <Cifra titulo="Productos" valor={d.productos.length} />
        <Cifra titulo="Publicados" valor={n((p) => p.estado === "publicado")} />
        <Cifra titulo="Borradores" valor={n((p) => p.estado === "borrador")} />
        <Cifra titulo="Gratuitos" valor={n((p) => p.acceso === "gratuito")} />
        <Cifra titulo="Exclusivos" valor={n((p) => p.acceso === "exclusivo")} />
        <Cifra titulo="Descargas" valor={d.metricas.descargas} />
        <Cifra titulo="Aperturas externas" valor={g.descargasExternas.length} nota="registros recientes (máx. 2000)" />
        <Cifra titulo="Últimos 30 días" valor={d.metricas.descargas30} />
        <Cifra titulo="Claves generadas" valor={d.claves.length} nota="últimas 300" />
        <Cifra
          titulo="Claves usadas"
          valor={d.claves.filter((k) => k.usos > 0).length}
          nota="con descargas"
        />
        <Cifra
          titulo="Claves sin usar"
          valor={d.claves.filter((k) => k.estado === "activa" && k.usos === 0).length}
          nota="activas"
        />
        <Cifra titulo="Pendientes" valor={sol("pendiente")} />
        <Cifra titulo="Aprobadas" valor={sol("aprobada")} />
        <Cifra titulo="Rechazadas" valor={sol("rechazada")} />
      </div>
      <Panel titulo="Descargas por día" subtitulo="Últimos 30 días">
        <div
          className="flex h-32 items-end gap-[3px]"
          role="img"
          aria-label={`${d.metricas.descargas30} descargas en 30 días; máximo diario ${max}`}
        >
          {dias.map((x) => (
            <span
              key={x}
              title={`${x}: ${porDia.get(x) ?? 0}`}
              className="min-h-px flex-1 rounded-t bg-(--cc-acento)"
              style={{ height: `${((porDia.get(x) ?? 0) / max) * 100}%` }}
            />
          ))}
        </div>
      </Panel>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel titulo="Más descargados">
          <Tabla
            cabeceras={["Producto", "Descargas"]}
            vacio="Todavía no hay descargas."
            filas={ranking.map(([id, c]) => ({ id, celdas: [nombres.get(id) ?? "Eliminado", c] }))}
          />
        </Panel>
        <Panel titulo="Rendimiento de lanzamientos">
          <Tabla
            cabeceras={["Lanzamiento", "Estado", "Descargas"]}
            vacio="No hay lanzamientos."
            filas={lanzamientos.map((p) => ({
              id: p.id,
              celdas: [p.titulo, p.estado, p.descargas],
            }))}
          />
        </Panel>
        <Panel titulo="Últimos publicados">
          <Tabla
            cabeceras={["Producto", "Tipo", ""]}
            vacio="Nada publicado aún."
            filas={recientes.map((p) => ({
              id: p.id,
              celdas: [
                p.titulo,
                ETIQUETA_TIPO[p.tipo],
                <button key="e" type="button" className="underline" onClick={() => editar(p.id)}>
                  Editar
                </button>,
              ],
            }))}
          />
        </Panel>
        <Panel titulo="Actividad reciente" subtitulo="Solicitudes y descargas">
          <Tabla
            cabeceras={["Fecha", "Actividad"]}
            vacio="Sin actividad todavía."
            filas={[
              ...d.solicitudes.map((s) => ({
                id: s.id,
                fecha: s.creada,
                texto: `Solicitud de ${s.nombre} · ${s.producto} (${s.estado})`,
              })),
              ...g.descargas.slice(0, 20).map((x) => ({
                id: x.id,
                fecha: x.fecha,
                texto: `Descarga · ${nombres.get(x.productoId) ?? "Eliminado"}`,
              })),
            ]
              .sort((a, b) => b.fecha.localeCompare(a.fecha))
              .slice(0, 8)
              .map((a) => ({ id: a.id, celdas: [fechaHora(a.fecha), a.texto] }))}
          />
        </Panel>
      </div>
    </div>
  );
}

export function Archivos({ d, g, refrescar, editar }: Props) {
  const nombres = titulos(d);
  const [q, setQ] = useState("");
  const [faltan, setFaltan] = useState<string[] | null>(null);
  const [revisados, setRevisados] = useState(0);
  const { ocupado, ejecutar, aviso } = useAccion(refrescar);
  const lista = g.archivos.filter((a) =>
    `${a.nombre} ${nombres.get(a.productoId)}`.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <Panel
      titulo="Archivos multimedia"
      subtitulo={`${g.archivos.length} archivos privados · ${formatoBytes(g.archivos.reduce((s, a) => s + (a.bytes ?? 0), 0))}. Para subir o reemplazar, abre el producto.`}
      accion={
        <button
          type="button"
          className="cc-boton"
          disabled={ocupado}
          onClick={() =>
            void ejecutar(async () => {
              const r = await adminStoreRevisarAlmacen();
              setFaltan(r.faltantes);
              setRevisados(r.revisados);
            })
          }
        >
          Detectar faltantes
        </button>
      }
    >
      <div className="mb-3 space-y-2">
        <div className="flex">
          <Buscador valor={q} onCambiar={setQ} texto="Buscar archivo o producto" />
        </div>
        {aviso}
        {faltan && (
          <p role="status" className="text-xs">
            {faltan.length
              ? `Faltan ${faltan.length} de ${revisados} archivos en el almacén.`
              : `Los ${revisados} archivos revisados están en el almacén.`}
          </p>
        )}
      </div>
      <Tabla
        cabeceras={["Archivo", "Producto", "Formato", "Tamaño", "Subido", "Acciones"]}
        vacio="No hay archivos."
        filas={lista.map((a) => ({
          id: a.id,
          celdas: [
            <span key="n" className="break-all">
              {a.nombre}
              {faltan?.includes(a.id) && <b className="ml-2 text-red-300">Falta</b>}
            </span>,
            <button
              key="p"
              type="button"
              className="text-left underline"
              onClick={() => editar(a.productoId)}
            >
              {nombres.get(a.productoId) ?? "—"}
            </button>,
            a.formato?.toUpperCase() ?? "—",
            formatoBytes(a.bytes),
            fechaHora(a.subido),
            <button
              key="x"
              type="button"
              className="text-red-300"
              disabled={ocupado}
              onClick={() => {
                if (
                  window.confirm(`¿Eliminar «${a.nombre}»? Los clientes ya no podrán descargarlo.`)
                )
                  void ejecutar(
                    () => adminStoreQuitarArchivo({ data: { archivoId: a.id } }),
                    "Archivo eliminado.",
                  );
              }}
            >
              Eliminar
            </button>,
          ],
        }))}
      />
    </Panel>
  );
}

/** Portadas y adelantos: lo que ve y escucha el público. */
export function Galeria({ d, editar, modo }: Props & { modo: "portadas" | "reproductor" }) {
  const [movil, setMovil] = useState(false);
  const esPortadas = modo === "portadas";
  return (
    <Panel
      titulo={esPortadas ? "Portadas e imágenes" : "Reproductor musical"}
      subtitulo={
        esPortadas
          ? "Vista previa de cada producto. El orden se cambia en el catálogo."
          : "El reproductor solo usa el adelanto público, nunca el archivo original."
      }
      accion={
        esPortadas ? (
          <button
            type="button"
            className="cc-boton"
            aria-pressed={movil}
            onClick={() => setMovil(!movil)}
          >
            Vista {movil ? "móvil" : "escritorio"}
          </button>
        ) : undefined
      }
    >
      {!d.productos.length ? (
        <Vacio texto="Crea productos primero." />
      ) : (
        <ul
          className={`grid gap-3 ${movil && esPortadas ? "mx-auto max-w-[360px] grid-cols-1" : "sm:grid-cols-2 xl:grid-cols-4"}`}
        >
          {d.productos.map((p) => (
            <li key={p.id} className="cc-ficha space-y-2 p-3 text-xs">
              {esPortadas &&
                (p.portada ? (
                  <img
                    src={p.portada}
                    alt={`Portada de ${p.titulo}`}
                    loading="lazy"
                    className="aspect-square w-full rounded-xl object-cover"
                  />
                ) : (
                  <div className="grid aspect-square place-items-center rounded-xl bg-black/30 text-(--cc-suave)">
                    Sin portada
                  </div>
                ))}
              <p className="truncate font-semibold">{p.titulo}</p>
              <p className="text-(--cc-suave)">
                {ETIQUETA_TIPO[p.tipo]} · {p.estado}
                {p.destacado ? " · destacado" : ""}
              </p>
              {!esPortadas &&
                (p.preview ? (
                  <audio controls preload="none" src={p.preview} className="w-full" />
                ) : (
                  <p className="text-amber-200">Sin adelanto</p>
                ))}
              <button type="button" className="cc-boton w-full" onClick={() => editar(p.id)}>
                {esPortadas ? "Cambiar imagen" : "Cambiar adelanto"}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function Requisitos({ d, editar }: Props) {
  const elegibles = d.productos.filter((p) => p.acceso === "gratuito" && p.tipo !== "coleccion");
  return (
    <Panel
      titulo="Requisitos sociales"
      subtitulo="La verificación es manual: se revisa cada solicitud antes de aprobarla."
    >
      <Tabla
        cabeceras={["Producto", "Requisitos en orden", ""]}
        vacio="No hay productos gratuitos."
        filas={elegibles.map((p) => ({
          id: p.id,
          celdas: [
            p.titulo,
            p.requisitos.length ? (
              <ol key="r">
                {p.requisitos.map((r) => (
                  <li key={r.id}>
                    {ETIQUETA_ACCION[r.accion as Accion]} en {ETIQUETA_RED[r.red as Red]} ·{" "}
                    <a className="underline" href={r.url} target="_blank" rel="noopener noreferrer">
                      enlace
                    </a>
                  </li>
                ))}
              </ol>
            ) : (
              "Descarga directa"
            ),
            <button key="e" type="button" className="underline" onClick={() => editar(p.id)}>
              Configurar
            </button>,
          ],
        }))}
      />
    </Panel>
  );
}

export function Descargas({ d, g }: Props) {
  const nombres = titulos(d);
  const archivos = new Map(g.archivos.map((a) => [a.id, a.nombre]));
  const [producto, setProducto] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");
  const lista = g.descargas.filter(
    (x) =>
      (!producto || x.productoId === producto) &&
      (!desde || dia(x.fecha) >= desde) &&
      (!hasta || dia(x.fecha) <= hasta),
  );
  const fila = (x: GestionDatos["descargas"][number]) => [
    fechaHora(x.fecha),
    nombres.get(x.productoId) ?? "Eliminado",
    (x.archivoId && archivos.get(x.archivoId)) || "Archivo eliminado",
    x.claveId ? "Con clave" : "Directa",
  ];
  return (
    <div className="space-y-3">
    <Panel
      titulo="Descargas de archivos"
      subtitulo={`${lista.length} registros (máximo 2000, los más recientes). Se registra cada archivo entregado, sin IP.`}
      accion={
        <button
          type="button"
          className="cc-boton"
          disabled={!lista.length}
          onClick={() =>
            csv("descargas", [["Fecha", "Producto", "Archivo", "Método"], ...lista.map(fila)])
          }
        >
          Exportar CSV
        </button>
      }
    >
      <div className="mb-3 flex flex-wrap gap-2">
        <Selector
          etiqueta="Producto"
          valor={producto}
          onCambiar={setProducto}
          opciones={[
            ["", "Todos los productos"],
            ...d.productos.map((p) => [p.id, p.titulo] as const),
          ]}
        />
        <label className="text-xs">
          Desde{" "}
          <input
            type="date"
            className="px-2 py-1"
            value={desde}
            onChange={(e) => setDesde(e.target.value)}
          />
        </label>
        <label className="text-xs">
          Hasta{" "}
          <input
            type="date"
            className="px-2 py-1"
            value={hasta}
            onChange={(e) => setHasta(e.target.value)}
          />
        </label>
      </div>
      <Tabla
        cabeceras={["Fecha", "Producto", "Archivo", "Método"]}
        vacio="No hay descargas con este filtro."
        filas={lista.map((x) => ({ id: x.id, celdas: fila(x) }))}
      />
    </Panel>
    <Panel titulo="Aperturas de enlaces externos" subtitulo={`${g.descargasExternas.length} registros recientes. Se registra la apertura del recurso externo, sin almacenar direcciones IP.`}>
      <Tabla cabeceras={["Fecha", "Producto", "ID del enlace"]} vacio="Todavía no hay aperturas de enlaces externos." filas={g.descargasExternas.map(x=>({id:x.id,celdas:[fechaHora(x.fecha),nombres.get(x.productoId)??"Eliminado",x.enlaceId.slice(0,8)]}))}/>
    </Panel>
    </div>
  );
}

/** La tienda no tiene cuentas: las personas se identifican por el contacto que dejaron al solicitar. */
export function Usuarios({ d, g, refrescar }: Props) {
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState("");
  const { ocupado, ejecutar, aviso } = useAccion(refrescar);
  const claveDe = new Map(g.clavesSolicitud.map((c) => [c.solicitudId, c.claveId]));
  const personas = new Map<string, Datos["solicitudes"]>();
  for (const s of d.solicitudes) {
    const k = s.contacto.trim().toLowerCase();
    personas.set(k, [...(personas.get(k) ?? []), s]);
  }
  const lista = [...personas].filter(([k, s]) =>
    `${k} ${s[0]!.nombre}`.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <Panel
      titulo="Usuarios y accesos"
      subtitulo="Agrupados por contacto a partir de las últimas 300 solicitudes. No son cuentas de usuario."
    >
      <div className="mb-3 flex">
        <Buscador valor={q} onCambiar={setQ} texto="Buscar nombre o contacto" />
      </div>
      {aviso}
      {!lista.length && <Vacio texto="No hay personas registradas." />}
      <ul className="space-y-2">
        {lista.map(([k, solicitudes]) => (
          <li key={k} className="cc-ficha p-3 text-xs">
            <button
              type="button"
              className="flex w-full flex-wrap justify-between gap-2 text-left"
              aria-expanded={abierto === k}
              onClick={() => setAbierto(abierto === k ? "" : k)}
            >
              <b>{solicitudes[0]!.nombre}</b>
              <span className="text-(--cc-suave)">
                {solicitudes[0]!.contacto} · {solicitudes.length} solicitudes
              </span>
            </button>
            {abierto === k && (
              <ul className="mt-2 space-y-2">
                {solicitudes.map((s) => {
                  const id = claveDe.get(s.id);
                  const clave = d.claves.find((c) => c.id === id);
                  const usos = g.descargas.filter((x) => id && x.claveId === id).length;
                  return (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-center gap-2 border-t border-white/10 pt-2"
                    >
                      <span className="min-w-0 flex-1">
                        {fechaHora(s.creada)} · {s.producto} · {s.estado}
                        {clave
                          ? ` · clave …${clave.ultimos4} (${clave.estado}) · ${usos} descargas`
                          : ""}
                      </span>
                      {clave?.estado === "activa" && (
                        <button
                          type="button"
                          className="cc-boton"
                          disabled={ocupado}
                          onClick={() => {
                            if (
                              window.confirm("¿Revocar este acceso? La clave dejará de funcionar.")
                            )
                              void ejecutar(
                                () => adminStoreRevocarClave({ data: { id: clave.id } }),
                                "Acceso revocado.",
                              );
                          }}
                        >
                          Revocar acceso
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

export function Reportes({ d, g }: Props) {
  const nombres = titulos(d);
  const informes: [string, string, () => (string | number)[][]][] = [
    [
      "Productos",
      "productos",
      () => [
        ["Título", "Tipo", "Acceso", "Estado", "Destacado", "Archivos", "Descargas"],
        ...d.productos.map((p) => [
          p.titulo,
          ETIQUETA_TIPO[p.tipo],
          p.acceso,
          p.estado,
          p.destacado ? "sí" : "no",
          p.archivos.length,
          p.descargas,
        ]),
      ],
    ],
    [
      "Descargas",
      "descargas",
      () => [
        ["Fecha", "Producto", "Método"],
        ...g.descargas.map((x) => [
          x.fecha,
          nombres.get(x.productoId) ?? "Eliminado",
          x.claveId ? "clave" : "directa",
        ]),
      ],
    ],
    [
      "Solicitudes",
      "solicitudes",
      () => [
        ["Fecha", "Nombre", "Contacto", "Producto", "Estado"],
        ...d.solicitudes.map((s) => [s.creada, s.nombre, s.contacto, s.producto, s.estado]),
      ],
    ],
    [
      "Claves",
      "claves",
      () => [
        ["Creada", "Termina en", "Etiqueta", "Estado", "Usos", "Productos"],
        ...d.claves.map((k) => [
          k.creada,
          k.ultimos4,
          k.etiqueta,
          k.estado,
          k.usos,
          k.productos.join(" | "),
        ]),
      ],
    ],
    [
      "Actividad",
      "actividad",
      () => [
        ["Fecha", "Actividad"],
        ...[
          ...d.solicitudes.map((s) => [s.creada, `Solicitud ${s.estado}: ${s.producto}`]),
          ...g.descargas.map((x) => [
            x.fecha,
            `Descarga: ${nombres.get(x.productoId) ?? "Eliminado"}`,
          ]),
        ].sort((a, b) => b[0]!.localeCompare(a[0]!)),
      ],
    ],
    [
      "Colecciones",
      "colecciones",
      () => [
        ["Colección", "Estado", "Productos", "Descargas de su contenido"],
        ...d.productos
          .filter((p) => p.tipo === "coleccion")
          .map((c) => [
            c.titulo,
            c.estado,
            c.items.length,
            d.productos.filter((p) => c.items.includes(p.id)).reduce((s, p) => s + p.descargas, 0),
          ]),
      ],
    ],
  ];
  return (
    <Panel
      titulo="Estadísticas y reportes"
      subtitulo="Archivos CSV con los datos cargados de la tienda."
    >
      <div className="flex flex-wrap gap-2">
        {informes.map(([nombre, archivo, filas]) => (
          <button
            key={archivo}
            type="button"
            className="cc-boton"
            onClick={() => csv(`tienda-${archivo}`, filas())}
          >
            {nombre} · CSV
          </button>
        ))}
      </div>
    </Panel>
  );
}
