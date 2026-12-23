import { nombreFuente } from "./fuentes";

export interface VisitaFila {
  visitor_id: string;
  session_id: string;
  path: string;
  referrer_host: string | null;
  source: string;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  created_at: string;
}
export interface EventoFila {
  visitor_id: string;
  event: string;
  label: string | null;
  path?: string | null;
  created_at: string;
}
export interface LeadFila {
  id: string;
  created_at: string;
  visitor_id: string | null;
  status: string;
  event_type?: string;
  city?: string;
}

const BOG = 5 * 3600 * 1000; // Bogotá = UTC-5, sin horario de verano
const aBogota = (iso: string) => new Date(new Date(iso).getTime() - BOG);
const dia = (iso: string) => aBogota(iso).toISOString().slice(0, 10);

type Par = { nombre: string; valor: number; color?: string };
function contar<T>(items: T[], clave: (t: T) => string | null | undefined, tope = 10): Par[] {
  const m = new Map<string, number>();
  for (const i of items) {
    const k = clave(i);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()]
    .map(([nombre, valor]) => ({ nombre, valor }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, tope);
}

const NOMBRE_EVENTO: Record<string, string> = {
  click_whatsapp: "WhatsApp",
  click_contratar: "Botón Contratar",
  click_correo: "Correo",
  click_telefono: "Teléfono",
};
const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function construirAnalitica(a: {
  dias: number;
  desdeIso: string;
  visitas: VisitaFila[];
  eventos: EventoFila[];
  mensajes: LeadFila[];
  propuestas: LeadFila[];
  fuentePorVisitante: Record<string, string>;
  previo: { visitas: number; visitantes: number };
}) {
  const { visitas, eventos, mensajes, propuestas } = a;
  const visitantes = new Set(visitas.map((v) => v.visitor_id));
  const sesiones = new Set(visitas.map((v) => v.session_id));
  const leads = [...mensajes, ...propuestas];
  const fuenteLead = (l: LeadFila) =>
    l.visitor_id ? (a.fuentePorVisitante[l.visitor_id] ?? "directo") : "sin-dato";
  const interesados = new Set(
    eventos.filter((e) => e.event.startsWith("click_")).map((e) => e.visitor_id),
  );
  const clics = (e: string) => eventos.filter((x) => x.event === e).length;

  // Serie diaria completa (incluye días sin visitas)
  const base = new Date(`${dia(a.desdeIso)}T00:00:00Z`).getTime();
  const serie = Array.from({ length: a.dias + 1 }, (_, i) => {
    const f = new Date(base + i * 86400000).toISOString().slice(0, 10);
    return { fecha: f, visitas: 0, visitantes: 0, leads: 0, _v: new Set<string>() };
  });
  const idx = new Map(serie.map((s, i) => [s.fecha, i]));
  for (const v of visitas) {
    const s = serie[idx.get(dia(v.created_at)) ?? -1];
    if (s) {
      s.visitas++;
      s._v.add(v.visitor_id);
    }
  }
  for (const l of leads) {
    const s = serie[idx.get(dia(l.created_at)) ?? -1];
    if (s) s.leads++;
  }
  const serieFinal = serie.map(({ _v, ...s }) => ({ ...s, visitantes: _v.size }));

  // Fuentes (visitas, visitantes únicos, leads, conversión)
  const claves = new Set<string>([...visitas.map((v) => v.source), ...leads.map(fuenteLead)]);
  const fuentes = [...claves]
    .map((clave) => {
      const vs = visitas.filter((v) => v.source === clave);
      const u = new Set(vs.map((v) => v.visitor_id)).size;
      const l = leads.filter((x) => fuenteLead(x) === clave).length;
      return {
        clave,
        nombre: clave === "sin-dato" ? "Sin dato (registros anteriores)" : nombreFuente(clave),
        visitas: vs.length,
        visitantes: u,
        leads: l,
        conversion: u ? Math.round((l / u) * 1000) / 10 : 0,
      };
    })
    .sort((x, y) => y.visitas - x.visitas || y.leads - x.leads);

  const horas = Array.from({ length: 24 }, (_, h) => ({
    nombre: `${String(h).padStart(2, "0")}h`,
    valor: 0,
  }));
  const semana = DIAS.map((nombre) => ({ nombre, valor: 0 }));
  for (const v of visitas) {
    const d = aBogota(v.created_at);
    horas[d.getUTCHours()]!.valor++;
    semana[d.getUTCDay()]!.valor++;
  }

  const clicsTipo = contar(
    eventos.filter((e) => e.event.startsWith("click_") || e.event === "outbound_click"),
    (e) =>
      e.event === "click_red"
        ? `Red: ${nombreFuente(e.label ?? "")}`
        : e.event === "click_cta"
          ? e.label || "Botón / CTA"
          : e.event === "outbound_click"
            ? `Enlace externo: ${e.label ?? "otro"}`
            : (NOMBRE_EVENTO[e.event] ?? e.event),
    15,
  );
  const seccionesVistas = contar(
    eventos.filter((e) => e.event === "section_view"),
    (e) => e.label || e.path || "Sección",
    15,
  );
  const reproducciones = contar(
    eventos.filter((e) => e.event === "soundcloud_play"),
    (e) => e.label || "SoundCloud",
    12,
  );
  const profundidad = contar(
    eventos.filter((e) => e.event === "scroll_depth"),
    (e) => e.label || "Sin dato",
    4,
  );

  return {
    dias: a.dias,
    kpis: {
      visitas: visitas.length,
      visitantes: visitantes.size,
      sesiones: sesiones.size,
      mensajes: mensajes.length,
      propuestas: propuestas.length,
      leads: leads.length,
      conversion: visitantes.size ? Math.round((leads.length / visitantes.size) * 1000) / 10 : 0,
      clicsWhatsapp: clics("click_whatsapp"),
      clicsContratar: clics("click_contratar"),
      reproducciones: eventos.filter((e) => e.event === "soundcloud_play").length,
      seccionesVistas: eventos.filter((e) => e.event === "section_view").length,
      clicsAccion: eventos.filter(
        (e) => e.event.startsWith("click_") || e.event === "outbound_click",
      ).length,
      visitasPrevio: a.previo.visitas,
      visitantesPrevio: a.previo.visitantes,
    },
    serie: serieFinal,
    fuentes,
    embudo: [
      { nombre: "Visitantes", valor: visitantes.size },
      { nombre: "Mostraron interés (clics)", valor: interesados.size },
      { nombre: "Dejaron sus datos", valor: leads.length },
    ],
    referidores: contar(visitas, (v) => v.referrer_host, 10),
    campanas: contar(
      visitas,
      (v) =>
        v.utm_campaign || v.utm_source
          ? `${v.utm_source ?? "—"} / ${v.utm_medium ?? "—"} / ${v.utm_campaign ?? "—"}`
          : null,
      10,
    ),
    dispositivos: contar(visitas, (v) =>
      v.device === "mobile"
        ? "Móvil"
        : v.device === "tablet"
          ? "Tableta"
          : v.device
            ? "Escritorio"
            : null,
    ),
    navegadores: contar(visitas, (v) => v.browser, 8),
    sistemas: contar(visitas, (v) => v.os, 8),
    paises: contar(visitas, (v) => v.country, 10),
    ciudades: contar(
      visitas,
      (v) => (v.city ? `${v.city}${v.country ? ` (${v.country})` : ""}` : null),
      10,
    ),
    paginas: contar(visitas, (v) => v.path, 8),
    horas,
    semana,
    clics: clicsTipo,
    seccionesVistas,
    reproducciones,
    profundidad,
    leadsPorFuente: fuentes
      .filter((f) => f.leads > 0)
      .map((f) => ({ nombre: f.nombre, valor: f.leads, color: f.clave })),
    propuestasPorEstado: contar(propuestas, (p) => p.status),
    propuestasPorTipo: contar(propuestas, (p) => p.event_type, 8),
    propuestasPorCiudad: contar(propuestas, (p) => p.city, 8),
  };
}
export type Analitica = ReturnType<typeof construirAnalitica>;
