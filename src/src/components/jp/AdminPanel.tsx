import { Suspense, lazy, useCallback, useEffect, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  CalendarDays,
  Check,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  MessageCircle,
  RefreshCw,
  Send,
  Trash2,
} from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
  adminCambiarEstado,
  adminEliminar,
  adminEntrar,
  adminListar,
  adminReenviar,
} from "@/lib/admin-clave.functions";
import { ESTADOS, type Estado, type Tabla } from "@/lib/solicitudes";
import { textoFechaYmd } from "@/lib/fechas";
import { formatoCOP } from "@/lib/presupuesto";
import { enlaceWhatsapp } from "@/lib/telefono";
import type { Database } from "@/integrations/supabase/types";
import { BOTON_PRINCIPAL, BOTON_VIDRIO, CLASE_CAMPO } from "./ui-jp";

type Contrato = Database["public"]["Tables"]["contract_requests"]["Row"];
type Contacto = Database["public"]["Tables"]["contact_submissions"]["Row"];

const CLAVE_SESION = "jp-admin-token";
const leerToken = (): string => {
  try {
    return sessionStorage.getItem(CLAVE_SESION) ?? "";
  } catch {
    return "";
  }
};
const guardarToken = (t: string) => {
  try {
    if (t) sessionStorage.setItem(CLAVE_SESION, t);
    else sessionStorage.removeItem(CLAVE_SESION);
  } catch {
    /* sin almacenamiento: la sesión vive solo en memoria */
  }
};

const cuando = (iso: string): string =>
  new Intl.DateTimeFormat("es-CO", {
    timeZone: "America/Bogota",
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(iso));

const COLOR_ESTADO: Record<Estado, string> = {
  nuevo: "border-amber-300/50 bg-amber-300/15 text-amber-100",
  contactado: "border-sky-300/50 bg-sky-300/15 text-sky-100",
  confirmado: "border-emerald-300/50 bg-emerald-300/15 text-emerald-100",
  descartado: "border-white/20 bg-white/5 text-jp-humo",
};

const AdminCompleto = lazy(() =>
  import("@/components/admin/AdminApp").then((m) => ({ default: m.AdminApp })),
);

/**
 * Acceso discreto en el pie: abre el administrador COMPLETO (todos los módulos) sobre la misma página,
 * sin salir del sitio. También se abre con #admin en la dirección. La ruta /admin sigue disponible.
 */
export function AdminAcceso() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const revisar = () => {
      if (window.location.hash === "#admin") setAbierto(true);
    };
    revisar();
    window.addEventListener("hashchange", revisar);
    return () => window.removeEventListener("hashchange", revisar);
  }, []);
  const cerrar = useCallback(() => {
    setAbierto(false);
    if (window.location.hash === "#admin")
      history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);
  useEffect(() => {
    if (!abierto) return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
    };
    window.addEventListener("keydown", tecla);
    return () => {
      document.body.style.overflow = antes;
      window.removeEventListener("keydown", tecla);
    };
  }, [abierto, cerrar]);
  return (
    <>
      <button
        type="button"
        onClick={() => setAbierto(true)}
        className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] text-jp-humo/60 transition-colors hover:text-jp-hielo"
      >
        <Lock className="h-3 w-3" aria-hidden="true" /> Administrador
      </button>
      {abierto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Administrador JP Wisleys"
          className="cc-superpuesto fixed inset-0 z-[100] overflow-y-auto bg-jp-negro"
        >
          <button
            type="button"
            onClick={cerrar}
            className="fixed right-3 top-3 z-[110] rounded-full border border-white/20 bg-black/70 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-jp-hielo backdrop-blur hover:bg-white/10 print:hidden"
          >
            Cerrar ✕
          </button>
          <Suspense
            fallback={
              <p className="py-24 text-center text-sm text-jp-humo">Cargando administrador…</p>
            }
          >
            <AdminCompleto />
          </Suspense>
        </div>
      )}
    </>
  );
}

