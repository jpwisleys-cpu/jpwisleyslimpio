import { useState } from "react";
import { colorFuente } from "@/lib/fuentes";
import { BarrasH, BarrasV, Dona, Tendencia } from "./graficos";
import { Palanca } from "./controles";
import { useAnalitica } from "./datos";
import { Cargando, ErrorCaja, Kpi, Panel, Vacio } from "./ui";

type VistaAudiencia = "resumen" | "adquisicion" | "comportamiento" | "contenido";
const VISTAS: { id: VistaAudiencia; nombre: string }[] = [
  { id: "resumen", nombre: "Resumen" },
  { id: "adquisicion", nombre: "Adquisición" },
  { id: "comportamiento", nombre: "Comportamiento" },
  { id: "contenido", nombre: "Contenido" },
];

/** Centro unificado de audiencia: adquisición, comportamiento y consumo de contenido. */
export function Audiencia({ dias }: { dias: number }) {
  const [vista, setVista] = useState<VistaAudiencia>("resumen");
  const { data: a, error, isLoading } = useAnalitica(dias);
  if (isLoading) return <Cargando />;
  if (error || !a) return <ErrorCaja error={error} />;

  return (
    <div className="space-y-5">
      <Palanca
        etiqueta="Secciones de audiencia"
        opciones={VISTAS.map((v) => [v.id, v.nombre] as const)}
        valor={vista}
        onCambiar={setVista}
      />

      {vista === "resumen" && <ResumenAudiencia a={a} />}
      {vista === "adquisicion" && <Adquisicion a={a} />}
      {vista === "comportamiento" && <Comportamiento a={a} />}
      {vista === "contenido" && <Contenido a={a} />}

      <p className="px-1 text-[11px] leading-relaxed text-(--cc-suave)">
        Privacidad y precisión: visitantes únicos son navegadores identificados de forma seudónima,
        no personas verificadas. La ubicación es aproximada y depende de los datos disponibles.
        Bloqueadores, consentimiento y restricciones del navegador pueden reducir los eventos
        registrados.
      </p>
    </div>
  );
}

type Datos = NonNullable<ReturnType<typeof useAnalitica>["data"]>;

function ResumenAudiencia({ a }: { a: Datos }) {
  const k = a.kpis;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Kpi
          titulo="Visitantes únicos"
          valor={k.visitantes}
          previo={k.visitantesPrevio}
          nota="Navegadores identificados"
        />
        <Kpi titulo="Páginas vistas" valor={k.visitas} previo={k.visitasPrevio} />
        <Kpi titulo="Sesiones" valor={k.sesiones} nota="Sesiones registradas" />
        <Kpi
          titulo="Posibles clientes"
          valor={k.leads}
          nota={`${k.propuestas} propuestas · ${k.mensajes} mensajes`}
        />
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Panel
          titulo="Actividad de la audiencia"
          subtitulo="Visitas, visitantes únicos y contactos por día"
        >
          <Tendencia serie={a.serie} />
        </Panel>
        <Panel titulo="Embudo de interés" subtitulo="De la visita a una acción comercial">
          <BarrasH datos={a.embudo} color="#a78bfa" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="cc-ficha rounded-xl p-3">
              <p className="text-[10px] uppercase tracking-wider text-(--cc-suave)">
                Conversión a contacto
              </p>
              <p className="mt-1 text-xl font-semibold text-jp-hielo">{k.conversion}%</p>
            </div>
            <div className="cc-ficha rounded-xl p-3">
              <p className="text-[10px] uppercase tracking-wider text-(--cc-suave)">
                Clics de interés
              </p>
              <p className="mt-1 text-xl font-semibold text-jp-hielo">
                {k.clicsAccion.toLocaleString("es-CO")}
              </p>
            </div>
          </div>
        </Panel>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel titulo="Canales principales" subtitulo="Redes y fuentes que generan visitas">
          <Dona
            datos={a.fuentes
              .filter((f) => f.visitas > 0)
              .map((f) => ({ nombre: f.nombre, valor: f.visitas, color: colorFuente(f.clave) }))}
          />
        </Panel>
        <Panel
          titulo="Acciones de mayor interés"
          subtitulo="Interacciones que acercan a una contratación"
        >
          <BarrasH datos={a.clics.slice(0, 8)} color="#22d3ee" />
        </Panel>
      </div>
    </div>
  );
}

