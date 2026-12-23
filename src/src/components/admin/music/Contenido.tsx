import { useState } from "react";
import { adminStoreGuardarAjustes, adminStoreGuardarFicha } from "@/lib/store-gestion.functions";
import type { ExtraDatos } from "@/lib/store-gestion.server";
import { esquemaAjustes, type Ajustes, type FichaAmpliada } from "@/lib/store-ajustes";
import { Interruptor } from "../controles";
import { Panel, fechaHora } from "../ui";
import { Tabla, campo, csv, useAccion } from "./comun";
import type { Datos } from "./Secciones";

export const FALTA_SQL = (
  <p role="status" className="cc-panel p-4 text-xs text-amber-100">
    Esta función necesita la ampliación de la base de datos: en Lovable, aplica{" "}
    <b>docs/STORE-SCHEMA-GESTION-PARA-LOVABLE.sql</b> y recarga.
  </p>
);

type CampoTexto =
  | "nombre"
  | "descripcion"
  | "antetitulo"
  | "titulo"
  | "tituloDestacado"
  | "subtitulo"
  | "bienvenida"
  | "logoUrl"
  | "imagenUrl";

function Formulario({
  x,
  refrescar,
  campos,
  interruptores,
  titulo,
  subtitulo,
}: {
  x: ExtraDatos;
  refrescar: () => void;
  campos: [CampoTexto, string, number][];
  interruptores?: boolean;
  titulo: string;
  subtitulo: string;
}) {
  const [v, setV] = useState<Ajustes>(x.borrador);
  const { ocupado, ejecutar, aviso } = useAccion(refrescar);
  const set = <K extends keyof Ajustes>(k: K, val: Ajustes[K]) => setV((a) => ({ ...a, [k]: val }));
  const guardar = (publicar: boolean) => {
    if (publicar && !window.confirm("¿Publicar estos cambios en la tienda?")) return;
    void ejecutar(
      async () => {
        const r = esquemaAjustes.safeParse(v);
        if (!r.success) throw new Error(r.error.issues[0]?.message ?? "Revisa los campos.");
        await adminStoreGuardarAjustes({ data: { valores: r.data, publicar } });
      },
      publicar ? "Publicado en la tienda." : "Borrador guardado. El público aún no lo ve.",
    );
  };
  const pendiente = JSON.stringify(x.borrador) !== JSON.stringify(x.publicado);
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Panel titulo={titulo} subtitulo={subtitulo}>
        <div className="space-y-2">
          {campos.map(([k, etiqueta, max]) => (
            <label key={k} className="block text-xs">
              {etiqueta}
              <input
                className={campo}
                maxLength={max}
                value={v[k]}
                onChange={(e) => set(k, e.target.value)}
              />
            </label>
          ))}
          {interruptores && (
            <div className="flex flex-col items-start gap-2 pt-2">
              <Interruptor
                texto="Mostrar cinta superior"
                activo={v.verCinta}
                onCambiar={(n) => set("verCinta", n)}
              />
              <Interruptor
                texto="Mostrar portada principal"
                activo={v.verHero}
                onCambiar={(n) => set("verHero", n)}
              />
              <Interruptor
                texto="Mostrar destacado"
                activo={v.verDestacado}
                onCambiar={(n) => set("verDestacado", n)}
              />
              <Interruptor
                texto="Destacado debajo del catálogo"
                activo={v.destacadoDespues}
                onCambiar={(n) => set("destacadoDespues", n)}
              />
            </div>
          )}
          <p className="text-[11px] text-(--cc-suave)">
            Un campo vacío conserva el texto original de la tienda.
          </p>
          {pendiente && <p className="text-[11px] text-amber-200">Hay un borrador sin publicar.</p>}
          {aviso}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="cc-boton"
              disabled={ocupado}
              onClick={() => guardar(false)}
            >
              Guardar borrador
            </button>
            <button
              type="button"
              className="cc-boton cc-primario"
              disabled={ocupado}
              onClick={() => guardar(true)}
            >
              Publicar
            </button>
          </div>
        </div>
      </Panel>
      <Panel titulo="Vista previa" subtitulo="Aproximada; todavía no publicada.">
        <div className="mm-previa">
          {v.bienvenida && <p>{v.bienvenida}</p>}
          <p className="flex items-center gap-2">
            {v.logoUrl && <img src={v.logoUrl} alt="" className="h-6 w-6" />}
            <b>{v.nombre || "JPW Store"}</b>
          </p>
          {v.verHero && (
            <>
              <small>{v.antetitulo || "JP Wisleys / Multimedia Store"}</small>
              <h4>
                {v.titulo || "Sonido"} <em>{v.tituloDestacado || "para llevar."}</em>
              </h4>
              <p>{v.subtitulo || "Texto de presentación original."}</p>
              {v.imagenUrl && (
                <img src={v.imagenUrl} alt="Imagen principal" className="max-h-40 rounded-xl" />
              )}
            </>
          )}
          <small>
            {[
              v.verDestacado && !v.destacadoDespues && "Destacado",
              "Catálogo",
              v.verDestacado && v.destacadoDespues && "Destacado",
            ]
              .filter(Boolean)
              .join(" → ")}
          </small>
        </div>
      </Panel>
    </div>
  );
}

