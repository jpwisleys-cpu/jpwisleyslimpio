import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, MessagesSquare, Send, type LucideIcon } from "lucide-react";
import { adminControlListar } from "@/lib/admin.functions";
import { colorFuente } from "@/lib/fuentes";
import { Interruptor } from "./controles";
import type { Tab } from "./modulos";
import { BarrasH, Dona, Tendencia } from "./graficos";
import { useAnalitica, useLista } from "./datos";
import { Cargando, ErrorCaja, Kpi, Panel, fechaHora } from "./ui";

const LINEAS = [
  ["visitas", "Páginas vistas", "#22d3ee"],
  ["visitantes", "Visitantes", "#e879f9"],
  ["leads", "Posibles clientes", "#22c55e"],
] as const;

function Pendiente({
  titulo,
  valor,
  nota,
  color,
  icono: Icono,
  onClick,
}: {
  titulo: string;
  valor: string;
  nota: string;
  color: string;
  icono: LucideIcon;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="cc-panel flex min-w-0 items-center gap-4 p-4 text-left"
    >
      <span className="cc-icono !h-11 !w-11" style={{ "--tono": color } as React.CSSProperties}>
        <Icono size={19} aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] uppercase tracking-[0.2em] text-(--cc-suave)">
          {titulo}
        </span>
        <span className="font-display line-clamp-2 text-lg font-bold leading-snug text-jp-hielo">
          {valor}
        </span>
        <span className="block truncate text-xs text-jp-plata">{nota}</span>
      </span>
    </button>
  );
}

/** Lo que falta por atender. Si un dato no carga se muestra «—», sin bloquear el resto. */
function Pendientes({ irA }: { irA: (t: Tab) => void }) {
  const propuestas = useLista("propuestas");
  const mensajes = useLista("mensajes");
  const eventos = useQuery({
    queryKey: ["admin", "control", "event"],
    queryFn: () => adminControlListar({ data: { resource: "event" } }),
    retry: false,
  });
  const nuevos = (d: typeof propuestas.data) =>
    d ? String((d.items as { estado: string }[]).filter((x) => x.estado === "nuevo").length) : "—";
  const filas = (eventos.data ?? []) as {
    title: string;
    status: string;
    event_date: string | null;
  }[];
  const ahora = Date.now();
  const proximo = filas
    .filter(
      (e) => e.event_date && e.status !== "cancelled" && new Date(e.event_date).getTime() >= ahora,
    )
    .sort((a, b) => new Date(a.event_date!).getTime() - new Date(b.event_date!).getTime())[0];
  return (
    <div className="grid gap-3 md:grid-cols-3 print:hidden">
      <Pendiente
        titulo="Propuestas nuevas"
        valor={nuevos(propuestas.data)}
        nota="Por responder"
        color="#ff8a34"
        icono={Send}
        onClick={() => irA("propuestas")}
      />
      <Pendiente
        titulo="Mensajes nuevos"
        valor={nuevos(mensajes.data)}
        nota="Contactos sin revisar"
        color="#2dd4bf"
        icono={MessagesSquare}
        onClick={() => irA("mensajes")}
      />
      <Pendiente
        titulo="Próximo evento"
        valor={proximo?.title ?? (eventos.data ? "Sin eventos" : "—")}
        nota={proximo?.event_date ? fechaHora(proximo.event_date) : "Agenda de contratación"}
        color="#f472b6"
        icono={CalendarDays}
        onClick={() => irA("comercial")}
      />
    </div>
  );
}

export function Resumen({ dias, irA }: { dias: number; irA: (t: Tab) => void }) {
  const [ocultas, setOcultas] = useState<string[]>([]);
  const { data: a, error, isLoading } = useAnalitica(dias);
  if (isLoading) return <Cargando />;
  if (error || !a) return <ErrorCaja error={error} />;
  const k = a.kpis;
  return (
    <div className="space-y-4">
      <Pendientes irA={irA} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Kpi titulo="Páginas vistas" valor={k.visitas} previo={k.visitasPrevio} />
        <Kpi titulo="Visitantes únicos" valor={k.visitantes} previo={k.visitantesPrevio} />
        <Kpi
          titulo="Posibles clientes"
          valor={k.leads}
          nota={`${k.propuestas} propuestas · ${k.mensajes} mensajes`}
        />
        <Kpi titulo="Conversión" valor={`${k.conversion}%`} nota="Visitantes que dejaron datos" />
        <Kpi titulo="Clics en WhatsApp" valor={k.clicsWhatsapp} />
        <Kpi titulo="Clics en Contratar" valor={k.clicsContratar} />
      </div>

      <Panel
        titulo="Tendencia"
        subtitulo="Páginas vistas, visitantes únicos y posibles clientes por día (hora de Bogotá)"
      >
        <div className="mb-2 flex flex-wrap gap-x-5 gap-y-2 print:hidden">
          {LINEAS.map(([id, nombre, color]) => (
            <Interruptor
              key={id}
              texto={nombre}
              color={color}
              activo={!ocultas.includes(id)}
              onCambiar={(v) => setOcultas((o) => (v ? o.filter((x) => x !== id) : [...o, id]))}
            />
          ))}
        </div>
        <Tendencia serie={a.serie} ocultas={ocultas} />
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel
          titulo="¿De dónde llegan?"
          subtitulo="Páginas vistas por red social o enlace de origen"
        >
          <Dona
            datos={a.fuentes
              .filter((f) => f.visitas > 0)
              .map((f) => ({ nombre: f.nombre, valor: f.visitas, color: colorFuente(f.clave) }))}
          />
        </Panel>
        <Panel titulo="Embudo de contratación" subtitulo="De visitante a posible cliente">
          <BarrasH datos={a.embudo} />
          <p className="mt-2 text-xs text-(--cc-suave)">
            «Interés» cuenta a quienes tocaron WhatsApp, Contratar, correo o una red social.
          </p>
        </Panel>
      </div>

      <Panel
        titulo="Rendimiento por fuente"
        subtitulo="Qué red o enlace trae más páginas vistas y clientes potenciales"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="text-[11px] uppercase tracking-[0.14em] text-(--cc-suave)">
              <tr>
                <th className="py-2 pr-3">Fuente</th>
                <th className="px-3 text-right">Páginas vistas</th>
                <th className="px-3 text-right">Visitantes</th>
                <th className="px-3 text-right">Clientes potenciales</th>
                <th className="pl-3 text-right">Conversión</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 text-jp-plata">
              {a.fuentes.map((f) => (
                <tr key={f.clave}>
                  <td className="py-2 pr-3">
                    <span
                      className="mr-2 inline-block h-2.5 w-2.5 rounded-full"
                      style={{ background: colorFuente(f.clave) }}
                    />
                    {f.nombre}
                  </td>
                  <td className="px-3 text-right">{f.visitas}</td>
                  <td className="px-3 text-right">{f.visitantes}</td>
                  <td className="px-3 text-right text-jp-hielo">{f.leads}</td>
                  <td className="pl-3 text-right">{f.conversion}%</td>
                </tr>
              ))}
              {!a.fuentes.length && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-(--cc-suave)">
                    Aún no hay visitas registradas.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
