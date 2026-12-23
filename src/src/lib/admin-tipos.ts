export const ESTADOS_MENSAJE = [
  "nuevo",
  "contactado",
  "leido",
  "respondido",
  "confirmado",
  "descartado",
  "archivado",
] as const;
export const ESTADOS_PROPUESTA = [
  "nuevo",
  "contactado",
  "cotizado",
  "confirmado",
  "perdido",
  "descartado",
] as const;
export type EstadoMensaje = (typeof ESTADOS_MENSAJE)[number];
export type EstadoPropuesta = (typeof ESTADOS_PROPUESTA)[number];
export type TipoLead = "mensajes" | "propuestas";

export interface MensajeAdmin {
  id: string;
  nombre: string;
  whatsapp: string;
  correo: string;
  mensaje: string;
  estado: string;
  notas: string;
  fecha: string;
  fuente: string;
}
export interface PropuestaAdmin {
  id: string;
  nombre: string;
  empresa: string;
  whatsapp: string;
  correo: string;
  tipo: string;
  pais: string;
  departamento: string;
  ciudad: string;
  lugar: string;
  direccion: string;
  fechaEvento: string;
  hora: string;
  duracion: string;
  asistentes: string;
  observaciones: string;
  estado: string;
  notas: string;
  monto: number | null;
  presupuesto: number | null;
  tarifa: string;
  fecha: string;
  fuente: string;
}
export interface ClienteAdmin {
  id: string;
  nombre: string;
  empresa: string;
  whatsapp: string;
  correo: string;
  ciudad: string;
  propuestas: number;
  mensajes: number;
  confirmadas: number;
  montoConfirmado: number;
  ultimaActividad: string;
  estado: string;
  fuente: string;
}
export interface NotificacionAdmin {
  id: string;
  tipo: string;
  titulo: string;
  detalle: string;
  leida: boolean;
  fecha: string;
}

export type TipoClienteCRM =
  | "empresario"
  | "discoteca"
  | "promotor"
  | "organizador"
  | "empresa"
  | "particular"
  | "artista"
  | "otro";
export type FuenteClienteCRM =
  | "pagina_web"
  | "instagram"
  | "whatsapp"
  | "tiktok"
  | "facebook"
  | "referido"
  | "amistad"
  | "contacto_personal"
  | "empresario"
  | "cliente_anterior"
  | "llamada"
  | "presencial"
  | "otro";
export type EstadoClienteCRM =
  | "nuevo_contacto"
  | "cliente_potencial"
  | "en_negociacion"
  | "contratacion_confirmada"
  | "anticipo_pendiente"
  | "anticipo_recibido"
  | "evento_realizado"
  | "pago_pendiente"
  | "cliente_cancelado"
  | "cliente_recurrente";
export interface ClienteCRM {
  id: string;
  nombre: string;
  empresa: string;
  telefono: string;
  whatsapp: string;
  correo: string;
  ciudad: string;
  pais: string;
  tipo: TipoClienteCRM;
  registro: "manual" | "web";
  fuente: FuenteClienteCRM;
  fuentePersonalizada: string;
  estado: EstadoClienteCRM;
  notas: string;
  ultimaActividad: string;
  fecha: string;
  persistente: true;
}
export interface ClienteCRMInput {
  full_name: string;
  company?: string | undefined;
  phone?: string | undefined;
  whatsapp?: string | undefined;
  email?: string | undefined;
  city?: string | undefined;
  country?: string | undefined;
  client_type: TipoClienteCRM;
  source: FuenteClienteCRM;
  custom_source?: string | undefined;
  status: EstadoClienteCRM;
  notes?: string | undefined;
}
