import { enlaceWhatsapp } from "./telefono";
import { textoFechaYmd } from "./fechas";
import { formatoCOP, presupuestoDe, tarifaDe } from "./presupuesto";

/** Datos del evento tal como llegan del formulario o de la base de datos. */
export interface DatosEvento {
  nombre: string;
  empresa?: string | null;
  whatsapp: string;
  tipo: string;
  pais: string;
  departamento: string;
  ciudad: string;
  lugar: string;
  direccion: string;
  /** YYYY-MM-DD */
  fecha: string;
  hora: string;
  duracion: string;
}

const dato = (t: string | null | undefined): string => (t && t.trim() ? t.trim() : "No indicado");

/** Mensaje de WhatsApp para JP con una solicitud de contratación. */
export function construirMensajeContrato(d: DatosEvento): string {
  const tarifa = tarifaDe(d.tipo);
  const p = presupuestoDe(d.tipo, d.duracion);
  return (
    "🎧 NUEVA SOLICITUD DE CONTRATACIÓN · JP WISLEYS\n\n" +
    `CLIENTE\nNombre: ${d.nombre.trim()}\nEmpresa: ${dato(d.empresa)}\nWhatsApp: ${d.whatsapp.trim()}\nResponder: ${enlaceWhatsapp(d.whatsapp)}\n\n` +
    `EVENTO\nTipo: ${d.tipo}\nPaís: ${d.pais}\nDepartamento: ${d.departamento.trim()}\nCiudad: ${d.ciudad.trim()}\nLugar: ${d.lugar.trim()}\nDirección: ${d.direccion.trim()}\n\n` +
    `FECHA Y HORARIO\nFecha: ${textoFechaYmd(d.fecha)}\nHora: ${d.hora}\nDuración: ${d.duracion}\n\n` +
    `PRESUPUESTO\nTarifa aplicada: ${tarifa?.nombre ?? "Por propuesta"}\nPresupuesto estimado: ${p ? formatoCOP(p.total) : "Se cotiza con JP"}\nAnticipo (50%): ${p ? formatoCOP(p.anticipo) : "Por definir"}\n\n` +
    "ESTADO: PENDIENTE DE CONFIRMACIÓN."
  );
}

/** Aviso administrativo por WhatsApp para un nuevo lead de la sección de contacto. */
export function construirMensajeContacto(d: {
  nombre: string;
  whatsapp: string;
  fecha: string;
}): string {
  return (
    "✨ NUEVO CONTACTO · JP WISLEYS\n\n" +
    `Nombre: ${d.nombre.trim()}\nWhatsApp: ${d.whatsapp.trim()}\nResponder: ${enlaceWhatsapp(d.whatsapp)}\n` +
    `Fecha de registro: ${new Intl.DateTimeFormat("es-CO", { timeZone: "America/Bogota", dateStyle: "medium", timeStyle: "short" }).format(new Date(d.fecha))}\n\n` +
    "Estado: NUEVO LEAD PENDIENTE DE CONTACTO."
  );
}
