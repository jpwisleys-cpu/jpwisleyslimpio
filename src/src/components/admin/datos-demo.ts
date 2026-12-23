/* eslint-disable @typescript-eslint/no-explicit-any -- filas de ejemplo con la forma de admin_control_records */
// Datos FICTICIOS para la vista de demostración del administrador (/admin-demo).
// No se leen ni se escriben en la base de datos: sirven solo para ver la interfaz completa.
import { QueryClient } from "@tanstack/react-query";
import {
  construirAnalitica,
  type EventoFila,
  type LeadFila,
  type VisitaFila,
} from "@/lib/analitica";
import type {
  ClienteAdmin,
  ClienteCRM,
  MensajeAdmin,
  NotificacionAdmin,
  PropuestaAdmin,
} from "@/lib/admin-tipos";

// Generador pseudoaleatorio con semilla: los números de ejemplo son siempre los mismos.
function rng(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
const elegir = <T>(r: () => number, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)]!;
const hace = (dias: number, horas = 0) =>
  new Date(Date.now() - dias * 86400000 - horas * 3600000).toISOString();
let contador = 0;
const uuid = () => {
  contador++;
  const h = contador.toString(16).padStart(12, "0");
  return `00000000-0000-4000-8000-${h}`;
};

const FUENTES_PESO = [
  "instagram",
  "instagram",
  "instagram",
  "instagram",
  "tiktok",
  "tiktok",
  "whatsapp",
  "whatsapp",
  "facebook",
  "youtube",
  "soundcloud",
  "buscador",
  "directo",
  "directo",
  "directo",
  "linktree",
] as const;
const CIUDADES = [
  "Bogotá",
  "Bogotá",
  "Bogotá",
  "Medellín",
  "Cali",
  "Chía",
  "Zipaquirá",
  "Cartagena",
];
const NOMBRES = [
  "Camila Rojas",
  "Andrés Gómez",
  "Discoteca Latitud 4",
  "Laura Pineda",
  "Juan Sebastián Mora",
  "Eventos Altavista SAS",
  "Valentina Cruz",
  "Santiago Ortiz",
  "Bar La Terraza",
  "Daniela Herrera",
  "Producciones Sonora",
  "Felipe Castaño",
  "Mariana Silva",
  "Club Nébula",
  "Esteban Quintero",
];
const TIPOS = [
  "Discoteca / Bar",
  "Evento privado / Cumpleaños",
  "Evento empresarial / Comunitario",
  "Cundinamarca",
  "Nacional",
  "Festival",
] as const;
const ESTADOS_PROP = [
  "nuevo",
  "nuevo",
  "contactado",
  "cotizado",
  "confirmado",
  "confirmado",
  "perdido",
];
const ESTADOS_MSG = ["nuevo", "nuevo", "leido", "respondido", "contactado", "archivado"];

function filasAnaliticas(dias: number) {
  const r = rng(7 + dias);
  const visitas: VisitaFila[] = [];
  const eventos: EventoFila[] = [];
  const n = Math.round(dias * 38);
  const visitantes = Array.from({ length: Math.round(n * 0.62) }, (_, i) => `v-demo-${dias}-${i}`);
  const fuentePorVisitante: Record<string, string> = {};
  for (let i = 0; i < n; i++) {
    const vid = elegir(r, visitantes);
    const fuente = fuentePorVisitante[vid] ?? elegir(r, FUENTES_PESO);
    fuentePorVisitante[vid] = fuente;
    const movil = r() < 0.78;
    const creado = hace(r() * dias, r() * 24);
    visitas.push({
      visitor_id: vid,
      session_id: `s-${vid}-${Math.floor(r() * 3)}`,
      path: "/",
      referrer_host: fuente === "directo" ? null : `${fuente}.com`,
      source: fuente,
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      device: movil ? "mobile" : "desktop",
      browser: elegir(r, ["Chrome", "Safari", "Instagram", "Firefox"]),
      os: movil ? elegir(r, ["Android", "iOS"]) : elegir(r, ["Windows", "macOS"]),
      country: r() < 0.92 ? "CO" : elegir(r, ["US", "ES", "MX"]),
      city: elegir(r, CIUDADES),
      created_at: creado,
    });
    const ev = (event: string, label: string | null) =>
      eventos.push({ visitor_id: vid, event, label, path: "/", created_at: creado });
    ev("section_view", elegir(r, ["inicio", "generos", "tarifas", "rider", "contacto", "redes"]));
    if (r() < 0.55) ev("scroll_depth", elegir(r, ["25%", "50%", "75%", "90%"]));
    if (r() < 0.22)
      ev("soundcloud_play", elegir(r, ["Set Afro House", "Set Guaracha", "Set Urbano"]));
    if (r() < 0.12) ev("click_whatsapp", null);
    if (r() < 0.09) ev("click_contratar", null);
    if (r() < 0.14) ev("click_red", elegir(r, ["instagram", "youtube", "soundcloud", "facebook"]));
  }
  const nMsg = Math.max(2, Math.round(dias * 0.35));
  const nProp = Math.max(2, Math.round(dias * 0.22));
  const lead = (i: number, tipo: boolean): LeadFila => ({
    id: uuid(),
    created_at: hace(r() * dias, r() * 24),
    visitor_id: visitantes[i % visitantes.length]!,
    status: elegir(r, tipo ? ESTADOS_PROP : ESTADOS_MSG),
    ...(tipo ? { event_type: elegir(r, TIPOS), city: elegir(r, CIUDADES) } : {}),
  });
  return {
    visitas,
    eventos,
    mensajes: Array.from({ length: nMsg }, (_, i) => lead(i * 3, false)),
    propuestas: Array.from({ length: nProp }, (_, i) => lead(i * 5 + 1, true)),
    fuentePorVisitante,
  };
}

