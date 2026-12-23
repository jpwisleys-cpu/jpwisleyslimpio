/**
 * Etiquetas en español para los valores internos (guardados en inglés en la base de datos).
 * Los valores guardados NO cambian: solo se traduce lo que ve la persona en pantalla.
 */
const ETIQUETAS: Record<string, string> = {
  // Estados generales de un registro
  active: "Activo",
  inactive: "Inactivo",
  draft: "Borrador",
  scheduled: "Programado",
  published: "Publicado",
  pending: "Pendiente",
  confirmed: "Confirmado",
  completed: "Completado",
  accepted: "Aceptado",
  postponed: "Aplazado",
  rescheduled: "Reprogramado",
  cancelled: "Cancelado",
  canceled: "Cancelado",
  archived: "Archivado",
  in_progress: "En curso",
  resolved: "Resuelto",
  resolution_pending: "Resolución pendiente",
  performed: "Realizado",
  finished: "Finalizado",
  // Contratación
  requested: "Solicitud recibida",
  negotiation: "En negociación",
  // Estado financiero
  deposit_pending: "Anticipo pendiente",
  deposit_received: "Anticipo recibido",
  balance_pending: "Saldo pendiente",
  balance_received: "Saldo recibido",
  paid: "Pago completo",
  refund_pending: "Reembolso pendiente",
  refund_due: "Reembolso por pagar",
  refund_paid: "Reembolso pagado",
  refunded: "Reembolso realizado",
  deposit_reschedulable: "Anticipo sujeto a reprogramación",
  deposit_retained: "Anticipo retenido",
  deposit_applied: "Anticipo aplicado a nueva fecha",
  // Responsables
  artist: "JP Wisleys",
  client: "Contratante",
  mutual: "Mutuo acuerdo",
  external: "Causa externa",
  undetermined: "Pendiente de determinar",
  // Incidencias
  cancel: "Cancelar",
  postpone: "Aplazar",
  reschedule: "Reprogramar",
  // Módulos
  site_content: "Contenido web",
  social_link: "Redes sociales",
  service: "Servicios",
  tariff: "Tarifas",
  contract_template: "Plantillas",
  contract: "Contratos",
  booking: "Contrataciones",
  event: "Eventos",
  incident: "Incidencias",
  rider_item: "Rider técnico",
  artist_goal: "Metas",
  growth_metric: "Métricas",
  music_release: "Lanzamientos",
  report_note: "Notas de gestión",
  // Dispositivos y varios
  mobile: "Móvil",
  tablet: "Tableta",
  desktop: "Escritorio",
  direct: "Directo",
  organic: "Orgánico",
  referral: "Referido",
  unknown: "Desconocido",
};

/** Devuelve la etiqueta en español; si el valor ya está en español lo deja con la primera letra en mayúscula. */
export function etiqueta(valor: string | null | undefined): string {
  if (!valor) return "";
  const clave = String(valor).trim().toLowerCase();
  const t = ETIQUETAS[clave];
  if (t) return t;
  const limpio = String(valor).replaceAll("_", " ");
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

const ERRORES_CONOCIDOS: [RegExp, string][] = [
  [/unauthorized/i, "No autorizado: inicia sesión de nuevo."],
  [/failed to fetch|networkerror|load failed/i, "No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo."],
  [/timeout|timed out/i, "La operación tardó demasiado. Inténtalo de nuevo."],
  [/not found/i, "No se encontró la información solicitada."],
  [/forbidden/i, "No tienes permiso para realizar esta acción."],
  [/internal server error|something went wrong/i, "Algo salió mal de nuestro lado. Inténtalo de nuevo."],
];

/** Convierte cualquier error en un mensaje legible en español (incluye errores de validación en JSON). */
export function mensajeError(error: unknown, porDefecto = "No se pudo completar la acción."): string {
  const bruto = error instanceof Error ? error.message : typeof error === "string" ? error : "";
  if (!bruto) return porDefecto;
  const texto = bruto.trim();
  if (texto.startsWith("[") || texto.startsWith("{")) {
    try {
      const datos = JSON.parse(texto);
      const lista = Array.isArray(datos) ? datos : (datos?.issues ?? []);
      const mensajes = lista
        .map((i: { message?: unknown }) => (typeof i?.message === "string" ? i.message : ""))
        .filter(Boolean);
      if (mensajes.length) return mensajes.join(" · ");
    } catch {
      /* no era JSON: se muestra como texto */
    }
  }
  for (const [patron, es] of ERRORES_CONOCIDOS) if (patron.test(texto)) return es;
  return texto;
}

const COLUMNAS: Record<string, string> = {
  id: "Identificador",
  title: "Título",
  status: "Estado",
  event_status: "Estado del evento",
  booking_status: "Estado de la contratación",
  financial_status: "Estado financiero",
  created_at: "Fecha de creación",
  updated_at: "Última actualización",
  occurred_at: "Fecha del movimiento",
  event_date: "Fecha del evento",
  original_date: "Fecha original",
  accepted_at: "Fecha de aceptación",
  amount: "Monto",
  currency: "Moneda",
  movement_type: "Tipo de movimiento",
  full_name: "Nombre completo",
  company: "Empresa",
  phone: "Teléfono",
  whatsapp: "WhatsApp",
  email: "Correo",
  city: "Ciudad",
  country: "País",
  client_type: "Tipo de cliente",
  source: "Origen",
  custom_source: "Origen personalizado",
  notes: "Observaciones",
  detail: "Detalle",
  description: "Descripción",
  responsible: "Responsable",
  resolution: "Resolución",
  reference: "Referencia",
  url: "Enlace",
  resource: "Módulo",
  client_id: "Cliente",
  booking_id: "Contratación",
  event_id: "Evento",
  payload: "Datos adicionales",
  is_public: "Público",
  public: "Público",
  version: "Versión",
};

/** Nombre de columna en español para los informes exportados. */
export function etiquetaColumna(columna: string): string {
  const t = COLUMNAS[columna];
  if (t) return t;
  const limpio = columna.replaceAll("_", " ");
  return limpio.charAt(0).toUpperCase() + limpio.slice(1);
}

/** Traduce solo valores internos conocidos (estados, tipos…); el texto libre no se toca. */
export function valorExportado(valor: unknown): unknown {
  if (typeof valor === "string" && Object.prototype.hasOwnProperty.call(ETIQUETAS, valor)) {
    return ETIQUETAS[valor];
  }
  if (typeof valor === "boolean") return valor ? "Sí" : "No";
  if (valor !== null && typeof valor === "object") return JSON.stringify(valor);
  return valor;
}
