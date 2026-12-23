import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, X } from "lucide-react";
import { guardarContacto } from "@/lib/contacto.functions";
import { contactoSchema, type ContactoDatos } from "@/lib/contacto-schema";
import { REDES } from "@/lib/datos-jp";
import { AdminAcceso } from "./AdminPanel";
import { IconoRed } from "./IconoRed";
import { MarquesinaRedes } from "./Marquesinas";
import { BOTON_PRINCIPAL, BOTON_VIDRIO, EncabezadoSeccion, Logo, Seccion } from "./ui-jp";

const CODIGOS_PAIS = [
  ["CO", "Colombia", "+57"],
  ["US", "Estados Unidos", "+1"],
  ["CA", "Canadá", "+1"],
  ["MX", "México", "+52"],
  ["ES", "España", "+34"],
  ["AR", "Argentina", "+54"],
  ["BR", "Brasil", "+55"],
  ["CL", "Chile", "+56"],
  ["PE", "Perú", "+51"],
  ["EC", "Ecuador", "+593"],
  ["VE", "Venezuela", "+58"],
  ["BO", "Bolivia", "+591"],
  ["PY", "Paraguay", "+595"],
  ["UY", "Uruguay", "+598"],
  ["PA", "Panamá", "+507"],
  ["CR", "Costa Rica", "+506"],
  ["GT", "Guatemala", "+502"],
  ["SV", "El Salvador", "+503"],
  ["HN", "Honduras", "+504"],
  ["NI", "Nicaragua", "+505"],
  ["DO", "República Dominicana", "+1"],
  ["PR", "Puerto Rico", "+1"],
  ["CU", "Cuba", "+53"],
  ["GB", "Reino Unido", "+44"],
  ["FR", "Francia", "+33"],
  ["DE", "Alemania", "+49"],
  ["IT", "Italia", "+39"],
  ["PT", "Portugal", "+351"],
  ["NL", "Países Bajos", "+31"],
  ["CH", "Suiza", "+41"],
  ["BE", "Bélgica", "+32"],
  ["SE", "Suecia", "+46"],
  ["NO", "Noruega", "+47"],
  ["DK", "Dinamarca", "+45"],
  ["IE", "Irlanda", "+353"],
  ["AU", "Australia", "+61"],
  ["NZ", "Nueva Zelanda", "+64"],
  ["JP", "Japón", "+81"],
  ["KR", "Corea del Sur", "+82"],
  ["CN", "China", "+86"],
  ["IN", "India", "+91"],
  ["AE", "Emiratos Árabes Unidos", "+971"],
  ["ZA", "Sudáfrica", "+27"],
] as const;

const CAMPO =
  "min-w-0 w-full rounded-2xl border border-white/15 bg-white/[0.045] px-4 py-4 text-base text-jp-hielo placeholder:text-jp-humo/80 outline-none backdrop-blur-xl transition focus:border-white/40 focus:bg-white/[0.075] focus:ring-2 focus:ring-white/10";