function analiticaDemo(dias: number) {
  const f = filasAnaliticas(dias);
  return construirAnalitica({
    dias,
    desdeIso: new Date(Date.now() - dias * 86400000).toISOString(),
    ...f,
    previo: {
      visitas: Math.round(f.visitas.length * 0.82),
      visitantes: Math.round(new Set(f.visitas.map((v) => v.visitor_id)).size * 0.85),
    },
  });
}

function propuestasDemo(): PropuestaAdmin[] {
  const r = rng(21);
  return Array.from({ length: 14 }, (_, i) => {
    const tipo = TIPOS[i % TIPOS.length]!;
    const estado = ESTADOS_PROP[i % ESTADOS_PROP.length]!;
    const presupuesto = [1200000, 1800000, 2500000, 3200000, 4500000][i % 5]!;
    return {
      id: uuid(),
      nombre: NOMBRES[i % NOMBRES.length]!,
      empresa: i % 3 === 0 ? "Eventos Demo SAS" : "",
      whatsapp: `+57 3${10 + (i % 9)} ${100 + i * 7} ${1000 + i * 13}`,
      correo: "",
      tipo,
      pais: "Colombia",
      departamento: i % 4 === 0 ? "Cundinamarca" : "Bogotá D.C.",
      ciudad: elegir(r, CIUDADES),
      lugar: elegir(r, ["Club Nébula", "Finca La Aurora", "Salón Andino", "Terraza 72"]),
      direccion: "Calle 00 # 00-00 (ejemplo)",
      fechaEvento: hace(-(5 + i * 6)).slice(0, 10),
      hora: elegir(r, ["20:00", "21:00", "22:00"]),
      duracion: elegir(r, ["2 horas", "3 horas", "4 horas"]),
      asistentes: "",
      observaciones: "",
      estado,
      notas: i % 2 ? "Cliente pide demo de repertorio." : "",
      monto: estado === "confirmado" || estado === "cotizado" ? presupuesto : null,
      presupuesto,
      tarifa: tipo,
      fecha: hace(i * 2.3, 3),
      fuente: elegir(r, FUENTES_PESO),
    };
  });
}

function mensajesDemo(): MensajeAdmin[] {
  const r = rng(33);
  return Array.from({ length: 12 }, (_, i) => ({
    id: uuid(),
    nombre: NOMBRES[(i + 4) % NOMBRES.length]!,
    whatsapp: `+57 3${12 + (i % 7)} ${200 + i * 11} ${2000 + i * 17}`,
    correo: "",
    mensaje: "",
    estado: ESTADOS_MSG[i % ESTADOS_MSG.length]!,
    notas: "",
    fecha: hace(i * 1.7, 2),
    fuente: elegir(r, FUENTES_PESO),
  }));
}

function clientesDemo(props: PropuestaAdmin[]): ClienteAdmin[] {
  return props.slice(0, 10).map((p, i) => ({
    id: `t:${i}`,
    nombre: p.nombre,
    empresa: p.empresa,
    whatsapp: p.whatsapp,
    correo: p.correo,
    ciudad: p.ciudad,
    propuestas: 1 + (i % 3),
    mensajes: i % 2,
    confirmadas: p.estado === "confirmado" ? 1 : 0,
    montoConfirmado: p.estado === "confirmado" ? (p.monto ?? 0) : 0,
    ultimaActividad: p.fecha,
    estado: p.estado,
    fuente: p.fuente,
  }));
}