export function Contenido({ x, refrescar }: { x: ExtraDatos; refrescar: () => void }) {
  if (!x.disponible) return FALTA_SQL;
  return (
    <Formulario
      x={x}
      refrescar={refrescar}
      interruptores
      titulo="Contenido de la tienda"
      subtitulo="Textos, imagen principal y secciones visibles."
      campos={[
        ["antetitulo", "Antetítulo", 60],
        ["titulo", "Título", 40],
        ["tituloDestacado", "Título resaltado", 40],
        ["subtitulo", "Texto de presentación", 300],
        ["bienvenida", "Mensaje de bienvenida", 200],
        ["imagenUrl", "Imagen principal (https://)", 500],
      ]}
    />
  );
}

export function Configuracion({ x, refrescar }: { x: ExtraDatos; refrescar: () => void }) {
  if (!x.disponible) return FALTA_SQL;
  return (
    <Formulario
      x={x}
      refrescar={refrescar}
      titulo="Configuración"
      subtitulo="Identidad de la tienda. Los productos destacados se marcan en el catálogo."
      campos={[
        ["nombre", "Nombre de la tienda", 40],
        ["logoUrl", "Logo (https://)", 500],
        ["descripcion", "Descripción (pie de página)", 160],
      ]}
    />
  );
}

export function Actividad({
  d,
  x,
  pendientes,
  verSolicitudes,
}: {
  d: Datos;
  x: ExtraDatos;
  pendientes: number;
  verSolicitudes: () => void;
}) {
  const nombre = (id: string) =>
    d.productos.find((p) => p.id === id)?.titulo ??
    d.solicitudes.find((s) => s.id === id)?.nombre ??
    id.slice(0, 8);
  return (
    <div className="space-y-3">
      <Panel
        titulo="Notificaciones"
        subtitulo="Las solicitudes nuevas también llegan al centro de notificaciones del panel."
        accion={
          <button type="button" className="cc-boton" onClick={verSolicitudes}>
            Ver solicitudes
          </button>
        }
      >
        <p className="text-sm">
          {pendientes
            ? `${pendientes} solicitudes esperan respuesta.`
            : "No hay solicitudes pendientes."}
        </p>
      </Panel>
      {!x.disponible ? (
        FALTA_SQL
      ) : (
        <Panel
          titulo="Actividad administrativa"
          subtitulo="Últimas 300 operaciones. No guarda claves ni contraseñas."
          accion={
            <button
              type="button"
              className="cc-boton"
              disabled={!x.registro.length}
              onClick={() =>
                csv("actividad-admin", [
                  ["Fecha", "Acción", "Elemento", "Resultado"],
                  ...x.registro.map((r) => [r.fecha, r.accion, nombre(r.elemento), r.resultado]),
                ])
              }
            >
              Exportar CSV
            </button>
          }
        >
          <Tabla
            cabeceras={["Fecha", "Administrador", "Acción", "Elemento", "Resultado"]}
            vacio="Sin operaciones registradas."
            filas={x.registro.map((r) => ({
              id: r.id,
              celdas: [fechaHora(r.fecha), "Admin", r.accion, nombre(r.elemento), r.resultado],
            }))}
          />
        </Panel>
      )}
    </div>
  );
}

export function FichaProducto({
  id,
  x,
  refrescar,
}: {
  id: string;
  x: ExtraDatos;
  refrescar: () => void;
}) {
  const [f, setF] = useState<FichaAmpliada>(
    x.fichas[id] ?? { artista: "", etiquetas: "", lanzamiento: null, resumen: "", promo: "" },
  );
  const { ocupado, ejecutar, aviso } = useAccion(refrescar);
  if (!x.disponible) return FALTA_SQL;
  return (
    <Panel titulo="Ficha ampliada" subtitulo="Se guarda aparte del formulario principal.">
      <div className="grid gap-2 sm:grid-cols-2">
        {(
          [
            ["artista", "Artista", 120],
            ["etiquetas", "Etiquetas (separadas por coma)", 300],
            ["resumen", "Descripción corta", 220],
            ["promo", "Etiqueta promocional", 40],
          ] as const
        ).map(([k, t, max]) => (
          <label key={k} className="text-xs">
            {t}
            <input
              className={campo}
              maxLength={max}
              value={f[k]}
              onChange={(e) => setF({ ...f, [k]: e.target.value })}
            />
          </label>
        ))}
        <label className="text-xs">
          Fecha de lanzamiento
          <input
            type="date"
            className={campo}
            value={f.lanzamiento ?? ""}
            onChange={(e) => setF({ ...f, lanzamiento: e.target.value || null })}
          />
        </label>
      </div>
      <div className="mt-2 space-y-2">
        {aviso}
        <button
          type="button"
          className="cc-boton cc-primario"
          disabled={ocupado}
          onClick={() =>
            void ejecutar(
              () => adminStoreGuardarFicha({ data: { id, ficha: f } }),
              "Ficha guardada.",
            )
          }
        >
          Guardar ficha
        </button>
      </div>
    </Panel>
  );
}
