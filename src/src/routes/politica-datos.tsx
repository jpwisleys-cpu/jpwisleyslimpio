import { createFileRoute, Link } from "@tanstack/react-router";
import { WHATSAPP_VISIBLE } from "@/lib/datos-jp";
import { Logo } from "@/components/jp/ui-jp";

const TITULO = "Política de tratamiento de datos | JP WISLEYS";
const DESCRIPCION =
  "Política de tratamiento de datos personales de JP WISLEYS, conforme a la Ley 1581 de 2012.";

export const Route = createFileRoute("/politica-datos")({
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRIPCION },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRIPCION },
    ],
  }),
  component: PoliticaDatos,
});

const SECCIONES_POLITICA: { titulo: string; parrafos: string[] }[] = [
  {
    titulo: "1. Responsable del tratamiento",
    parrafos: [
      "El responsable del tratamiento de tus datos personales es JP WISLEYS (DJ y productor musical), con sede en Bogotá, Colombia.",
      `Puedes contactarnos por WhatsApp al ${WHATSAPP_VISIBLE}.`,
    ],
  },
  {
    titulo: "2. Datos que recolectamos",
    parrafos: [
      "Cuando nos escribes o solicitas una contratación podemos recolectar: nombre, número de WhatsApp, nombre de la empresa u organización (opcional), tipo de evento, ubicación del evento, fecha, hora, duración.",
      "Además medimos la navegación mediante un identificador aleatorio seudónimo: páginas y secciones vistas, botones y enlaces utilizados, profundidad aproximada de desplazamiento e inicios de reproducción de los reproductores SoundCloud. También registramos la fuente o campaña de llegada, tipo de dispositivo, navegador, idioma y, cuando la infraestructura lo facilita, país y ciudad aproximados. No guardamos la dirección IP ni inferimos edad, género u otras características personales. Los datos geográficos son aproximados y agregados; las redes sociales o navegadores pueden ocultar el referente. Si tu navegador tiene activada la opción «No rastrear», no registramos tu visita. El uso de reproductores o servicios de terceros puede estar sujeto a sus propias políticas.",
    ],
  },
  {
    titulo: "3. Finalidades del tratamiento",
    parrafos: [
      "Usamos tus datos de contacto para responder tu solicitud, comunicarnos contigo por WhatsApp, revisar disponibilidad, elaborar cotizaciones y contratos cuando corresponda, y gestionar la relación comercial que nos solicites.",
      "No vendemos ni cedemos tus datos personales a terceros con fines comerciales.",
    ],
  },
  {
    titulo: "4. Derechos del titular",
    parrafos: [
      "Como titular de tus datos tienes derecho a conocerlos, actualizarlos, rectificarlos y suprimirlos, a solicitar prueba de la autorización otorgada, a ser informado sobre el uso que les damos y a revocar la autorización en cualquier momento, sin que ello afecte la legalidad de los tratamientos realizados antes de la revocatoria (artículo 8 de la Ley 1581 de 2012).",
    ],
  },
  {
    titulo: "5. Procedimiento para consultas y reclamos",
    parrafos: [
      `Para ejercer tus derechos escríbenos por WhatsApp al ${WHATSAPP_VISIBLE} indicando tu nombre, el medio de contacto y la solicitud concreta. Las consultas se atienden en un plazo máximo de diez (10) días hábiles y los reclamos en un plazo máximo de quince (15) días hábiles, contados desde su recepción, según los artículos 14 y 15 de la Ley 1581 de 2012.`,
      "Si consideras que no fuimos atendidos, puedes presentar tu queja ante la Superintendencia de Industria y Comercio.",
    ],
  },
  {
    titulo: "6. Autorización",
    parrafos: [
      "Al marcar la casilla de autorización en los formularios de contacto o de contratación, otorgas tu consentimiento libre, previo, expreso e informado para el tratamiento de tus datos conforme a esta política.",
    ],
  },
  {
    titulo: "7. Seguridad y vigencia",
    parrafos: [
      "Aplicamos medidas razonables para proteger tus datos y limitamos su acceso a las personas que los necesitan para atender tu solicitud. Conservaremos los datos mientras sean necesarios para las finalidades descritas o para cumplir obligaciones legales.",
    ],
  },
];

function PoliticaDatos() {
  return (
    <div className="jp-pagina min-h-screen bg-jp-negro px-5 py-10 text-jp-hielo sm:px-8">
      <div className="mx-auto w-full max-w-3xl">
        <div className="mb-8 flex items-center justify-between gap-4">
          <Link to="/" aria-label="Volver al inicio" className="text-sm">
            <Logo />
          </Link>
          <Link
            to="/"
            className="text-xs uppercase tracking-[0.2em] text-jp-plata underline underline-offset-4 hover:text-jp-hielo"
          >
            Volver al inicio
          </Link>
        </div>
        <p className="text-[11px] uppercase tracking-[0.35em] text-jp-champan">Ley 1581 de 2012</p>
        <h1 className="font-display mt-2 break-words text-3xl font-bold uppercase leading-tight tracking-tight sm:text-5xl">
          Política de tratamiento de datos
        </h1>
        <div className="glass mt-8 space-y-7 rounded-[2rem] p-5 sm:p-8">
          {SECCIONES_POLITICA.map((s) => (
            <section key={s.titulo} className="min-w-0">
              <h2 className="font-display text-lg font-bold uppercase tracking-tight text-jp-hielo">
                {s.titulo}
              </h2>
              <div className="mt-2 space-y-3 break-words text-sm leading-relaxed text-jp-plata">
                {s.parrafos.map((p) => (
                  <p key={p}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