function crmDemo(): ClienteCRM[] {
  const estados = [
    "nuevo_contacto",
    "cliente_potencial",
    "en_negociacion",
    "contratacion_confirmada",
    "anticipo_pendiente",
    "anticipo_recibido",
    "evento_realizado",
    "pago_pendiente",
    "cliente_recurrente",
    "cliente_cancelado",
  ] as const;
  const tipos = [
    "discoteca",
    "empresario",
    "promotor",
    "particular",
    "organizador",
    "empresa",
  ] as const;
  const fuentes = [
    "pagina_web",
    "instagram",
    "referido",
    "whatsapp",
    "cliente_anterior",
    "tiktok",
  ] as const;
  return Array.from({ length: 12 }, (_, i) => ({
    id: `00000000-0000-4000-9000-${String(i).padStart(12, "0")}`,
    nombre: NOMBRES[i % NOMBRES.length]!,
    empresa: i % 2 ? "Demo Producciones" : "",
    telefono: "",
    whatsapp: `+57 31${i} 555 ${1000 + i}`,
    correo: i % 3 ? "" : `cliente${i}@ejemplo.com`,
    ciudad: CIUDADES[i % CIUDADES.length]!,
    pais: "Colombia",
    tipo: tipos[i % tipos.length]!,
    registro: i % 3 === 0 ? "manual" : "web",
    fuente: fuentes[i % fuentes.length]!,
    fuentePersonalizada: "",
    estado: estados[i % estados.length]!,
    notas: "Cliente de ejemplo.",
    ultimaActividad: hace(i * 3),
    fecha: hace(i * 5 + 4),
    persistente: true,
  }));
}

function notificacionesDemo(): { items: NotificacionAdmin[]; sinLeer: number } {
  const items: NotificacionAdmin[] = [
    {
      id: uuid(),
      tipo: "propuesta",
      titulo: "Nueva propuesta de contratación: Festival",
      detalle: "Productora Sonora · Medellín",
      leida: false,
      fecha: hace(0, 1),
    },
    {
      id: uuid(),
      tipo: "mensaje",
      titulo: "Nuevo contacto de Camila Rojas",
      detalle: "+57 310 555 1234",
      leida: false,
      fecha: hace(0, 5),
    },
    {
      id: uuid(),
      tipo: "propuesta",
      titulo: "Nueva propuesta de contratación: Discoteca / Bar",
      detalle: "Club Nébula · Bogotá",
      leida: false,
      fecha: hace(1, 2),
    },
    {
      id: uuid(),
      tipo: "mensaje",
      titulo: "Nuevo contacto de Andrés Gómez",
      detalle: "+57 311 555 9876",
      leida: true,
      fecha: hace(2),
    },
    {
      id: uuid(),
      tipo: "sistema",
      titulo: "Vista de demostración",
      detalle: "Estas notificaciones son de ejemplo.",
      leida: true,
      fecha: hace(3),
    },
  ];
  return { items, sinLeer: items.filter((n) => !n.leida).length };
}

function registro(resource: string, title: string, extra: Record<string, unknown> = {}) {
  return {
    id: uuid(),
    resource,
    title,
    status: "active",
    client_id: null,
    related_id: null,
    event_date: null,
    amount: null,
    currency: "COP",
    version: 1,
    booking_status: null,
    event_status: null,
    financial_status: null,
    original_event_date: null,
    accepted_snapshot: null,
    accepted_at: null,
    cancellation_responsible: null,
    resolution: null,
    reschedule_count: 0,
    is_public: false,
    sort_order: 0,
    payload: {},
    created_at: hace(10),
    updated_at: hace(2),
    archived_at: null,
    ...extra,
  } as any;
}

