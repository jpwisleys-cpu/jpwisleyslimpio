import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Disc3, LogOut, RefreshCw, SlidersHorizontal } from "lucide-react";
import { adminControlListar, adminCRMListar, adminMovimientosListar } from "@/lib/admin.functions";
import { PanelApariencia, type Apariencia } from "./controles";
import { useAnalitica, useClientes, useLista, useNotificaciones } from "./datos";
import { BarrasH, Tendencia } from "./graficos";
import { ChannelMixer, type InfoCanal } from "./ChannelMixer";
import type { Tab } from "./modulos";
import { Panel, fechaHora, pesos } from "./ui";
import "./dj-control-center.css";

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

const num = (n: number | undefined) => (n === undefined ? "—" : n.toLocaleString("es-CO"));
const c01 = (v: number) => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
const variacion = (actual: number, previo: number) =>
  previo > 0 ? Math.round(((actual - previo) / previo) * 100) : null;

/** Fecha compacta (hora de Bogotá) para listas: «17 dic, 05:30». */
const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    timeZone: "America/Bogota",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

/** Suma `valores` en `n` tramos consecutivos (para resumir series largas sin inventar datos). */
const agrupar = (valores: number[], n: number) => {
  if (valores.length <= n) return valores;
  const tam = valores.length / n;
  return Array.from({ length: n }, (_, i) =>
    valores.slice(Math.round(i * tam), Math.round((i + 1) * tam)).reduce((s, v) => s + v, 0),
  );
};

/** Cuántos registros hay en cada uno de los últimos `dias` días (hora de Bogotá), del más antiguo al más reciente. */
const porDia = (fechas: string[], dias: number) => {
  const DIA = 86_400_000;
  const clave = (t: number) => new Date(t - 5 * 3_600_000).toISOString().slice(0, 10);
  const cuenta = new Map<string, number>();
  for (const f of fechas) {
    const k = clave(new Date(f).getTime());
    cuenta.set(k, (cuenta.get(k) ?? 0) + 1);
  }
  const ahora = Date.now();
  return Array.from({ length: dias }, (_, i) => cuenta.get(clave(ahora - (dias - 1 - i) * DIA)) ?? 0);
};