function Adquisicion({ a }: { a: Datos }) {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel
        titulo="Redes y canales de procedencia"
        subtitulo="Visitas, visitantes y contactos por fuente"
        className="lg:col-span-2"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="text-[10px] uppercase tracking-[0.14em] text-(--cc-suave)">
              <tr>
                <th className="py-2 pr-3">Fuente</th>
                <th className="px-3 text-right">Visitas</th>
                <th className="px-3 text-right">Visitantes</th>
                <th className="px-3 text-right">Contactos</th>
                <th className="pl-3 text-right">Conversión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-jp-plata">
              {a.fuentes.map((f) => (
                <tr key={f.clave}>
                  <td className="py-3 pr-3">
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: colorFuente(f.clave) }}
                    />
                    {f.nombre}
                  </td>
                  <td className="px-3 text-right tabular-nums">{f.visitas}</td>
                  <td className="px-3 text-right tabular-nums">{f.visitantes}</td>
                  <td className="px-3 text-right tabular-nums text-jp-hielo">{f.leads}</td>
                  <td className="pl-3 text-right tabular-nums">{f.conversion}%</td>
                </tr>
              ))}
              {!a.fuentes.length && (
                <tr>
                  <td colSpan={5} className="py-7 text-center text-(--cc-suave)">
                    Aún no hay visitas registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel titulo="Sitios que redirigen visitas" subtitulo="Dominios de referencia">
        <BarrasH datos={a.referidores} />
      </Panel>
      <Panel titulo="Campañas de marketing" subtitulo="Parámetros UTM de tus enlaces">
        <BarrasH datos={a.campanas} />
      </Panel>
      <Panel titulo="Países" subtitulo="Ubicación aproximada de las visitas">
        <BarrasH datos={a.paises} color="#60a5fa" />
      </Panel>
      <Panel titulo="Ciudades" subtitulo="Ubicación aproximada, no GPS preciso">
        <BarrasH datos={a.ciudades} color="#60a5fa" />
      </Panel>
    </div>
  );
}

function Comportamiento({ a }: { a: Datos }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi
          titulo="Secciones vistas"
          valor={a.kpis.seccionesVistas}
          nota="Impresiones de secciones"
        />
        <Kpi titulo="Clics registrados" valor={a.kpis.clicsAccion} />
        <Kpi titulo="Clics WhatsApp" valor={a.kpis.clicsWhatsapp} />
        <Kpi titulo="Clics Contratar" valor={a.kpis.clicsContratar} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel titulo="Secciones más vistas" subtitulo="Secciones que entraron en pantalla">
          <BarrasH datos={a.seccionesVistas} />
        </Panel>
        <Panel
          titulo="Botones y enlaces más utilizados"
          subtitulo="WhatsApp, contratación, correo, redes y enlaces externos"
        >
          <BarrasH datos={a.clics} color="#22d3ee" />
        </Panel>
        <Panel
          titulo="Profundidad de navegación"
          subtitulo="Porcentaje máximo de desplazamiento alcanzado"
        >
          <BarrasV datos={a.profundidad} color="#60a5fa" />
        </Panel>
        <Panel titulo="Dispositivos" subtitulo="Clasificación aproximada del navegador">
          <Dona datos={a.dispositivos} />
        </Panel>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel titulo="Navegadores">
          <BarrasH datos={a.navegadores} />
        </Panel>
        <Panel titulo="Sistemas operativos">
          <BarrasH datos={a.sistemas} color="#60a5fa" />
        </Panel>
      </div>
    </div>
  );
}

function Contenido({ a }: { a: Datos }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi
          titulo="Reproducciones iniciadas"
          valor={a.kpis.reproducciones}
          nota="Eventos PLAY detectados"
        />
        <Kpi titulo="Páginas consultadas" valor={a.paginas.length} nota="Rutas con visitas" />
        <Kpi
          titulo="Secciones medidas"
          valor={a.seccionesVistas.length}
          nota="Secciones con impresiones"
        />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          titulo="Sets más reproducidos"
          subtitulo="Inicios de reproducción detectados en SoundCloud"
        >
          <BarrasH datos={a.reproducciones} color="#ff8a34" />
        </Panel>
        <Panel titulo="Páginas más vistas" subtitulo="Vistas registradas por ruta">
          <BarrasH datos={a.paginas} />
        </Panel>
        <Panel titulo="Horas de mayor actividad" subtitulo="Hora local de Bogotá">
          <BarrasV datos={a.horas} />
        </Panel>
        <Panel titulo="Días de mayor actividad">
          <BarrasV datos={a.semana} color="#60a5fa" />
        </Panel>
      </div>
      <div className="cc-ficha rounded-2xl p-4 text-xs leading-relaxed text-jp-plata">
        Las reproducciones reflejan eventos de inicio detectados por el reproductor integrado; no
        equivalen necesariamente a las métricas oficiales de SoundCloud ni a escuchas completas.
      </div>
      {!a.paginas.length && (
        <Vacio texto="Las páginas y reproducciones aparecerán cuando se registren nuevas visitas e interacciones." />
      )}
    </div>
  );
}