function controlDemo(): Record<string, any[]> {
  const bookings = [
    registro("booking", "Cumpleaños 30 · Camila Rojas", {
      status: "active",
      event_date: hace(-12),
      amount: 2500000,
      booking_status: "confirmed",
      event_status: "scheduled",
      financial_status: "deposit_received",
      payload: {
        bookingStatus: "confirmed",
        eventStatus: "scheduled",
        financialStatus: "deposit_received",
      },
    }),
    registro("booking", "Club Nébula · Viernes de house", {
      status: "active",
      event_date: hace(-20),
      amount: 1800000,
      booking_status: "negotiating",
      event_status: "scheduled",
      financial_status: "deposit_pending",
      payload: {
        bookingStatus: "negotiating",
        eventStatus: "scheduled",
        financialStatus: "deposit_pending",
      },
    }),
    registro("booking", "Festival Altavista", {
      status: "cancelled",
      event_date: hace(-30),
      amount: 4500000,
      booking_status: "cancelled",
      event_status: "cancelled",
      financial_status: "resolution_pending",
      cancellation_responsible: "external",
      payload: { bookingStatus: "cancelled" },
    }),
  ];
  return {
    site_content: [
      registro("site_content", "Biografía principal", {
        is_public: true,
        payload: { description: "Texto de la biografía de JP Wisleys (ejemplo)." },
      }),
    ],
    social_link: [
      registro("social_link", "Instagram", {
        is_public: true,
        sort_order: 1,
        payload: { url: "https://www.instagram.com/jpwisleys.dj" },
      }),
      registro("social_link", "YouTube", {
        is_public: true,
        sort_order: 2,
        payload: { url: "https://www.youtube.com/@JpWisleys" },
      }),
    ],
    service: [
      registro("service", "Sets para discoteca y bares", { is_public: true }),
      registro("service", "Eventos privados y corporativos", { is_public: true }),
    ],
    tariff: [
      registro("tariff", "Eventos privados", { amount: 1500000, is_public: true, version: 2 }),
      registro("tariff", "Discoteca / Bar", { amount: 1200000, is_public: true }),
    ],
    rider_item: [
      registro("rider_item", "Controlador Pioneer DDJ-FLX4", { is_public: true }),
      registro("rider_item", "Sistema de sonido profesional"),
    ],
    contract_template: [registro("contract_template", "Contrato de presentación en vivo")],
    contract: [
      registro("contract", "Contrato · Cumpleaños 30", {
        status: "accepted",
        amount: 2500000,
        accepted_at: hace(8),
        accepted_snapshot: { title: "Contrato · Cumpleaños 30" },
      }),
    ],
    booking: bookings,
    event: [
      registro("event", "Cumpleaños 30 · Camila Rojas", {
        status: "scheduled",
        event_date: hace(-12),
        related_id: bookings[0].id,
        event_status: "scheduled",
      }),
      registro("event", "Club Nébula · Viernes de house", {
        status: "scheduled",
        event_date: hace(-20),
        related_id: bookings[1].id,
        event_status: "scheduled",
      }),
      registro("event", "Matrimonio Quintero", {
        status: "completed",
        event_date: hace(9),
        event_status: "completed",
      }),
    ],
    incident: [
      registro("incident", "Cancelación: Festival Altavista", {
        status: "resolved",
        related_id: bookings[2].id,
        cancellation_responsible: "external",
        amount: 900000,
      }),
    ],
    artist_goal: [
      registro("artist_goal", "10.000 seguidores en Instagram", {
        payload: { description: "Meta del primer trimestre 2027." },
      }),
    ],
    growth_metric: [
      registro("growth_metric", "Seguidores Instagram", {
        amount: 6800,
        payload: { description: "Dato de ejemplo." },
      }),
    ],
    music_release: [
      registro("music_release", "Nuevo set · Afro House Vol. 3", { event_date: hace(-15) }),
    ],
    report_note: [registro("report_note", "Cierre de mes · notas de gestión")],
  };
}

function movimientosDemo(bookings: any[]): any[] {
  const mov = (
    i: number,
    movement_type: string,
    amount: number,
    booking: any | null,
    notes: string,
  ) => ({
    id: uuid(),
    booking_id: booking?.id ?? null,
    client_id: null,
    movement_type,
    amount,
    currency: "COP",
    occurred_at: hace(i * 2),
    reference: `REF-${1000 + i}`,
    evidence_url: null,
    notes,
    created_at: hace(i * 2),
  });
  return [
    mov(1, "deposit_received", 1250000, bookings[0], "Anticipo 50%"),
    mov(2, "balance_received", 1250000, bookings[0], "Saldo del evento"),
    mov(3, "deposit_received", 900000, bookings[1], "Anticipo"),
    mov(4, "expense", 180000, null, "Transporte y equipo"),
    mov(5, "deposit_received", 2250000, bookings[2], "Anticipo festival"),
    mov(6, "refund_due", 900000, bookings[2], "Obligación por cancelación"),
  ];
}

/** Crea un QueryClient con todo el panel precargado y sin conexión a servidor. */
export function crearClienteDemo(): QueryClient {
  const qc = new QueryClient({
    defaultOptions: {
      queries: { staleTime: Infinity, gcTime: Infinity, retry: false, refetchOnWindowFocus: false },
    },
  });
  for (const d of [7, 30, 90, 365]) qc.setQueryData(["admin", "analitica", d], analiticaDemo(d));
  const props = propuestasDemo();
  qc.setQueryData(["admin", "lista", "propuestas"], { tipo: "propuestas", items: props });
  qc.setQueryData(["admin", "lista", "mensajes"], { tipo: "mensajes", items: mensajesDemo() });
  qc.setQueryData(["admin", "clientes"], clientesDemo(props));
  qc.setQueryData(["admin", "notifs"], notificacionesDemo());
  qc.setQueryData(["admin", "crm", "clientes"], crmDemo());
  const control = controlDemo();
  for (const [recurso, filas] of Object.entries(control))
    qc.setQueryData(["admin", "control", recurso], filas);
  qc.setQueryData(["admin", "money"], movimientosDemo(control["booking"]!));
  return qc;
}