const hoy = () =>
  new Date().toLocaleDateString("es-CO", {
    timeZone: "America/Bogota",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

/* ------------------------------------------------------------------ */
/* Jog wheel (indicador circular de análisis)                          */
/* ------------------------------------------------------------------ */

/** Cifras de la escala del anillo (porcentaje), situadas a radio fijo del centro. */
const CIFRAS = [
  { v: 0, x: 110, y: 20 },
  { v: 25, x: 200, y: 110 },
  { v: 50, x: 110, y: 200 },
  { v: 75, x: 20, y: 110 },
];
const MARCAS = 80;
const CENTRO = 110;
const RADIO_LED = 76;

interface Lectura {
  etiqueta: string;
  valor: string;
  nota?: string;
  tono?: "sube" | "baja";
}

function JogWheel({
  titulo,
  subtitulo,
  valor,
  unidad,
  progreso,
  color,
  lecturas,
  leyenda,
  cargando,
  pie,
}: {
  titulo: string;
  subtitulo: string;
  valor: string;
  unidad: string;
  /** 0..1: fracción del anillo LED que se ilumina. */
  progreso: number;
  color: string;
  lecturas: Lectura[];
  leyenda: string;
  cargando: boolean;
  pie?: ReactNode;
}) {
  // El anillo se llena con una transición suave al cargar y al cambiar el dato.
  const [p, setP] = useState(0);
  useEffect(() => {
    const id = requestAnimationFrame(() => setP(c01(progreso)));
    return () => cancelAnimationFrame(id);
  }, [progreso]);

  const ang = (-90 + p * 360) * (Math.PI / 180);
  return (
    <section
      className="cc-panel dj-jog"
      style={{ "--tono": color } as CSSProperties}
      aria-label={`${titulo}: ${valor} ${unidad}`}
    >
      <header className="dj-jog-cab">
        <h2 className="font-display">{titulo}</h2>
        <p>{subtitulo}</p>
      </header>

      <div className="dj-jog-plato">
        <svg viewBox="0 0 220 220" role="img" aria-label={leyenda}>
          <defs>
            <radialGradient id={`dj-plato-${titulo}`} cx="50%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#262d5a" />
              <stop offset="70%" stopColor="#0d1230" />
              <stop offset="100%" stopColor="#070a1a" />
            </radialGradient>
          </defs>
          {/* Escala perimetral: marcas finas; se tiñen hasta el valor actual */}
          {Array.from({ length: MARCAS }, (_, i) => {
            const a = (i / MARCAS) * Math.PI * 2 - Math.PI / 2;
            const mayor = i % 20 === 0;
            const medio = i % 10 === 0;
            const largo = mayor ? 7 : medio ? 5 : 3;
            const encendida = p > 0.005 && i / MARCAS <= p;
            return (
              <line
                key={i}
                x1={CENTRO + Math.cos(a) * 106}
                y1={CENTRO + Math.sin(a) * 106}
                x2={CENTRO + Math.cos(a) * (106 - largo)}
                y2={CENTRO + Math.sin(a) * (106 - largo)}
                className={`dj-marca${mayor ? " dj-marca-g" : medio ? " dj-marca-m" : ""}${encendida ? " dj-marca-on" : ""}`}
              />
            );
          })}
          {CIFRAS.map((c) => (
            <text
              key={c.v}
              x={c.x}
              y={c.y}
              className="dj-cifra"
              textAnchor="middle"
              dominantBaseline="central"
            >
              {c.v}
            </text>
          ))}
          {/* Anillo LED */}
          <circle cx={CENTRO} cy={CENTRO} r={RADIO_LED} className="dj-anillo-base" />
          <circle
            cx={CENTRO}
            cy={CENTRO}
            r={RADIO_LED}
            pathLength={100}
            strokeDasharray={`${(p * 100).toFixed(2)} 100`}
            transform={`rotate(-90 ${CENTRO} ${CENTRO})`}
            className="dj-anillo-led"
          />
          {p > 0.005 && (
            <circle
              cx={CENTRO + Math.cos(ang) * RADIO_LED}
              cy={CENTRO + Math.sin(ang) * RADIO_LED}
              r="4"
              className="dj-punta"
            />
          )}
          {/* Plato */}
          <circle
            cx={CENTRO}
            cy={CENTRO}
            r="62"
            fill={`url(#dj-plato-${titulo})`}
            className="dj-disco"
          />
          <circle cx={CENTRO} cy={CENTRO} r="50" className="dj-surco" />
          <circle cx={CENTRO} cy={CENTRO} r="38" className="dj-surco" />
        </svg>
        <div className="dj-jog-centro">
          <span className="dj-jog-valor font-display">{cargando ? "…" : valor}</span>
          <span className="dj-jog-unidad">{unidad}</span>
        </div>
      </div>

      <p className="dj-leyenda">{leyenda}</p>

      <dl className="dj-lecturas" data-n={lecturas.length}>
        {lecturas.map((l) => (
          <div key={l.etiqueta} className="dj-lectura">
            <dt>{l.etiqueta}</dt>
            <dd className={l.tono ? `dj-${l.tono}` : undefined}>{cargando ? "…" : l.valor}</dd>
            {l.nota && <small>{l.nota}</small>}
          </div>
        ))}
      </dl>
      {pie}
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Fader vertical (control deslizante real)                            */
/* ------------------------------------------------------------------ */

/** Margen del riel respecto a la caja del fader. Debe coincidir con --dj-pad en el CSS. */
const PAD_FADER = 8;

function Fader({
  etiqueta,
  funcion,
  texto,
  valor,
  min,
  max,
  paso,
  onCambiar,
  color,
  marcas,
  ticks,
  cadaMayor,
}: {
  etiqueta: string;
  funcion: string;
  texto: string;
  valor: number;
  min: number;
  max: number;
  paso: number;
  onCambiar: (v: number) => void;
  color: string;
  /** Rótulos de la escala, de arriba (máximo) hacia abajo (mínimo). */
  marcas: string[];
  /** Cantidad de ticks del riel y cada cuántos se dibuja uno largo. */
  ticks: number;
  cadaMayor: number;
}) {
  const pista = useRef<HTMLDivElement>(null);
  const ratio = (valor - min) / (max - min);
  const poner = (v: number) => onCambiar(Math.min(max, Math.max(min, Math.round(v / paso) * paso)));
  const desdeY = (y: number) => {
    const r = pista.current?.getBoundingClientRect();
    if (!r || r.height <= PAD_FADER * 2) return;
    poner(min + (1 - c01((y - r.top - PAD_FADER) / (r.height - PAD_FADER * 2))) * (max - min));
  };
  const alPulsar = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    desdeY(e.clientY);
  };
  const alMover = (e: PointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) desdeY(e.clientY);
  };
  const alTeclear = (e: KeyboardEvent<HTMLDivElement>) => {
    const cambios: Record<string, number> = {
      ArrowUp: valor + paso,
      ArrowRight: valor + paso,
      ArrowDown: valor - paso,
      ArrowLeft: valor - paso,
      Home: min,
      End: max,
    };
    const nuevo = cambios[e.key];
    if (nuevo === undefined) return;
    e.preventDefault();
    poner(nuevo);
  };
  const regla = (lado: "i" | "d") => (
    <ul className={`dj-fader-ticks dj-fader-ticks-${lado}`} aria-hidden="true">
      {Array.from({ length: ticks }, (_, i) => (
        <li key={i} data-mayor={i % cadaMayor === 0} />
      ))}
    </ul>
  );
  return (
    <div className="dj-fader" style={{ "--tono": color, "--r": ratio } as CSSProperties}>
      <p className="dj-fader-valor font-display">{texto}</p>
      <div className="dj-fader-cuerpo">
        <ul className="dj-fader-marcas" aria-hidden="true">
          {marcas.map((m) => (
            <li key={m}>
              <span>{m}</span>
            </li>
          ))}
        </ul>
        {regla("i")}
        <div
          ref={pista}
          className="dj-fader-pista"
          role="slider"
          tabIndex={0}
          aria-label={`${etiqueta}: ${funcion}`}
          aria-orientation="vertical"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={valor}
          aria-valuetext={texto}
          onPointerDown={alPulsar}
          onPointerMove={alMover}
          onKeyDown={alTeclear}
        >
          <span className="dj-fader-riel" />
          <span className="dj-fader-nivel" />
          <span className="dj-fader-tapa">
            <i />
          </span>
        </div>
        {regla("d")}
      </div>
      <p className="dj-fader-nombre">{etiqueta}</p>
      <p className="dj-fader-funcion">{funcion}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pantalla principal                                                  */
/* ------------------------------------------------------------------ */

interface Props {
  correo: string;
  demo: boolean;
  dias: number;
  periodos: readonly (readonly [number, string])[];
  onDias: (d: number) => void;
  irA: (t: Tab) => void;
  ultimo: Tab | null;
  ap: Apariencia;
  cambiarAp: (c: Partial<Apariencia>) => void;
  salir: () => void;
}

type Fila = Record<string, unknown>;

export function DjControlCenter({
  correo,
  demo,
  dias,
  periodos,
  onDias,
  irA,
  ultimo,
  ap,
  cambiarAp,
  salir,
}: Props) {
  const qc = useQueryClient();
  const [ajustes, setAjustes] = useState(false);

  // Mismas consultas (y claves de caché) que usan los módulos: no se duplica ninguna lógica.
  const an = useAnalitica(dias);
  const propuestas = useLista("propuestas");
  const mensajes = useLista("mensajes");
  const notifs = useNotificaciones();
  const contactos = useClientes();
  const crm = useQuery({
    queryKey: ["admin", "crm", "clientes"],
    queryFn: () => adminCRMListar(),
    retry: false,
  });
  const reservas = useQuery({
    queryKey: ["admin", "control", "booking"],
    queryFn: () => adminControlListar({ data: { resource: "booking" } }),
    retry: false,
  });
  const eventos = useQuery({
    queryKey: ["admin", "control", "event"],
    queryFn: () => adminControlListar({ data: { resource: "event" } }),
    retry: false,
  });
  const dinero = useQuery({
    queryKey: ["admin", "money"],
    queryFn: () => adminMovimientosListar({ data: {} }),
    retry: false,
  });

  const k = an.data?.kpis;
  const sinLeer = notifs.data?.sinLeer ?? 0;
  const filasProp = (propuestas.data?.items ?? []) as unknown as { estado: string }[];
  const filasMsg = (mensajes.data?.items ?? []) as unknown as { estado: string }[];
  const nuevasProp = filasProp.filter((x) => x.estado === "nuevo").length;
  const nuevosMsg = filasMsg.filter((x) => x.estado === "nuevo").length;
  const pendientes = nuevasProp + nuevosMsg;
  const totalLeads = filasProp.length + filasMsg.length;
  const filasReserva = (reservas.data ?? []) as unknown as Fila[];
  const confirmadas = filasReserva.filter((r) => r["booking_status"] === "confirmed").length;
  const filasEvento = (eventos.data ?? []) as unknown as {
    title: string;
    status: string;
    event_date: string | null;
  }[];
  const ahora = Date.now();
  const proximo = filasEvento
    .filter(
      (e) => e.event_date && e.status !== "cancelled" && new Date(e.event_date).getTime() >= ahora,
    )
    .sort((a, b) => new Date(a.event_date!).getTime() - new Date(b.event_date!).getTime())[0];
  const recibido = ((dinero.data ?? []) as unknown as Fila[])
    .filter((m) => ["deposit_received", "balance_received"].includes(String(m["movement_type"])))
    .reduce((s, m) => s + Number(m["amount"] ?? 0), 0);

  const fuente0 = an.data?.fuentes[0];
  const dVis = k ? variacion(k.visitas, k.visitasPrevio) : null;
  const dUni = k ? variacion(k.visitantes, k.visitantesPrevio) : null;
  const flecha = (d: number | null) =>
    d === null ? "Sin periodo previo" : `${d >= 0 ? "▲" : "▼"} ${Math.abs(d)}%`;
  const tono = (d: number | null) => (d === null ? undefined : d >= 0 ? "sube" : "baja");
  const etiquetaPeriodo = periodos.find(([d]) => d === dias)?.[1] ?? `${dias} días`;

  const cargaAn = an.isLoading;
  const cargaAct = propuestas.isLoading || mensajes.isLoading;

  const lista = (q: { data?: unknown }, dato: string, nota: string): InfoCanal => ({
    dato: q.data ? dato : "—",
    nota,
    estado: q.data ? "activo" : "apagado",
  });

  // ---- Datos reales para las visualizaciones del Channel Mixer ----
  const MSG_DIAS = 30;
  const fechasMsg = (mensajes.data?.items ?? []).map((m) => (m as unknown as { fecha: string }).fecha);
  const estadoMsg = (e: string[]) =>
    filasMsg.filter((m) => e.includes((m as unknown as { estado: string }).estado)).length;
  const msgNuevos = nuevosMsg;
  const msgPendientes = estadoMsg(["leido"]); // leídos y aún sin responder
  const msgRespondidos = estadoMsg(["contactado", "respondido", "confirmado"]);
  const estadoProp = (e: string[]) =>
    filasProp.filter((p) => e.includes(p.estado)).length;
  const propRevision = estadoProp(["contactado", "cotizado"]);
  const propAprobadas = estadoProp(["confirmado"]);

  const sumaMov = (tipos: string[]) =>
    ((dinero.data ?? []) as unknown as Fila[])
      .filter((m) => tipos.includes(String(m["movement_type"])))
      .reduce((s, m) => s + Number(m["amount"] ?? 0), 0);
  const anticipos = sumaMov(["deposit_received"]);
  const saldos = sumaMov(["balance_received"]);
  const gastos = sumaMov(["expense"]);

  const hace24h = ahora - 86_400_000;
  const avisos = notifs.data?.items ?? [];
  const avisosLeidos = avisos.length - sinLeer;
  const avisosRecientes = avisos.filter((n) => new Date(n.fecha).getTime() >= hace24h).length;

  const serieVis = an.data?.serie.map((s) => s.visitas) ?? [];
  const serieUni = an.data?.serie.map((s) => s.visitantes) ?? [];
  const disp0 = an.data?.dispositivos[0];

  const canales: Record<Tab, InfoCanal> = {
    resumen: {
      dato: k ? `${num(k.visitas)} vistas` : "—",
      nota: k ? `Periodo: ${etiquetaPeriodo}` : "Sin datos del periodo",
      estado: k ? "activo" : "apagado",
      ...(k
        ? {
            visual: {
              tipo: "barras" as const,
              valores: agrupar(serieVis, 28),
              leyenda: `Páginas vistas por día · ${etiquetaPeriodo}`,
            },
            filas: [
              { etiqueta: "Visitas totales", valor: num(k.visitas) },
              { etiqueta: "Visitantes", valor: num(k.visitantes) },
              { etiqueta: "Conversión", valor: `${k.conversion}%` },
              { etiqueta: "Clientes potenciales", valor: num(k.leads) },
            ],
          }
        : {}),
    },
    audiencia: {
      dato: k ? `${num(k.visitantes)} visitantes` : "—",
      nota: fuente0 ? `Principal origen: ${fuente0.nombre}` : "Sin visitas aún",
      estado: k ? "activo" : "apagado",
      ...(k && an.data
        ? {
            visual: {
              tipo: "barras" as const,
              valores: an.data.horas.map((h) => h.valor),
              leyenda: "Visitas por hora del día (0–23 h)",
              pico: true,
            },
            filas: [
              { etiqueta: "Sesiones", valor: num(k.sesiones) },
              { etiqueta: "Origen principal", valor: fuente0?.nombre ?? "—" },
              { etiqueta: "Dispositivo principal", valor: disp0?.nombre ?? "—" },
            ],
          }
        : {}),
    },
    propuestas: {
      dato: propuestas.data ? `${nuevasProp} nuevas` : "—",
      nota: propuestas.data ? `${filasProp.length} solicitudes en total` : "Sin datos",
      estado: !propuestas.data ? "apagado" : nuevasProp > 0 ? "alerta" : "activo",
      ...(propuestas.data
        ? {
            visual: {
              tipo: "ecualizador" as const,
              max: filasProp.length,
              leyenda: "Solicitudes por etapa frente al total recibido",
              columnas: [
                { etiqueta: "Recibidas", valor: filasProp.length },
                { etiqueta: "Pendientes", valor: nuevasProp },
                { etiqueta: "En revisión", valor: propRevision },
                { etiqueta: "Aprobadas", valor: propAprobadas },
              ],
            },
          }
        : {}),
    },
    mensajes: {
      dato: mensajes.data ? `${nuevosMsg} nuevos` : "—",
      nota: mensajes.data ? `${filasMsg.length} mensajes en total` : "Sin datos",
      estado: !mensajes.data ? "apagado" : nuevosMsg > 0 ? "alerta" : "activo",
      ...(mensajes.data
        ? {
            visual: {
              tipo: "onda" as const,
              valores: porDia(fechasMsg, MSG_DIAS),
              leyenda: `Mensajes recibidos por día · ${MSG_DIAS} días`,
            },
            filas: [
              { etiqueta: "Nuevos", valor: num(msgNuevos) },
              { etiqueta: "Pendientes (leídos)", valor: num(msgPendientes) },
              { etiqueta: "Respondidos", valor: num(msgRespondidos) },
            ],
          }
        : {}),
    },
    crm: {
      ...lista(crm, `${num(crm.data?.length)} clientes`, "Fichas con notas e historial"),
      visual: { tipo: "areas", items: ["Fichas", "Notas", "Historial"] },
    },
    comercial: {
      dato: reservas.data ? `${confirmadas} confirmadas` : "—",
      nota: proximo?.event_date
        ? `Próximo: ${proximo.title} · ${fechaHora(proximo.event_date)}`
        : eventos.data
          ? "Sin eventos próximos"
          : "Agenda de contratación",
      estado: reservas.data ? "activo" : "apagado",
      ...(reservas.data
        ? {
            visual: {
              tipo: "segmentos" as const,
              nivel: filasReserva.length ? confirmadas / filasReserva.length : 0,
              leyenda: "Contrataciones confirmadas frente al total",
            },
            filas: [
              { etiqueta: "Contrataciones", valor: num(filasReserva.length) },
              { etiqueta: "Confirmadas", valor: num(confirmadas) },
            ],
          }
        : {}),
    },
    finanzas: {
      ...lista(dinero, pesos(recibido), "Dinero recibido (anticipos y saldos)"),
      ...(dinero.data
        ? {
            visual: {
              tipo: "distribucion" as const,
              partes: [anticipos, saldos, gastos],
              leyenda: "Reparto entre anticipos, saldos y gastos",
            },
            filas: [
              { etiqueta: "Anticipos", valor: pesos(anticipos), marca: 0 },
              { etiqueta: "Saldos", valor: pesos(saldos), marca: 1 },
              { etiqueta: "Gastos", valor: pesos(gastos), marca: 2 },
            ],
          }
        : {}),
    },
    contenido: {
      dato: "5 áreas",
      nota: "Textos · Redes · Servicios · Tarifas · Rider",
      estado: "activo",
      visual: { tipo: "areas", items: ["Textos", "Redes", "Servicios", "Tarifas", "Rider"] },
    },
    crecimiento: {
      dato: k ? flecha(dVis) : "4 áreas",
      nota: k ? "Visitas frente al periodo anterior" : "Metas · Métricas · Lanzamientos · Notas",
      estado: "activo",
      ...(k
        ? {
            visual: {
              tipo: "curva" as const,
              valores: agrupar(serieUni, 28),
              leyenda: `Visitantes únicos por día · ${etiquetaPeriodo}`,
            },
            filas: [
              {
                etiqueta: "Visitas vs. anterior",
                valor: flecha(dVis),
                ...(tono(dVis) ? { tono: tono(dVis) as "sube" | "baja" } : {}),
              },
              {
                etiqueta: "Visitantes vs. anterior",
                valor: flecha(dUni),
                ...(tono(dUni) ? { tono: tono(dUni) as "sube" | "baja" } : {}),
              },
              { etiqueta: "Clientes potenciales", valor: num(k.leads) },
            ],
          }
        : {
            visual: {
              tipo: "areas" as const,
              items: ["Metas", "Métricas", "Lanzamientos", "Notas"],
            },
          }),
    },
    reportes: {
      dato: "CSV / PDF",
      nota: "Datos operativos y financieros",
      estado: "activo",
      visual: { tipo: "areas", items: ["CSV", "PDF"] },
    },
    contactos: {
      ...lista(
        contactos,
        `${num(contactos.data?.length)} contactos`,
        "Reunidos de mensajes y propuestas",
      ),
      ...(contactos.data && mensajes.data && propuestas.data
        ? {
            filas: [
              { etiqueta: "Mensajes recibidos", valor: num(filasMsg.length) },
              { etiqueta: "Propuestas recibidas", valor: num(filasProp.length) },
            ],
          }
        : {}),
    },
    notificaciones: {
      dato: notifs.data ? `${sinLeer} sin leer` : "—",
      nota: notifs.data ? `${avisos.length} avisos recientes` : "Sin datos",
      estado: !notifs.data ? "apagado" : sinLeer > 0 ? "alerta" : "activo",
      ...(notifs.data
        ? {
            visual: {
              tipo: "senal" as const,
              nivel: avisos.length ? sinLeer / avisos.length : 0,
              leyenda: "Avisos sin leer frente al total",
            },
            filas: [
              { etiqueta: "Pendientes", valor: num(sinLeer) },
              { etiqueta: "Leídos", valor: num(avisosLeidos) },
              { etiqueta: "Últimas 24 h", valor: num(avisosRecientes) },
            ],
          }
        : {}),
    },
    musica: {
      dato: "STORE",
      nota: "Catálogo, claves y descargas",
      estado: "activo",
      visual: { tipo: "areas", items: ["Catálogo", "Claves", "Descargas"] },
    },
  };

  const idxPeriodo = Math.max(
    0,
    periodos.findIndex(([d]) => d === dias),
  );
  const recientes = (notifs.data?.items ?? []).slice(0, 3);

  return (
    <div className="dj-raiz">
      {/* ZONA SUPERIOR · MASTER CONTROL */}
      <header className="cc-panel dj-maestro">
        <div className="dj-maestro-id">
          <span className="cc-icono dj-logo" aria-hidden="true">
            <Disc3 size={22} />
          </span>
          <div className="min-w-0">
            <p className="dj-marca-jp font-display">JP WISLEYS</p>
            <h1 className="dj-titulo font-display">
              DJ <span>Control Center</span>
            </h1>
          </div>
        </div>
        <div className="dj-maestro-estado">
          <p className="dj-sesion">
            <span className="dj-led" data-estado="activo" aria-hidden="true" />
            <span className="min-w-0 truncate">Sesión activa · {correo}</span>
          </p>
          <p className="dj-fecha">
            <span className="capitalize">{hoy()}</span> · Periodo: <b>{etiquetaPeriodo}</b>
          </p>
        </div>
        <div className="dj-maestro-acciones">
          <button
            type="button"
            onClick={() => irA("notificaciones")}
            aria-label={`Notificaciones: ${sinLeer} sin leer`}
            className="cc-boton relative !px-3"
          >
            <Bell size={15} />
            {sinLeer > 0 && <span className="cc-globo !-right-1 !-top-1">{sinLeer}</span>}
          </button>
          <button
            type="button"
            onClick={() => setAjustes((v) => !v)}
            aria-label="Apariencia"
            aria-expanded={ajustes}
            className="cc-boton !px-3"
          >
            <SlidersHorizontal size={15} />
          </button>
          <button
            type="button"
            onClick={() => void qc.invalidateQueries({ queryKey: ["admin"] })}
            aria-label="Actualizar"
            className="cc-boton !px-3"
          >
            <RefreshCw size={15} />
          </button>
          <button type="button" onClick={salir} className="cc-boton" aria-label="Salir">
            <LogOut size={15} />
            <span className="hidden sm:inline">Salir</span>
          </button>
        </div>
      </header>

      {demo && (
        <p className="cc-panel px-4 py-3 text-xs text-(--cc-acento)">
          Vista previa: todos los números y registros son de ejemplo. Nada se guarda ni se lee de
          la base de datos.
        </p>
      )}
      {ajustes && <PanelApariencia ap={ap} cambiar={cambiarAp} />}

      {/* ZONA CENTRAL · MASTER ANALYTICS */}
      <section className="dj-analitica" aria-label="Master Analytics">
        <JogWheel
          titulo="RENDIMIENTO"
          subtitulo={`Tráfico de la web · ${etiquetaPeriodo}`}
          valor={k ? num(k.visitas) : "—"}
          unidad="páginas vistas"
          progreso={k ? k.visitas / Math.max(k.visitas, k.visitasPrevio, 1) : 0}
          color="#22d3ee"
          cargando={cargaAn}
          leyenda="Anillo: visitas de este periodo frente al anterior (lleno = igual o mayor)."
          lecturas={[
            {
              etiqueta: "Visitantes únicos",
              valor: k ? num(k.visitantes) : "—",
              nota: `${flecha(dUni)} vs. anterior`,
              ...(tono(dUni) ? { tono: tono(dUni) as "sube" | "baja" } : {}),
            },
            {
              etiqueta: "Conversión",
              valor: k ? `${k.conversion}%` : "—",
              nota: "Visitantes que dejaron datos",
            },
            {
              etiqueta: "Tendencia",
              valor: flecha(dVis),
              nota: k ? `Anterior: ${num(k.visitasPrevio)} vistas` : "",
              ...(tono(dVis) ? { tono: tono(dVis) as "sube" | "baja" } : {}),
            },
          ]}
        />

        <section className="cc-panel dj-faders" aria-label="Faders de control">
          <header className="dj-jog-cab">
            <h2 className="font-display">FADERS</h2>
            <p>Mueve cada control para cambiar la vista</p>
          </header>
          <div className="dj-faders-fila">
            <Fader
              etiqueta="PERIODO"
              funcion="Rango de análisis"
              texto={etiquetaPeriodo}
              valor={idxPeriodo}
              min={0}
              max={periodos.length - 1}
              paso={1}
              color="#22d3ee"
              marcas={[...periodos].reverse().map(([, t]) => t)}
              ticks={periodos.length}
              cadaMayor={1}
              onCambiar={(i) => {
                const p = periodos[i];
                if (p) onDias(p[0]);
              }}
            />
            <Fader
              etiqueta="VIDRIO"
              funcion="Opacidad y desenfoque"
              texto={`${ap.vidrio}%`}
              valor={ap.vidrio}
              min={0}
              max={100}
              paso={5}
              color="#a78bfa"
              marcas={["100", "50", "0"]}
              ticks={11}
              cadaMayor={5}
              onCambiar={(v) => cambiarAp({ vidrio: v })}
            />
            <Fader
              etiqueta="LUZ"
              funcion="Brillo y glow LED"
              texto={`${ap.luz}%`}
              valor={ap.luz}
              min={0}
              max={100}
              paso={5}
              color="#e879f9"
              marcas={["100", "50", "0"]}
              ticks={11}
              cadaMayor={5}
              onCambiar={(v) => cambiarAp({ luz: v })}
            />
          </div>
        </section>

        <JogWheel
          titulo="ACTIVIDAD"
          subtitulo="Lo que espera tu atención"
          valor={propuestas.data && mensajes.data ? num(pendientes) : "—"}
          unidad="por atender"
          progreso={totalLeads ? pendientes / totalLeads : 0}
          color="#ff8a34"
          cargando={cargaAct}
          leyenda="Anillo: propuestas y mensajes nuevos frente al total recibido (vacío = todo atendido)."
          lecturas={[
            { etiqueta: "Nuevas propuestas", valor: num(nuevasProp), nota: `de ${filasProp.length}` },
            { etiqueta: "Mensajes pendientes", valor: num(nuevosMsg), nota: `de ${filasMsg.length}` },
            {
              etiqueta: "Clientes potenciales",
              valor: k ? num(k.leads) : "—",
              nota: etiquetaPeriodo,
            },
            {
              etiqueta: "Contrataciones",
              valor: reservas.data ? num(confirmadas) : "—",
              nota: "confirmadas",
            },
          ]}
          pie={
            <div className="dj-reciente">
              <p>Actividad reciente</p>
              {recientes.length ? (
                <ul>
                  {recientes.map((n) => (
                    <li key={n.id} title={fechaHora(n.fecha)}>
                      <span className="dj-led" data-estado={n.leida ? "activo" : "alerta"} />
                      <span className="dj-reciente-t">{n.titulo}</span>
                      <time dateTime={n.fecha}>{fechaCorta(n.fecha)}</time>
                    </li>
                  ))}
                </ul>
              ) : (
                <small>{notifs.data ? "Sin avisos recientes." : "—"}</small>
              )}
            </div>
          }
        />
      </section>

      {/* Gráficos de análisis (datos reales) */}
      {k && an.data && (
        <section className="dj-graficos" aria-label="Gráficos de análisis">
          <Panel
            titulo="Tendencia"
            subtitulo="Páginas vistas, visitantes únicos y posibles clientes por día"
          >
            <Tendencia serie={an.data.serie} />
          </Panel>
          <Panel
            titulo="Periodo actual vs. anterior"
            subtitulo="Misma duración inmediatamente anterior"
          >
            <BarrasH
              datos={[
                { nombre: "Vistas · anterior", valor: k.visitasPrevio, color: "#64748b" },
                { nombre: "Vistas · actual", valor: k.visitas },
                { nombre: "Visitantes · anterior", valor: k.visitantesPrevio, color: "#64748b" },
                { nombre: "Visitantes · actual", valor: k.visitantes, color: "#e879f9" },
              ]}
            />
          </Panel>
        </section>
      )}

      {/* ZONA INFERIOR · CHANNEL MIXER */}
      <ChannelMixer canales={canales} ultimo={ultimo} irA={irA} />
    </div>
  );
}
