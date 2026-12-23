import {
  AudioLines,
  Bell,
  BriefcaseBusiness,
  ChartColumn,
  Contact,
  FileDown,
  FileText,
  LayoutDashboard,
  MessagesSquare,
  Rocket,
  Send,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type Tab =
  | "resumen"
  | "audiencia"
  | "propuestas"
  | "mensajes"
  | "crm"
  | "contactos"
  | "comercial"
  | "finanzas"
  | "contenido"
  | "crecimiento"
  | "reportes"
  | "notificaciones"
  | "musica";

export interface Modulo {
  id: Tab;
  nombre: string;
  icono: LucideIcon;
  /** Color de neón del módulo: tiñe el fondo, los iconos y los estados activos. */
  color: string;
  descripcion: string;
  ayuda: string;
}

export const MODULOS: Modulo[] = [
  {
    id: "resumen",
    nombre: "Resumen",
    icono: LayoutDashboard,
    color: "#22d3ee",
    descripcion:
      "Vista general del negocio: lo pendiente, el tráfico de la web y los posibles clientes.",
    ayuda:
      "Gira la rueda para cambiar el periodo y toca una tarjeta superior para ir a lo que falta por atender.",
  },
  {
    id: "audiencia",
    nombre: "Audiencia",
    icono: ChartColumn,
    color: "#a78bfa",
    descripcion: "De dónde llega tu público, qué explora y qué contenido le interesa.",
    ayuda: "Cambia de vista con el selector y ajusta el periodo con la rueda.",
  },
  {
    id: "propuestas",
    nombre: "Propuestas",
    icono: Send,
    color: "#ff8a34",
    descripcion: "Solicitudes de contratación enviadas desde la web, ordenadas por etapa.",
    ayuda:
      "Toca una ficha para ver los datos, responder, cambiar el estado y guardar el valor cotizado.",
  },
  {
    id: "mensajes",
    nombre: "Mensajes",
    icono: MessagesSquare,
    color: "#2dd4bf",
    descripcion: "Personas que dejaron sus datos desde el formulario de contacto.",
    ayuda: "Selecciona un mensaje para responder y guardar su estado.",
  },
  {
    id: "crm",
    nombre: "Clientes (CRM)",
    icono: Users,
    color: "#60a5fa",
    descripcion: "Fichas permanentes de clientes, con notas e historial.",
    ayuda: "Busca en el directorio o registra un cliente nuevo.",
  },
  {
    id: "comercial",
    nombre: "Contratación",
    icono: BriefcaseBusiness,
    color: "#f472b6",
    descripcion: "Agenda, expedientes, contratos y cambios de fecha.",
    ayuda: "Usa el selector para pasar entre agenda, expedientes y devoluciones.",
  },
  {
    id: "finanzas",
    nombre: "Finanzas",
    icono: Wallet,
    color: "#4ade80",
    descripcion: "Dinero recibido, gastos y reembolsos.",
    ayuda: "Los movimientos no se borran: para corregir, registra un ajuste.",
  },
  {
    id: "contenido",
    nombre: "Contenido web",
    icono: FileText,
    color: "#fb6371",
    descripcion: "Textos, redes, servicios, tarifas y rider.",
    ayuda: "Elige el tipo de registro, completa el formulario y guarda.",
  },
  {
    id: "crecimiento",
    nombre: "Crecimiento",
    icono: Rocket,
    color: "#e879f9",
    descripcion: "Metas, métricas y lanzamientos.",
    ayuda: "Registra tus cifras para seguir el avance.",
  },
  {
    id: "reportes",
    nombre: "Reportes",
    icono: FileDown,
    color: "#38bdf8",
    descripcion: "Exporta los datos operativos y financieros.",
    ayuda: "Filtra por fechas y descarga en CSV o imprime a PDF.",
  },
  {
    id: "contactos",
    nombre: "Contactos web",
    icono: Contact,
    color: "#818cf8",
    descripcion: "Contactos reunidos a partir de mensajes y propuestas.",
    ayuda: "Busca por nombre, ciudad o teléfono.",
  },
  {
    id: "notificaciones",
    nombre: "Notificaciones",
    icono: Bell,
    color: "#fbbf24",
    descripcion: "Avisos de mensajes y propuestas nuevas.",
    ayuda: "Toca un aviso para marcarlo como leído y abrirlo.",
  },
  {
    id: "musica",
    nombre: "Music Manager",
    icono: AudioLines,
    color: "#67e8f9",
    descripcion: "Administración de JP WISLEYS MULTIMEDIA STORE.",
    ayuda: "Gestiona el catálogo musical, los archivos y los accesos cuando la infraestructura de tienda esté conectada.",
  },
];

/** Accesos fijos de la barra inferior en el teléfono. */
export const MODULOS_MOVIL: Tab[] = ["resumen", "propuestas", "mensajes", "finanzas"];
