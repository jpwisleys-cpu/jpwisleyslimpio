import { useState } from "react";
import { CONDICIONES, TARIFAS } from "@/lib/datos-jp";
import { BOTON_PRINCIPAL, EncabezadoSeccion, FirmaJP, Seccion } from "./ui-jp";

interface Billete {
  nombre: string;
  tarifa: string;
  desc: string;
  tipo?: string;
  motivo: string;
}

const BILLETES: Billete[] = [
  {
    nombre: "Eventos privados",
    tarifa: "Eventos privados",
    desc: "Tarifa base por presentación de hasta 2 horas.",
    tipo: "Evento privado / Cumpleaños",
    motivo: "CELEBRACIÓN PRIVADA",
  },
  {
    nombre: "Discotecas y bares",
    tarifa: "Discotecas y bares",
    desc: "Bogotá, por presentación.",
    tipo: "Discoteca / Bar",
    motivo: "CLUB · NIGHTLIFE",
  },
  {
    nombre: "Eventos empresariales y comunitarios",
    tarifa: "Eventos empresariales y comunitarios",
    desc: "Presentaciones corporativas, comunitarias y especiales.",
    tipo: "Evento empresarial / Comunitario",
    motivo: "EVENTO CORPORATIVO",
  },
  {
    nombre: "Cundinamarca",
    tarifa: "Cundinamarca",
    desc: "Más viáticos cuando corresponda.",
    tipo: "Cundinamarca",
    motivo: "GIRA REGIONAL",
  },
  {
    nombre: "Eventos nacionales",
    tarifa: "Eventos nacionales",
    desc: "Más transporte, alojamiento y viáticos.",
    tipo: "Nacional",
    motivo: "GIRA NACIONAL",
  },
  {
    nombre: "Festivales y eventos masivos",
    tarifa: "Festivales y eventos masivos",
    desc: "Según producción, duración y condiciones.",
    tipo: "Festival",
    motivo: "FESTIVAL · GRAN FORMATO",
  },
  {
    nombre: "Hora adicional",
    tarifa: "Hora adicional",
    desc: "Del valor de la contratación inicial o negociar con el artista y grupo de trabajo.",
    motivo: "EXTENSIÓN DE PRESENTACIÓN",
  },
];

const precioDe = (tarifa: string) => TARIFAS.find((t) => t.nombre === tarifa)?.precio ?? "";
const dos = (n: number) => String(n).padStart(2, "0");
const elegir = (tipo?: string) => {
  if (tipo) window.dispatchEvent(new CustomEvent("jp:tarifa", { detail: tipo }));
};

const PLANTILLA = "/billete-plantilla-2027.webp";
const PLANTILLA_SIN_COP = "/billete-plantilla-sin-cop-2027.webp";
const PLANTILLA_SRCSET = `/billete-plantilla-2027-1280.webp 1280w, ${PLANTILLA} 2400w`;
const PLANTILLA_SIN_COP_SRCSET = `/billete-plantilla-sin-cop-2027-1280.webp 1280w, ${PLANTILLA_SIN_COP} 2400w`;