export function Contacto() {
  const [abierto, setAbierto] = useState(false);
  const [nombre, setNombre] = useState("");
  const [codigoPais, setCodigoPais] = useState("+57");
  const [otroCodigo, setOtroCodigo] = useState("");
  const [telefono, setTelefono] = useState("");
  const [autorizo, setAutorizo] = useState(false);
  const [trap, setTrap] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const [errores, setErrores] = useState<Record<string, string>>({});
  const guardar = useServerFn(guardarContacto);
  const solicitud = useMutation({ mutationFn: (datos: ContactoDatos) => guardar({ data: datos }) });

  const abrir = () => {
    if (!abierto) {
      setIdempotencyKey(crypto.randomUUID());
      setAbierto(true);
    }
  };
  const cerrar = () => {
    if (solicitud.isPending) return;
    setAbierto(false);
    setErrores({});
  };
  const enviar = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (solicitud.isPending || solicitud.data?.ok) return;
    const prefijo = codigoPais === "otro" ? otroCodigo.trim() : codigoPais;
    const resultado = contactoSchema.safeParse({
      nombre,
      codigoPais: prefijo,
      telefono,
      idempotencyKey: idempotencyKey || crypto.randomUUID(),
      trap,
      autorizo,
    });
    const nuevos: Record<string, string> = {};
    if (!resultado.success) {
      for (const issue of resultado.error.issues) nuevos[String(issue.path[0])] = issue.message;
    }
    setErrores(nuevos);
    if (resultado.success) {
      if (!idempotencyKey) setIdempotencyKey(resultado.data.idempotencyKey);
      solicitud.mutate(resultado.data);
    }
  };

  return (
    <Seccion id="contacto">
      <div className="mx-auto max-w-4xl text-center">
        <EncabezadoSeccion
          kicker="JP WISLEYS · CONTRATACIÓN Y EXPERIENCIAS"
          titulo="Creemos una experiencia."
        />
        <p className="mx-auto mt-5 max-w-2xl text-balance text-xl leading-relaxed text-jp-hielo sm:text-3xl">
          Hagamos que tu próximo evento sea inolvidable.
        </p>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-jp-plata sm:text-base">
          ¿Tienes un evento, una discoteca, un festival o un proyecto musical? Déjame tus datos y me
          pondré en contacto contigo personalmente.
        </p>
        {!solicitud.data?.ok ? (
          <button
            type="button"
            onClick={abrir}
            aria-expanded={abierto}
            aria-controls="jp-lead-form"
            className={`${BOTON_PRINCIPAL} mt-8 min-h-14 px-8`}
          >
            QUIERO QUE ME CONTACTES <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {!solicitud.data?.ok ? (
        <div
          className={`mx-auto mt-8 grid w-full max-w-2xl transition-[grid-template-rows,opacity] duration-500 ease-out ${abierto ? "grid-rows-[1fr] opacity-100" : "pointer-events-none grid-rows-[0fr] opacity-0"}`}
          aria-hidden={!abierto}
          inert={!abierto}
        >
          <div className="min-h-0 overflow-hidden">
            <div
              id="jp-lead-form"
              className="relative rounded-[2rem] border border-white/20 bg-neutral-950/65 p-5 shadow-[0_24px_90px_rgba(0,0,0,0.48)] backdrop-blur-2xl sm:p-8"
              style={{
                backgroundImage:
                  "radial-gradient(ellipse at 10% 0%, rgba(255,255,255,.10), transparent 42%), linear-gradient(145deg, rgba(255,255,255,.07), rgba(255,255,255,.015))",
              }}
            >
              <div className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-white/50 to-transparent" />
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.32em] text-jp-champan">
                    Contacto directo
                  </p>
                  <h3 className="mt-2 font-display text-xl font-semibold uppercase tracking-wide text-jp-hielo">
                    Hablemos de tu proyecto
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={cerrar}
                  disabled={solicitud.isPending}
                  aria-label="Cerrar formulario"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-white/5 text-jp-plata transition hover:bg-white/10 disabled:opacity-40"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form className="grid gap-5" noValidate onSubmit={enviar}>
                <div className="hidden" aria-hidden="true">
                  <label>
                    Website
                    <input
                      name="website"
                      tabIndex={-1}
                      autoComplete="off"
                      value={trap}
                      onChange={(e) => setTrap(e.target.value)}
                    />
                  </label>
                </div>
                <label className="block min-w-0">
                  <span className="mb-2 block text-[11px] font-medium uppercase tracking-[0.2em] text-jp-plata">
                    Nombre *
                  </span>
                  <input
                    className={CAMPO}
                    autoComplete="name"
                    maxLength={100}
                    placeholder="¿Cómo te llamas?"
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    aria-invalid={Boolean(errores["nombre"])}
                  />
                  {errores["nombre"] ? (
                    <span role="alert" className="mt-1 block text-xs text-red-300">
                      {errores["nombre"]}
                    </span>
                  ) : null}
                </label>
                <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)] sm:gap-3">
                  <label className="block min-w-0">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-[0.2em] text-jp-plata">
                      País *
                    </span>
                    <select
                      className={CAMPO}
                      value={codigoPais}
                      onChange={(e) => setCodigoPais(e.target.value)}
                      aria-label="Código de país"
                    >
                      {CODIGOS_PAIS.map(([iso, pais, prefijo]) => (
                        <option
                          key={`${iso}-${prefijo}`}
                          value={prefijo}
                          className="bg-neutral-950"
                        >
                          {iso} · {pais} ({prefijo})
                        </option>
                      ))}
                      <option value="otro" className="bg-neutral-950">
                        Otro código
                      </option>
                    </select>
                  </label>
                  <label className="block min-w-0">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-[0.2em] text-jp-plata">
                      WhatsApp *
                    </span>
                    <input
                      className={CAMPO}
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel-national"
                      maxLength={20}
                      placeholder="Tu número de WhatsApp"
                      value={telefono}
                      onChange={(e) => setTelefono(e.target.value)}
                      aria-invalid={Boolean(errores["telefono"])}
                    />
                  </label>
                </div>
                {codigoPais === "otro" ? (
                  <label className="block min-w-0">
                    <span className="mb-2 block text-[11px] font-medium uppercase tracking-[0.2em] text-jp-plata">
                      Código internacional *
                    </span>
                    <input
                      className={CAMPO}
                      type="tel"
                      inputMode="tel"
                      placeholder="Ej. +971"
                      value={otroCodigo}
                      onChange={(e) => setOtroCodigo(e.target.value)}
                    />
                  </label>
                ) : null}
                {errores["codigoPais"] ? (
                  <span role="alert" className="-mt-3 block text-xs text-red-300">
                    {errores["codigoPais"]}
                  </span>
                ) : null}
                {errores["telefono"] ? (
                  <span role="alert" className="-mt-3 block text-xs text-red-300">
                    {errores["telefono"]}
                  </span>
                ) : null}

                <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                  <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-jp-plata">
                    <input
                      type="checkbox"
                      checked={autorizo}
                      onChange={(e) => setAutorizo(e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-jp-champan"
                    />
                    <span>
                      Autorizo el tratamiento de mis datos personales según la{" "}
                      <Link
                        to="/politica-datos"
                        className="text-jp-hielo underline underline-offset-4 hover:text-white"
                      >
                        política de privacidad
                      </Link>{" "}
                      (Ley 1581 de 2012). *
                    </span>
                  </label>
                  {errores["autorizo"] ? (
                    <span role="alert" className="mt-2 block text-xs text-red-300">
                      {errores["autorizo"]}
                    </span>
                  ) : null}
                </div>

                {solicitud.isError || solicitud.data?.ok === false ? (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-300/20 bg-red-950/30 p-3 text-sm text-red-200"
                  >
                    No pudimos registrar tu solicitud. Tus datos siguen en el formulario. Inténtalo
                    nuevamente.
                  </p>
                ) : null}
                <button
                  type="submit"
                  disabled={solicitud.isPending}
                  className={`${BOTON_PRINCIPAL} min-h-14 w-full disabled:cursor-wait disabled:opacity-60`}
                >
                  {solicitud.isPending ? "ENVIANDO SOLICITUD…" : "ENVIAR SOLICITUD"}
                </button>
                <p className="text-center text-xs text-jp-humo">
                  Sin formularios extensos. Yo me encargo de contactarte.
                </p>
              </form>
            </div>
          </div>
        </div>
      ) : null}

      {solicitud.data?.ok ? (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mt-8 max-w-2xl rounded-[2rem] border border-emerald-300/25 bg-emerald-950/25 p-6 text-center shadow-[0_20px_70px_rgba(0,0,0,.35)] backdrop-blur-2xl sm:p-9"
        >
          <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-300" />
          <h3 className="mt-4 font-display text-xl font-semibold uppercase tracking-[0.12em] text-jp-hielo">
            ¡Solicitud recibida!
          </h3>
          <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-jp-plata">
            Gracias por tu interés. Me pondré en contacto contigo personalmente muy pronto.
          </p>
        </div>
      ) : null}
    </Seccion>
  );
}

export function Pie() {
  return (
    <footer className="border-t border-white/10 px-5 py-6 sm:px-8">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-center sm:flex-row sm:text-left">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-jp-humo">
            DJ y productor · Bogotá, Colombia
          </p>
        </div>
        <div className="flex gap-3">
          {REDES.map((r) => (
            <a
              key={r.nombre}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={r.nombre}
              className="rounded-2xl transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-jp-plata"
            >
              <IconoRed nombre={r.nombre} />
            </a>
          ))}
        </div>
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-xs text-jp-humo">© 2027 JP WISLEYS | RED DE CONTRATACIÓN</p>
          <Link
            to="/politica-datos"
            className="text-xs text-jp-humo underline underline-offset-4 hover:text-jp-hielo"
          >
            Política de tratamiento de datos
          </Link>
          <AdminAcceso />
        </div>
      </div>
      <div className="mx-auto mt-6 flex justify-center">
        <Logo className="h-8" />
      </div>
      <div className="mt-6 border-t border-white/10 pt-4">
        <MarquesinaRedes />
      </div>
    </footer>
  );
}
