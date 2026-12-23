import { useEffect, useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { guardarContrato } from "@/lib/contrato.functions";
import { contratoSchema, type ContratoDatos } from "@/lib/contrato-schema";
import { es } from "react-day-picker/locale";
import {
  CalendarDays,
  Check,
  ClipboardList,
  FileDown,
  FileSignature,
  Handshake,
  Send,
  ShieldCheck,
} from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { IconoRed } from "./IconoRed";
import { CONDICIONES, TARIFAS, urlWhatsapp } from "@/lib/datos-jp";
import { DURACIONES, TIPOS_EVENTO, formatoCOP, presupuestoDe, tarifaDe } from "@/lib/presupuesto";
import { textoFecha, ymd } from "@/lib/fechas";
import { construirMensajeContrato } from "@/lib/mensajes";
import { abrirImpresion, esc } from "@/lib/jp-imprimir";
import {
  BOTON_PRINCIPAL,
  BOTON_VIDRIO,
  CLASE_CAMPO,
  Campo,
  EncabezadoSeccion,
  Seccion,
  useFormulario,
} from "./ui-jp";

const PASOS = [
  {
    icono: ClipboardList,
    titulo: "Envías tu solicitud",
    texto: "Completas el formulario con los datos de tu evento.",
  },
  { icono: ShieldCheck, titulo: "JP revisa", texto: "Revisa la información y su disponibilidad." },
  {
    icono: CalendarDays,
    titulo: "Pagas la mitad del contrato de JP para confirmar la fecha",
    texto: "La fecha la confirma con el anticipo JP.",
  },
  {
    icono: Handshake,
    titulo: "Realizamos el contrato",
    texto: "Se definen los detalles del contrato.",
  },
  {
    icono: FileSignature,
    titulo: "Se formaliza el contrato",
    texto: "Se genera y firma el contrato.",
  },
];

const PAISES = ["Colombia", "Otro país"];
const DEPARTAMENTOS = [
  "Amazonas",
  "Antioquia",
  "Arauca",
  "Atlántico",
  "Bogotá D.C.",
  "Bolívar",
  "Boyacá",
  "Caldas",
  "Caquetá",
  "Casanare",
  "Cauca",
  "Cesar",
  "Chocó",
  "Córdoba",
  "Cundinamarca",
  "Guainía",
  "Guaviare",
  "Huila",
  "La Guajira",
  "Magdalena",
  "Meta",
  "Nariño",
  "Norte de Santander",
  "Putumayo",
  "Quindío",
  "Risaralda",
  "San Andrés y Providencia",
  "Santander",
  "Sucre",
  "Tolima",
  "Valle del Cauca",
  "Vaupés",
  "Vichada",
];

const esAnterior = (d: Date): boolean => {
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return d.getTime() < hoy.getTime();
};

// Horas de inicio cada 30 min, de 10:00 a. m. a 5:30 a. m. del día siguiente.
const HORAS: string[] = (() => {
  const lista: string[] = [];
  for (let i = 0; i < 40; i++) {
    const total = 10 * 60 + i * 30;
    const h24 = Math.floor(total / 60) % 24;
    const m = total % 60;
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    lista.push(`${h12}:${m === 0 ? "00" : "30"} ${h24 >= 12 ? "p. m." : "a. m."}`);
  }
  return lista;
})();

// Banners del formulario: vidrio oscuro esmerilado, borde dorado y humo rojo en los bordes.
const BANNER_GRANDE =
  "jp-luz-tarjeta relative isolate overflow-hidden rounded-[1.75rem] border border-amber-400/60 bg-black/45 shadow-[0_0_28px_-10px_rgb(251_191_36/0.45)] backdrop-blur-xl";
const BANNER_CHICO =
  "jp-luz-tarjeta relative isolate overflow-hidden rounded-2xl border border-amber-400/60 bg-black/40 shadow-[0_0_22px_-10px_rgb(251_191_36/0.4)] backdrop-blur-xl";

// Capa de humo rojo difuminado, detrás del contenido de cada banner.
function Humo() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_left,rgb(220_38_38/0.55),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgb(153_27_27/0.5),transparent_55%)] blur-2xl"
    />
  );
}