function PiezaBillete({
  b,
  i,
  sel,
  onSel,
}: {
  b: Billete;
  i: number;
  sel: boolean;
  onSel: () => void;
}) {
  const precio = precioDe(b.tarifa);
  const conCop = precio.endsWith("COP");
  const valor = precio.replace(/\s*COP$/, "");
  const serial = String(i + 1).padStart(3, "0");
  return (
    <li className="bj-item revelar">
      <a
        href="#solicitud"
        className="bj-billete tm-billete"
        data-sel={sel}
        data-index={i}
        aria-label={`Billete ${dos(i + 1)}, ${b.nombre}, ${precio}. ${b.desc} Seleccionar y contratar.`}
        onClick={() => {
          onSel();
          if (b.tipo) elegir(b.tipo);
          else window.dispatchEvent(new CustomEvent("jp:tarifa-especial", { detail: b.nombre }));
        }}
      >
        <span className="tm-lamina">
          <img
            className="tm-base"
            src={conCop ? PLANTILLA : PLANTILLA_SIN_COP}
            // En pantallas pequeñas el navegador descarga la copia ligera de la misma plantilla.
            srcSet={conCop ? PLANTILLA_SRCSET : PLANTILLA_SIN_COP_SRCSET}
            sizes="(max-width: 767px) 100vw, 1200px"
            alt="Billete de colección JP WISLEYS, serie 2027: portada de periódico The Daily News, retrato en grafito, cinta de seguridad JP y escena de concierto. Valor artístico, edición limitada, pieza única."
            loading="lazy"
            decoding="async"
            draggable={false}
          />
          <span
            className="tm-categoria"
            style={{ ["--n" as string]: b.nombre.length }}
            data-largo={b.nombre.length > 24 ? "largo" : b.nombre.length > 16 ? "medio" : "corto"}
          >
            {b.nombre}
          </span>
          <span
            className={`tm-valor ${conCop ? "tm-valor-cop" : "tm-valor-pleno"}`}
            style={{ ["--n" as string]: valor.length }}
          >
            {valor}
          </span>
          <span className="tm-detalle">{b.desc}</span>
          <span className="tm-serie-num">{serial}</span>
          <span className="tm-firma-parche">
            <FirmaJP className="tm-signature-img" />
          </span>
          <span
            className="tm-cinta-luz"
            role="img"
            aria-label="Cinta de seguridad holográfica con monograma JP"
          >
            <i className="tm-glow tm-glow-1" />
            <i className="tm-glow tm-glow-2" />
            <i className="tm-glow tm-glow-3" />
            <i className="tm-glow tm-glow-4" />
            <i className="tm-glow tm-glow-5" />
            <i className="tm-haz" />
            <i className="tm-chispa tm-chispa-1" />
            <i className="tm-chispa tm-chispa-2" />
            <i className="tm-chispa tm-chispa-3" />
            <i className="tm-chispa tm-chispa-4" />
          </span>
          <span className="tm-sr">
            {b.nombre} · {precio} · {b.motivo} · {serial}-2027 · THE DAILY NEWS · ENEMIGO PÚBLICO ·
            TONY MONTANA · VALOR ARTÍSTICO • EDICIÓN LIMITADA • PIEZA ÚNICA · FIRMA OFICIAL · NO ES
            DINERO DE CURSO LEGAL
          </span>
        </span>
      </a>
    </li>
  );
}

function CondicionesDocumento() {
  return (
    <div className="bj-doc revelar">
      <div className="bj-doc-cab">
        <span className="bj-num">DOCUMENTO DE CONTRATACIÓN · EDICIÓN 2027</span>
      </div>
      <h3 className="bj-doc-titulo">Condiciones de contratación</h3>
      <div className="bj-doc-resumen">
        <div>
          <strong>50%</strong>
          <span>Anticipo</span>
        </div>
        <div>
          <strong>50%</strong>
          <span>Saldo restante</span>
        </div>
      </div>
      <ol className="bj-clausulas">
        {CONDICIONES.map((c, i) => (
          <li key={c}>
            <span className="bj-clausula-n">Cláusula {dos(i + 1)}</span>
            <span>{c}</span>
          </li>
        ))}
      </ol>
      <div className="bj-doc-pie">
        <svg viewBox="0 0 100 100" className="bj-sello" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="2" />
          <circle cx="50" cy="50" r="38" fill="none" stroke="currentColor" strokeDasharray="2 3" />
          <text x="50" y="47" textAnchor="middle" fontSize="9" fontWeight="800" fill="currentColor">
            EDICIÓN
          </text>
          <text x="50" y="62" textAnchor="middle" fontSize="10" fill="currentColor">
            2027
          </text>
        </svg>
        <span className="bj-doc-firma">
          <FirmaJP className="bj-firma" />
          <span>Firma JP WISLEYS</span>
        </span>
      </div>
    </div>
  );
}

export function Tarifas() {
  const [sel, setSel] = useState<string | null>(null);
  return (
    <Seccion id="servicios">
      <EncabezadoSeccion kicker="Servicios y tarifas" titulo="LA COLECCIÓN JP WISLEYS." />
      <p className="tm-intro">
        Siete piezas editoriales de colección. Cada billete conserva la tarifa oficial y conecta
        directamente con el formulario de contratación.
      </p>
      <ul className="bj-lista tm-lista">
        {BILLETES.map((b, i) => (
          <PiezaBillete
            key={b.nombre}
            b={b}
            i={i}
            sel={sel === b.nombre}
            onSel={() => setSel(b.nombre)}
          />
        ))}
      </ul>
      <div className="mt-6">
        <CondicionesDocumento />
      </div>
      <div className="mt-5">
        <a href="#solicitud" className={BOTON_PRINCIPAL}>
          Contratar
        </a>
      </div>
    </Seccion>
  );
}