/** Panel antiguo (solo Contrataciones y Mensajes). Ya no se usa en el pie; se conserva por si hace falta. */
export function AdminAccesoAntiguo() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const revisar = () => {
      if (window.location.hash === "#admin") setAbierto(true);
    };
    revisar();
    window.addEventListener("hashchange", revisar);
    return () => window.removeEventListener("hashchange", revisar);
  }, []);
  const cambiar = (v: boolean) => {
    setAbierto(v);
    if (!v && window.location.hash === "#admin")
      history.replaceState(null, "", window.location.pathname + window.location.search);
  };
  return (
    <>
      <button
        type="button"
        onClick={() => cambiar(true)}
        className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.2em] text-jp-humo/60 transition-colors hover:text-jp-hielo"
      >
        <Lock className="h-3 w-3" aria-hidden="true" /> Administrador
      </button>
      <Dialog open={abierto} onOpenChange={cambiar}>
        <DialogContent className="max-h-[92vh] w-[calc(100vw-1.5rem)] max-w-4xl overflow-y-auto border-white/15 bg-neutral-950/95 p-4 text-jp-hielo sm:p-6">
          <DialogTitle className="font-display text-sm uppercase tracking-[0.25em]">
            Administrador · JP WISLEYS
          </DialogTitle>
          <DialogDescription className="sr-only">
            Panel privado de solicitudes. Requiere la llave maestra.
          </DialogDescription>
          {abierto ? <Panel /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function Panel() {
  const [token, setToken] = useState(leerToken);
  const salir = () => {
    guardarToken("");
    setToken("");
  };
  return token ? (
    <Solicitudes token={token} salir={salir} />
  ) : (
    <Entrada
      onEntrar={(t) => {
        guardarToken(t);
        setToken(t);
      }}
    />
  );
}

const MENSAJES_ENTRADA: Record<string, string> = {
  clave: "Llave incorrecta.",
  bloqueado: "Demasiados intentos. Espera 15 minutos e inténtalo de nuevo.",
  "no-configurado":
    "El administrador aún no tiene llave maestra. Define el secreto JP_MASTER_KEY (mínimo 10 caracteres).",
};

function Entrada({ onEntrar }: { onEntrar: (token: string) => void }) {
  const entrar = useServerFn(adminEntrar);
  const [clave, setClave] = useState("");
  const m = useMutation({
    mutationFn: (c: string) => entrar({ data: { clave: c } }),
    onSuccess: (r) => {
      if (r.ok) onEntrar(r.token);
    },
  });
  const motivo = m.data && !m.data.ok ? m.data.motivo : null;
  return (
    <form
      className="mx-auto grid w-full max-w-sm gap-4 py-6"
      onSubmit={(e) => {
        e.preventDefault();
        if (clave && !m.isPending) m.mutate(clave);
      }}
    >
      <p className="flex items-center gap-2 text-sm text-jp-plata">
        <KeyRound className="h-4 w-4 text-jp-champan" aria-hidden="true" /> Escribe la llave maestra
        para entrar.
      </p>
      <input
        type="password"
        autoComplete="current-password"
        aria-label="Llave maestra"
        className={CLASE_CAMPO}
        value={clave}
        onChange={(e) => setClave(e.target.value)}
        maxLength={200}
        autoFocus
      />
      {motivo ? (
        <p role="alert" className="text-sm text-red-300">
          {MENSAJES_ENTRADA[motivo]}
        </p>
      ) : null}
      {m.isError ? (
        <p role="alert" className="text-sm text-red-300">
          No se pudo conectar. Inténtalo de nuevo.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={!clave || m.isPending}
        className={`${BOTON_PRINCIPAL} disabled:opacity-50`}
      >
        {m.isPending ? "Verificando…" : "Entrar"}
      </button>
    </form>
  );
}

function Solicitudes({ token, salir }: { token: string; salir: () => void }) {
  const qc = useQueryClient();
  const listar = useServerFn(adminListar);
  const cambiar = useServerFn(adminCambiarEstado);
  const eliminar = useServerFn(adminEliminar);
  const reenviar = useServerFn(adminReenviar);
  const [vista, setVista] = useState<"contratos" | "contactos">("contratos");
  const [filtro, setFiltro] = useState<Estado | "todos">("todos");
  const [aviso, setAviso] = useState("");

  const lista = useQuery({
    queryKey: ["admin-lista", token],
    queryFn: () => listar({ data: { token } }),
    refetchInterval: 30000,
  });
  useEffect(() => {
    if (lista.data && !lista.data.ok && lista.data.motivo === "sesion") salir();
  }, [lista.data, salir]);

  const refrescar = () => qc.invalidateQueries({ queryKey: ["admin-lista", token] });
  const accion = useMutation({
    mutationFn: async (
      a:
        | { tipo: "estado"; tabla: Tabla; id: string; estado: Estado }
        | { tipo: "eliminar" | "reenviar"; tabla: Tabla; id: string },
    ) => {
      if (a.tipo === "estado")
        return cambiar({ data: { token, tabla: a.tabla, id: a.id, estado: a.estado } });
      if (a.tipo === "eliminar") return eliminar({ data: { token, tabla: a.tabla, id: a.id } });
      return reenviar({ data: { token, tabla: a.tabla, id: a.id } });
    },
    onSuccess: (r, a) => {
      if (!r.ok)
        setAviso(
          r.motivo === "sesion"
            ? "Tu sesión caducó."
            : a.tipo === "reenviar"
              ? "No se pudo reenviar. Revisa la configuración de WhatsApp."
              : "No se pudo completar la acción.",
        );
      else setAviso(a.tipo === "reenviar" ? "Reenviado a tu WhatsApp." : "");
      if (!r.ok && r.motivo === "sesion") salir();
      void refrescar();
    },
  });

  const d = lista.data && lista.data.ok ? lista.data : null;
  const nuevosC = d?.contratos.filter((x) => x.status === "nuevo").length ?? 0;
  const nuevosM = d?.contactos.filter((x) => x.status === "nuevo").length ?? 0;
  const pasa = (e: string) => filtro === "todos" || e === filtro;

  const pestana = (id: typeof vista, texto: string, nuevos: number) => (
    <button
      type="button"
      onClick={() => setVista(id)}
      aria-pressed={vista === id}
      className={`rounded-full border px-4 py-2 text-xs uppercase tracking-[0.15em] transition-colors ${vista === id ? "border-amber-300/60 bg-amber-300/15 text-jp-hielo" : "border-white/15 text-jp-plata hover:text-jp-hielo"}`}
    >
      {texto}
      {nuevos > 0 ? (
        <span className="ml-2 rounded-full bg-red-500 px-1.5 py-0.5 text-[10px] text-white">
          {nuevos}
        </span>
      ) : null}
    </button>
  );

  const borrar = (tabla: Tabla, id: string) => {
    if (window.confirm("¿Eliminar esta solicitud definitivamente?"))
      accion.mutate({ tipo: "eliminar", tabla, id });
  };
  const botones = (
    tabla: Tabla,
    id: string,
    estado: string,
    enviado: boolean,
    escribir: string | null,
  ) => (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Estado"
        value={estado}
        onChange={(e) =>
          accion.mutate({ tipo: "estado", tabla, id, estado: e.target.value as Estado })
        }
        className="min-h-10 rounded-full border border-white/20 bg-black/40 px-3 text-xs uppercase tracking-wider text-jp-hielo"
      >
        {ESTADOS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      {escribir ? (
        <a
          href={escribir}
          target="_blank"
          rel="noopener noreferrer"
          className={`${BOTON_VIDRIO} min-h-10 px-4 text-xs`}
        >
          <MessageCircle className="h-4 w-4" /> Escribir al cliente
        </a>
      ) : null}
      {!enviado ? (
        <button
          type="button"
          onClick={() => accion.mutate({ tipo: "reenviar", tabla, id })}
          disabled={accion.isPending}
          className={`${BOTON_VIDRIO} min-h-10 px-4 text-xs`}
        >
          <Send className="h-4 w-4" /> Reenviar a mi WhatsApp
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => borrar(tabla, id)}
        aria-label="Eliminar"
        className="ml-auto inline-flex min-h-10 items-center gap-1 rounded-full border border-red-400/40 px-3 text-xs text-red-300 hover:bg-red-500/10"
      >
        <Trash2 className="h-4 w-4" /> Eliminar
      </button>
    </div>
  );

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {pestana("contratos", "Contrataciones", nuevosC)}
        {pestana("contactos", "Mensajes", nuevosM)}
        <div className="ml-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => void lista.refetch()}
            aria-label="Actualizar"
            className={`${BOTON_VIDRIO} min-h-10 px-3 text-xs`}
          >
            <RefreshCw className={`h-4 w-4 ${lista.isFetching ? "animate-spin" : ""}`} />
          </button>
          <button type="button" onClick={salir} className={`${BOTON_VIDRIO} min-h-10 px-4 text-xs`}>
            <LogOut className="h-4 w-4" /> Salir
          </button>
        </div>
      </div>

      {d ? (
        <p className="text-xs text-jp-humo">
          Aviso automático a tu WhatsApp:{" "}
          {d.whatsappAuto ? (
            <span className="text-emerald-300">
              activo ({d.whatsappAuto === "meta" ? "WhatsApp Cloud API" : "CallMeBot"})
            </span>
          ) : (
            <span className="text-amber-200">
              no configurado — los clientes envían con el botón de WhatsApp
            </span>
          )}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por estado">
        {(["todos", ...ESTADOS] as const).map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => setFiltro(e)}
            aria-pressed={filtro === e}
            className={`rounded-full border px-3 py-1 text-[11px] uppercase tracking-wider ${filtro === e ? "border-white/60 bg-white/15 text-white" : "border-white/15 text-jp-plata"}`}
          >
            {e}
          </button>
        ))}
      </div>

      {aviso ? (
        <p role="status" className="text-sm text-amber-200">
          {aviso}
        </p>
      ) : null}
      {lista.isLoading ? <p className="text-sm text-jp-plata">Cargando…</p> : null}
      {lista.isError || (lista.data && !lista.data.ok && lista.data.motivo === "error") ? (
        <p role="alert" className="text-sm text-red-300">
          No se pudieron cargar las solicitudes. ¿Se aplicó la migración de la base de datos?
        </p>
      ) : null}

      {d && vista === "contratos" ? (
        <Lista vacio={d.contratos.filter((x) => pasa(x.status)).length === 0}>
          {d.contratos
            .filter((x) => pasa(x.status))
            .map((c: Contrato) => (
              <Tarjeta
                key={c.id}
                titulo={c.name}
                estado={c.status}
                fecha={cuando(c.created_at)}
                enviado={c.whatsapp_sent}
              >
                <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-jp-hielo">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-4 w-4 text-jp-champan" />{" "}
                    {textoFechaYmd(c.event_date)} · {c.start_time} · {c.duration}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-4 w-4 text-jp-champan" /> {c.venue}, {c.city}
                  </span>
                </p>
                <p className="text-sm text-jp-plata">
                  {c.event_type} ·{" "}
                  <strong className="text-jp-hielo">
                    {c.budget_total ? formatoCOP(c.budget_total) : "Se cotiza con JP"}
                  </strong>
                  {c.budget_total ? ` (anticipo ${formatoCOP(c.budget_total / 2)})` : ""}
                </p>
                <details className="text-sm text-jp-plata">
                  <summary className="cursor-pointer text-xs uppercase tracking-wider text-jp-humo">
                    Ver todos los datos
                  </summary>
                  <dl className="mt-2 grid gap-x-4 gap-y-1 sm:grid-cols-2">
                    <Dato k="WhatsApp" v={c.whatsapp} />
                    <Dato k="Empresa" v={c.company} />
                    <Dato k="País / Depto." v={`${c.country} · ${c.department}`} />
                    <Dato k="Dirección" v={c.address} />
                    <Dato k="Asistentes" v={c.attendees} />
                    <Dato k="Tarifa" v={c.tariff} />
                    <div className="sm:col-span-2">
                      <Dato k="Observaciones" v={c.notes} />
                    </div>
                  </dl>
                </details>
                {botones(
                  "contract_requests",
                  c.id,
                  c.status,
                  c.whatsapp_sent,
                  enlaceWhatsapp(
                    c.whatsapp,
                    `Hola ${c.name}, soy JP WISLEYS. Recibí tu solicitud para el ${textoFechaYmd(c.event_date)} en ${c.venue}. `,
                  ),
                )}
              </Tarjeta>
            ))}
        </Lista>
      ) : null}

      {d && vista === "contactos" ? (
        <Lista vacio={d.contactos.filter((x) => pasa(x.status)).length === 0}>
          {d.contactos
            .filter((x) => pasa(x.status))
            .map((c: Contacto) => (
              <Tarjeta
                key={c.id}
                titulo={c.name}
                estado={c.status}
                fecha={cuando(c.created_at)}
                enviado={c.whatsapp_sent}
              >
                <p className="text-sm text-jp-plata">
                  {c.whatsapp
                    ? `WhatsApp: ${c.whatsapp}`
                    : c.email
                      ? `Correo (registro anterior): ${c.email}`
                      : "Sin número registrado"}
                </p>
                {c.message ? (
                  <p className="whitespace-pre-wrap break-words text-sm text-jp-humo">
                    Mensaje de registro anterior: {c.message}
                  </p>
                ) : null}
                {botones(
                  "contact_submissions",
                  c.id,
                  c.status,
                  c.whatsapp_sent,
                  c.whatsapp
                    ? enlaceWhatsapp(
                        c.whatsapp,
                        `Hola ${c.name}, soy JP WISLEYS. Recibí tu mensaje. `,
                      )
                    : null,
                )}
              </Tarjeta>
            ))}
        </Lista>
      ) : null}
    </div>
  );
}

function Lista({ vacio, children }: { vacio: boolean; children: ReactNode }) {
  return vacio ? (
    <p className="py-8 text-center text-sm text-jp-humo">No hay solicitudes en esta vista.</p>
  ) : (
    <div className="grid gap-3">{children}</div>
  );
}

function Dato({ k, v }: { k: string; v: string | null | undefined }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] uppercase tracking-wider text-jp-humo">{k}</dt>
      <dd className="break-words text-jp-hielo">{v && v.trim() ? v : "—"}</dd>
    </div>
  );
}

function Tarjeta({
  titulo,
  estado,
  fecha,
  enviado,
  children,
}: {
  titulo: string;
  estado: string;
  fecha: string;
  enviado: boolean;
  children: ReactNode;
}) {
  const color =
    COLOR_ESTADO[(ESTADOS as readonly string[]).includes(estado) ? (estado as Estado) : "nuevo"];
  return (
    <article className="grid gap-3 rounded-2xl border border-white/12 bg-white/[0.04] p-4">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="min-w-0 break-words text-base font-semibold text-jp-hielo">{titulo}</h3>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-[10px] uppercase tracking-wider ${color}`}
        >
          {estado}
        </span>
        <span className="ml-auto text-xs text-jp-humo">{fecha}</span>
      </header>
      {children}
      <p className="flex items-center gap-1 text-[11px] text-jp-humo">
        {enviado ? (
          <>
            <Check className="h-3 w-3 text-emerald-300" /> Avisado a tu WhatsApp
          </>
        ) : (
          "Aviso a tu WhatsApp pendiente"
        )}
      </p>
    </article>
  );
}
