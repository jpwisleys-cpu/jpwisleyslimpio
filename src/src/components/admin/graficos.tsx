import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Area,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from "recharts";
import { Vacio } from "./ui";

export const PALETA = [
  "#22d3ee",
  "#a78bfa",
  "#ff8a34",
  "#4ade80",
  "#2dd4bf",
  "#f472b6",
  "#60a5fa",
  "#fbbf24",
  "#fb6371",
  "#84cc16",
];
const TT = {
  contentStyle: {
    background: "#0d1129",
    border: "1px solid rgba(255,255,255,0.12)",
    borderRadius: 12,
    fontSize: 12,
    color: "#f4f5f7",
  },
  itemStyle: { color: "#f4f5f7" },
  labelStyle: { color: "#c4c8ce" },
  cursor: { fill: "rgba(255,255,255,0.05)" },
} as const;
const EJE = { tick: { fill: "#929bbd", fontSize: 11 }, axisLine: false, tickLine: false } as const;

export type Dato = { nombre: string; valor: number; color?: string };

export function BarrasH({
  datos,
  color = "var(--cc-acento, #22d3ee)",
}: {
  datos: Dato[];
  color?: string;
}) {
  if (!datos.length) return <Vacio />;
  return (
    <div style={{ height: Math.max(150, datos.length * 34 + 24) }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} layout="vertical" margin={{ left: 0, right: 16, top: 4, bottom: 4 }}>
          <CartesianGrid horizontal={false} stroke="rgba(255,255,255,0.06)" />
          <XAxis type="number" allowDecimals={false} {...EJE} />
          <YAxis
            type="category"
            dataKey="nombre"
            width={118}
            tick={{ fill: "#c4c8ce", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip {...TT} />
          <Bar dataKey="valor" name="Cantidad" radius={[0, 8, 8, 0]}>
            {datos.map((d, i) => (
              <Cell key={i} fill={d.color ?? color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarrasV({
  datos,
  color = "var(--cc-acento, #22d3ee)",
  alto = 200,
}: {
  datos: Dato[];
  color?: string;
  alto?: number;
}) {
  if (!datos.some((d) => d.valor > 0)) return <Vacio />;
  return (
    <div style={{ height: alto }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} margin={{ left: -18, right: 8, top: 8, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="nombre" interval="preserveStartEnd" {...EJE} />
          <YAxis allowDecimals={false} {...EJE} />
          <Tooltip {...TT} />
          <Bar dataKey="valor" name="Visitas" fill={color} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Dona({ datos }: { datos: Dato[] }) {
  if (!datos.length) return <Vacio />;
  return (
    <div style={{ height: 230 }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={datos}
            dataKey="valor"
            nameKey="nombre"
            innerRadius={52}
            outerRadius={84}
            paddingAngle={2}
            stroke="none"
          >
            {datos.map((d, i) => (
              <Cell key={i} fill={d.color ?? PALETA[i % PALETA.length]} />
            ))}
          </Pie>
          <Tooltip {...TT} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 11, color: "#c4c8ce" }} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Tendencia({
  serie,
  ocultas = [],
}: {
  serie: { fecha: string; visitas: number; visitantes: number; leads: number }[];
  ocultas?: string[];
}) {
  if (!serie.some((s) => s.visitas > 0 || s.leads > 0)) return <Vacio />;
  const datos = serie.map((s) => ({ ...s, dia: s.fecha.slice(5).replace("-", "/") }));
  return (
    <div style={{ height: 270 }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={datos} margin={{ left: -18, right: 0, top: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="gVis" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.45} />
              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
          <XAxis dataKey="dia" minTickGap={24} {...EJE} />
          <YAxis yAxisId="a" allowDecimals={false} {...EJE} />
          <YAxis yAxisId="b" orientation="right" allowDecimals={false} {...EJE} />
          <Tooltip {...TT} />
          <Legend iconType="circle" wrapperStyle={{ fontSize: 11, color: "#c4c8ce" }} />
          <Area
            yAxisId="a"
            type="monotone"
            dataKey="visitas"
            hide={ocultas.includes("visitas")}
            name="Páginas vistas"
            stroke="#22d3ee"
            fill="url(#gVis)"
            strokeWidth={2}
          />
          <Line
            yAxisId="a"
            type="monotone"
            dataKey="visitantes"
            hide={ocultas.includes("visitantes")}
            name="Visitantes únicos"
            stroke="#e879f9"
            strokeWidth={2}
            dot={false}
          />
          <Bar
            yAxisId="b"
            dataKey="leads"
            hide={ocultas.includes("leads")}
            name="Posibles clientes"
            fill="#22c55e"
            radius={[4, 4, 0, 0]}
            barSize={10}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