function Bloque({
  letra,
  titulo,
  children,
}: {
  letra: string;
  titulo: string;
  children: ReactNode;
}) {
  return (
    <fieldset className={`${BANNER_GRANDE} min-w-0 p-5 sm:p-7`}>
      <legend className="sr-only">{titulo}</legend>
      <Humo />
      <div className="mb-6 flex items-center gap-3 border-b border-white/10 pb-4">
        <span className="font-display flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/10 text-xs text-jp-hielo shadow-[inset_0_1px_0_rgb(255_255_255/0.35)]">
          {letra}
        </span>
        <h3 className="min-w-0 break-words text-xs font-semibold uppercase tracking-[0.25em] text-jp-hielo">
          {titulo}
        </h3>
      </div>
      <div className="grid gap-x-4 gap-y-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Etiqueta({
  texto,
  requerido,
  error,
  children,
}: {
  texto: string;
  requerido?: boolean;
  error?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <span className="mb-1.5 block text-[11px] uppercase tracking-[0.2em] text-jp-plata">
        {texto}
        {requerido ? <span className="text-red-300"> *</span> : null}
      </span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-xs text-red-300">
          {error}
        </span>
      ) : null}
    </div>
  );
}

function Selector({
  valor,
  onChange,
  opciones,
  placeholder,
}: {
  valor: string;
  onChange: (v: string) => void;
  opciones: string[];
  placeholder: string;
}) {
  return (
    <Select value={valor} onValueChange={onChange}>
      <SelectTrigger className={`${CLASE_CAMPO} h-auto min-h-12 justify-between`}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {opciones.map((o) => (
          <SelectItem key={o} value={o} className="min-h-10 text-base">
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function PistaDeslizante({
  opciones,
  valor,
  onChange,
  opcional = false,
  precios = false,
}: {
  opciones: string[];
  valor: string;
  onChange: (v: string) => void;
  opcional?: boolean;
  precios?: boolean;
}) {
  return (
    <div
      className="jp-selector-pista"
      role="radiogroup"
      aria-label={precios ? "Tipo de evento" : "Selecciona una opción"}
    >
      {opciones.map((o) => {
        const activa = valor === o;
        const precio = precios ? (tarifaDe(o)?.valor ?? null) : null;
        return (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={activa}
            onClick={() => onChange(activa && opcional ? "" : o)}
            className={`jp-selector-opcion ${activa ? "is-active" : ""} ${precios ? "jp-selector-evento" : ""}`}
          >
            <span>{o}</span>
            {precios ? (
              <small>{precio === null ? "Por propuesta" : formatoCOP(precio)}</small>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function TiposEvento({ valor, onChange }: { valor: string; onChange: (v: string) => void }) {
  return <PistaDeslizante opciones={[...TIPOS_EVENTO]} valor={valor} onChange={onChange} precios />;
}

function Segmentos({
  opciones,
  valor,
  onChange,
  opcional = false,
}: {
  opciones: string[];
  valor: string;
  onChange: (v: string) => void;
  opcional?: boolean;
}) {
  return <PistaDeslizante opciones={opciones} valor={valor} onChange={onChange} opcional />;
}

function Formulario() {
  const { valores: v, poner } = useFormulario({
    nombre: "",
    empresa: "",
    whatsapp: "",
    tipo: "",
    pais: "Colombia",
    departamento: "",
    ciudad: "",
    lugar: "",
    direccion: "",
    hora: "",
    duracion: "",
  });
  const [fecha, setFecha] = useState<Date | undefined>(undefined);
  const [calAbierto, setCalAbierto] = useState(false);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [autorizo, setAutorizo] = useState(false);
  const [trap, setTrap] = useState("");
  const [servicioEspecial, setServicioEspecial] = useState<string | null>(null);
  const guardar = useServerFn(guardarContrato);
  // Las tarifas normales preseleccionan el tipo de evento; la hora adicional se identifica
  // como servicio dependiente sin crear un tipo de evento artificial en el contrato.
  useEffect(() => {
    const alElegir = (e: Event) => {
      const tipo = (e as CustomEvent<string>).detail;
      if ((TIPOS_EVENTO as readonly string[]).includes(tipo)) {
        poner("tipo")(tipo);
        setServicioEspecial(null);
      }
    };
    const alElegirEspecial = (e: Event) => {
      const servicio = (e as CustomEvent<string>).detail;
      if (servicio === "Hora adicional") setServicioEspecial(servicio);
    };
    window.addEventListener("jp:tarifa", alElegir);
    window.addEventListener("jp:tarifa-especial", alElegirEspecial);
    return () => {
      window.removeEventListener("jp:tarifa", alElegir);
      window.removeEventListener("jp:tarifa-especial", alElegirEspecial);
    };
  }, [poner]);
  const solicitud = useMutation({
    mutationFn: (datos: ContratoDatos) => guardar({ data: datos }),
    // Si el aviso automático no salió, se intenta abrir WhatsApp (el botón de respaldo queda visible).
    onSuccess: (res, datos) => {
      if (res.ok && res.whatsapp === "pendiente")
        window.open(urlWhatsapp(construirMensajeContrato(datos)), "_blank", "noopener,noreferrer");
    },
  });

  const validar = (conAutorizacion = false): boolean => {
    const e: Record<string, string> = {};
    if (v.nombre.trim().length < 3) e["nombre"] = "Escribe tu nombre completo.";
    if (v.whatsapp.replace(/\D/g, "").length < 7)
      e["whatsapp"] = "Escribe un número de WhatsApp válido.";
    if (!v.tipo) e["tipo"] = "Selecciona el tipo de evento.";
    if (!v.departamento.trim()) e["departamento"] = "Selecciona el departamento.";
    if (!v.ciudad.trim()) e["ciudad"] = "Escribe la ciudad.";
    if (!v.lugar.trim()) e["lugar"] = "Escribe el nombre del lugar.";
    if (!v.direccion.trim()) e["direccion"] = "Escribe la dirección del evento.";
    if (!fecha) e["fecha"] = "Selecciona la fecha.";
    if (!v.hora) e["hora"] = "Selecciona la hora de inicio.";
    if (!v.duracion) e["duracion"] = "Selecciona la duración.";
    if (fecha && esAnterior(fecha)) e["fecha"] = "La fecha no puede ser anterior a hoy.";
    if (conAutorizacion && !autorizo)
      e["autorizo"] = "Debes autorizar el tratamiento de tus datos para enviar la solicitud.";
    setErrores(e);
    if (Object.keys(e).length > 0) {
      requestAnimationFrame(() =>
        document
          .querySelector('[role="alert"]')
          ?.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
      return false;
    }
    return true;
  };

  const dato = (t: string) => (t.trim() ? t.trim() : "No indicado");

  const tarifaSel = tarifaDe(v.tipo);
  const presupuesto = presupuestoDe(v.tipo, v.duracion);
  const textoPresupuesto = presupuesto ? formatoCOP(presupuesto.total) : "Se cotiza con JP";

  const descargarContrato = () => {
    if (!validar()) return;
    const filas = (pares: [string, string][]) =>
      `<table>${pares.map(([k, val]) => `<tr><td>${esc(k)}</td><td>${esc(val)}</td></tr>`).join("")}</table>`;
    const cuerpo =
      `<h1>CONTRATO DE PRESENTACIÓN MUSICAL</h1><p>Artista: <strong>JP WISLEYS</strong> · DJ | PRODUCER</p>` +
      `<h2>Información del cliente</h2>${filas([
        ["Nombre", v.nombre.trim()],
        ["Empresa", dato(v.empresa)],
        ["WhatsApp", v.whatsapp.trim()],
      ])}` +
      `<h2>Información del evento</h2>${filas([
        ["Tipo de evento", v.tipo],
        ["País", v.pais],
        ["Departamento", v.departamento.trim()],
        ["Ciudad", v.ciudad.trim()],
        ["Lugar", v.lugar.trim()],
        ["Dirección", v.direccion.trim()],
        ["Tarifa aplicada", tarifaSel?.nombre ?? "Por propuesta"],
        ["Presupuesto estimado", textoPresupuesto],
      ])}` +
      `<h2>Fecha y horario</h2>${filas([
        ["Fecha", fecha ? textoFecha(fecha) : ""],
        ["Hora de inicio", v.hora],
        ["Duración", v.duracion],
      ])}` +
      `<h2>Condiciones de contratación</h2><ul>${CONDICIONES.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` +
      `<h2>Tarifas 2027</h2>${filas(TARIFAS.map((t): [string, string] => [t.nombre, `${t.precio}${t.nota ? ` · ${t.nota}` : ""}`]))}` +
      `<div class="aviso">Estado: pendiente de confirmación. La fecha será confirmada personalmente por JP WISLEYS y el contrato se formaliza al acordar las condiciones.</div>` +
      `<div class="firmas"><div>Firma del contratante<br>${esc(v.nombre.trim())}</div><div>Firma JP WISLEYS</div></div>`;
    if (!abrirImpresion("Contrato JP WISLEYS", cuerpo)) {
      window.alert("Permite las ventanas emergentes para descargar el contrato en PDF.");
    }
  };

  const datosEnvio = (): ContratoDatos | null => {
    if (!fecha) return null;
    const r = contratoSchema.safeParse({
      nombre: v.nombre.trim(),
      empresa: v.empresa.trim(),
      whatsapp: v.whatsapp.trim(),
      tipo: v.tipo,
      pais: v.pais,
      departamento: v.departamento.trim(),
      ciudad: v.ciudad.trim(),
      lugar: v.lugar.trim(),
      direccion: v.direccion.trim(),
      fecha: ymd(fecha),
      hora: v.hora,
      duracion: v.duracion,
      trap,
      autorizo,
    });
    return r.success ? r.data : null;
  };

  const enviar = () => {
    if (solicitud.isPending || solicitud.data?.ok) return;
    if (!validar(true)) return;
    const datos = datosEnvio();
    if (datos) solicitud.mutate(datos);
  };

  // Respaldo: abre el chat de JP con la solicitud ya escrita (si el aviso automático no salió).
  const enlaceRespaldo = (): string | null => {
    const datos = solicitud.variables ?? datosEnvio();
    return datos ? urlWhatsapp(construirMensajeContrato(datos)) : null;
  };

  return (
    <form
      noValidate
      onSubmit={(ev) => {
        ev.preventDefault();
        enviar();
      }}
      className="grid min-w-0 gap-5"
    >
      <div className="hidden" aria-hidden="true">
        <input
          name="website"
          tabIndex={-1}
          autoComplete="off"
          value={trap}
          onChange={(ev) => setTrap(ev.target.value)}
        />
      </div>
      {servicioEspecial ? (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-amber-300/40 bg-amber-200/[0.06] px-4 py-3 text-sm leading-relaxed text-jp-plata"
        >
          Servicio seleccionado: <strong className="text-jp-champan">{servicioEspecial}</strong>. El
          50% aplica solo a la primera hora adicional; las demás horas se cobran a precio normal o se acuerdan con JP WISLEYS.
          Selecciona también el tipo de evento base para completar la solicitud.
        </div>
      ) : null}
      <p className="text-sm leading-relaxed text-jp-plata">
        Los campos marcados con <span className="text-red-300">*</span> son obligatorios para
        cotizar tu contrato.
      </p>
      <Bloque letra="A" titulo="Información del cliente">
        <Campo
          etiqueta="Nombre completo"
          requerido
          valor={v.nombre}
          onChange={poner("nombre")}
          error={errores["nombre"]}
          maxLength={100}
        />
        <Campo
          etiqueta="Empresa u organización (opcional)"
          valor={v.empresa}
          onChange={poner("empresa")}
          maxLength={100}
        />
        <Campo
          etiqueta="Número de WhatsApp"
          requerido
          tipo="tel"
          valor={v.whatsapp}
          onChange={poner("whatsapp")}
          placeholder="+57 300 000 0000"
          error={errores["whatsapp"]}
          maxLength={25}
        />
      </Bloque>

      <Bloque letra="B" titulo="Información del evento">
        <div className="sm:col-span-2">
          <Etiqueta texto="Tipo de evento y tarifa en efectivo" requerido error={errores["tipo"]}>
            <TiposEvento
              valor={v.tipo}
              onChange={(tipo) => {
                setServicioEspecial(null);
                poner("tipo")(tipo);
              }}
            />
          </Etiqueta>
        </div>
        <Etiqueta texto="País">
          <Segmentos opciones={PAISES} valor={v.pais} onChange={poner("pais")} />
        </Etiqueta>
        <Etiqueta texto="Departamento" requerido error={errores["departamento"]}>
          <Selector
            valor={v.departamento}
            onChange={poner("departamento")}
            opciones={DEPARTAMENTOS}
            placeholder="Selecciona"
          />
        </Etiqueta>
        <Campo
          etiqueta="Ciudad"
          requerido
          valor={v.ciudad}
          onChange={poner("ciudad")}
          error={errores["ciudad"]}
          maxLength={80}
        />
        <Campo
          etiqueta="Nombre del establecimiento o lugar"
          requerido
          valor={v.lugar}
          onChange={poner("lugar")}
          error={errores["lugar"]}
          maxLength={120}
        />
        <div className="sm:col-span-2">
          <Campo
            etiqueta="Dirección del evento"
            requerido
            valor={v.direccion}
            onChange={poner("direccion")}
            error={errores["direccion"]}
            maxLength={200}
          />
        </div>
      </Bloque>

      <Bloque letra="C" titulo="Fecha y horario">
        <Etiqueta texto="Fecha del evento" requerido error={errores["fecha"]}>
          <Popover open={calAbierto} onOpenChange={setCalAbierto}>
            <PopoverTrigger asChild>
              <button
                type="button"
                className={`${CLASE_CAMPO} flex min-h-12 items-center justify-between gap-2 text-left`}
              >
                <span className={fecha ? "text-jp-hielo" : "text-jp-humo"}>
                  {fecha ? textoFecha(fecha) : "Selecciona en el calendario"}
                </span>
                <CalendarDays className="h-4 w-4 shrink-0 text-jp-plata" />
              </button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto max-w-[95vw] p-0">
              <Calendar
                mode="single"
                locale={es}
                selected={fecha}
                onSelect={(d) => {
                  setFecha(d);
                  if (d) setCalAbierto(false);
                }}
                disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
              />
            </PopoverContent>
          </Popover>
        </Etiqueta>
        <Etiqueta texto="Hora de la presentación " requerido error={errores["hora"]}>
          <Selector
            valor={v.hora}
            onChange={poner("hora")}
            opciones={HORAS}
            placeholder="Selecciona la hora"
          />
        </Etiqueta>
        <div className="sm:col-span-2">
          <Etiqueta texto="Duración de la presentación" requerido error={errores["duracion"]}>
            <Selector
              valor={v.duracion}
              onChange={poner("duracion")}
              opciones={[...DURACIONES]}
              placeholder="Selecciona las horas de contrato"
            />
          </Etiqueta>
        </div>
        <section
          aria-live="polite"
          aria-label="Presupuesto estimado"
          className={`${BANNER_CHICO} relative p-5 sm:p-7 sm:col-span-2`}
        >
          <Humo />
          <div className="relative z-10 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-jp-plata">
                Presupuesto estimado
              </p>
              <span className="rounded-full border border-amber-300/30 bg-amber-200/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-jp-champan">
                Cotización
              </span>
            </div>
            <div className="flex min-w-0 items-center gap-3 sm:gap-5">
              <p className="font-display min-w-0 flex-1 break-words text-[clamp(2rem,7vw,3.5rem)] font-bold leading-none tracking-tight text-white">
                {presupuesto ? formatoCOP(presupuesto.total) : "Por cotizar"}
              </p>
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-emerald-200/50 bg-emerald-500/25 text-2xl font-bold text-white shadow-[inset_0_1px_12px_rgb(167_243_208/25),0_0_22px_rgb(16_185_129/22)] backdrop-blur-xl sm:h-16 sm:w-16 sm:text-3xl"
              >
                $
              </span>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/25 p-3 sm:p-4">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-jp-plata">
                Valor del anticipo · 50%
              </p>
              <p className="mt-1 break-words text-xl font-bold tabular-nums text-jp-hielo sm:text-2xl">
                {presupuesto ? formatoCOP(presupuesto.anticipo) : "Se confirma con la cotización"}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-jp-humo">
                {presupuesto
                  ? `Corresponde al 50% del presupuesto estimado de ${formatoCOP(presupuesto.total)}.`
                  : "El anticipo corresponde al 50% del valor final acordado."}
              </p>
            </div>
            <p className="text-xs leading-relaxed text-jp-humo">
              {presupuesto
                ? "El cálculo incluye hasta 2 horas de presentación. La primera hora adicional tiene un 50% de descuento sobre la tarifa base; las siguientes horas adicionales se cobran a precio normal."
                : tarifaSel
                  ? "Para este tipo de evento o duración, el valor se cotiza directamente con JP."
                  : "Selecciona el tipo de evento y la duración para calcular tu presupuesto."}
            </p>
          </div>
        </section>
        <div className={`${BANNER_CHICO} relative p-4 sm:p-5 sm:col-span-2`}>
          <Humo />
          <div className="relative z-10 flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-jp-champan" />
            <div className="min-w-0 space-y-3 text-sm leading-relaxed text-jp-plata">
              <p className="font-semibold text-jp-hielo">
                Hola, {v.nombre.trim() || "futuro cliente"}.
              </p>
              <p>
                Tu fecha será confirmada personalmente por JP WISLEYS. Llenar este formulario es una
                solicitud, no una reserva confirmada.
              </p>
              <p>
                Tu solicitud será revisada. JP WISLEYS se pondrá en contacto contigo a través del
                número de WhatsApp{" "}
                <strong className="break-all text-jp-hielo">
                  {v.whatsapp.trim() || "que proporcionaste en el formulario"}
                </strong>
                . Si ambas partes llegan a un acuerdo, recibirás una copia del contrato y las
                indicaciones para confirmar el pago del anticipo.
              </p>
              <p>Gracias por tu tiempo y por tu apoyo. Pronto estaremos en contacto.</p>
              <div className="border-t border-white/10 pt-3">
                <img
                  src="/firma-jp-wisleys.webp"
                  alt="Firma personal de Jp Wisleys"
                  width={1200}
                  height={457}
                  loading="lazy"
                  className="h-auto w-full max-w-[min(100%,24rem)] object-contain object-left"
                />
                <span className="mt-1 block text-[9px] uppercase tracking-[0.2em] text-jp-humo">
                  JP WISLEYS · DJ | PRODUCER
                </span>
              </div>
            </div>
          </div>
        </div>
      </Bloque>

      <div className={`${BANNER_GRANDE} flex flex-col gap-3 p-5 sm:p-7`}>
        <Humo />
        <label
          className={`${BANNER_CHICO} flex cursor-pointer items-start gap-3 p-4 text-sm leading-relaxed text-jp-plata`}
        >
          <Humo />
          <input
            type="checkbox"
            checked={autorizo}
            onChange={(ev) => setAutorizo(ev.target.checked)}
            className="mt-1 h-5 w-5 shrink-0 accent-jp-champan"
          />
          <span>
            Autorizo el tratamiento de mis datos personales según la{" "}
            <Link to="/politica-datos" className="underline underline-offset-4 hover:text-jp-hielo">
              política de datos
            </Link>{" "}
            (Ley 1581 de 2012). <span className="text-red-300">*</span>
          </span>
        </label>
        {errores["autorizo"] ? (
          <span role="alert" className="block text-xs text-red-300">
            {errores["autorizo"]}
          </span>
        ) : null}
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
          <button
            type="submit"
            disabled={solicitud.isPending || solicitud.data?.ok === true}
            className={`${BOTON_PRINCIPAL} min-h-14 w-full text-sm disabled:opacity-50 sm:w-auto sm:px-8`}
          >
            {solicitud.isPending ? "Guardando…" : "Enviar solicitud"}
          </button>
          <button
            type="button"
            onClick={descargarContrato}
            className={`${BOTON_VIDRIO} min-h-14 w-full text-sm sm:w-auto sm:px-8`}
          >
            <FileDown className="h-4 w-4" /> Descargar contrato
          </button>
        </div>
        <p className="text-xs text-jp-humo">
          Tu solicitud llega directo al WhatsApp de JP y queda guardada para revisión. La fecha la
          confirma JP personalmente.
        </p>
        {solicitud.data?.ok ? (
          <div
            role="status"
            className={`${BANNER_CHICO} flex flex-col gap-3 p-4 text-sm text-jp-plata`}
          >
            <Humo />
            {solicitud.data.whatsapp === "enviado" ? (
              <p className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-jp-champan" /> ¡Listo! JP recibió tu
                solicitud directamente en su WhatsApp y te escribirá pronto al número que dejaste.
              </p>
            ) : (
              <>
                <p className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-jp-champan" /> Tu solicitud quedó
                  guardada. Para que JP la vea al instante, envíala por WhatsApp con este botón.
                </p>
                {enlaceRespaldo() ? (
                  <a
                    href={enlaceRespaldo()!}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${BOTON_PRINCIPAL} min-h-12 w-full text-sm sm:w-auto sm:px-8`}
                  >
                    <Send className="h-4 w-4" /> Enviar a JP por WhatsApp
                  </a>
                ) : null}
              </>
            )}
          </div>
        ) : null}
        {solicitud.isError || solicitud.data?.ok === false ? (
          <div role="alert" className="flex flex-col gap-3 text-sm text-red-300">
            <p>
              No pudimos guardar tu solicitud. Puedes reintentar o enviarla directamente a JP por
              WhatsApp; tus datos siguen aquí.
            </p>
            {enlaceRespaldo() ? (
              <a
                href={enlaceRespaldo()!}
                target="_blank"
                rel="noopener noreferrer"
                className={`${BOTON_VIDRIO} min-h-12 w-full text-sm sm:w-auto sm:px-8`}
              >
                <Send className="h-4 w-4" /> Enviar a JP por WhatsApp
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </form>
  );
}

export function Contratacion() {
  return (
    <Seccion id="solicitud">
      <EncabezadoSeccion
        kicker="SISTEMA DE COTIZACION Y CONTRATACIÓN AUTOMATICA"
        titulo="Contrata a JP Wisleys."
      />
      <ol
        id="proceso"
        aria-label="Pasos de contratación"
        className="jp-proceso-capsulas mb-4 scroll-mt-20"
      >
        {PASOS.map((p, i) => {
          const nombres = ["Solicitud", "Revisión", "Anticipo", "Contrato", "Firma"];
          return (
            <li key={p.titulo} className="jp-proceso-paso" title={p.texto}>
              <span className="font-display text-[10px] text-jp-champan">0{i + 1}</span>
              <p.icono className="h-3.5 w-3.5 shrink-0 text-jp-hielo" aria-hidden="true" />
              <span>{nombres[i]}</span>
            </li>
          );
        })}
      </ol>
      <div className="rounded-[2rem] bg-white/[0.03] p-3 sm:p-5">
        <Formulario />
      </div>
      <p className="sr-only">
        <Check /> Solicitud pendiente de revisión manual.
      </p>
    </Seccion>
  );
}
