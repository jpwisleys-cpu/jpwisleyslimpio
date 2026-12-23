import { Suspense, lazy, useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { LogOut, Settings, ShieldCheck, X } from "lucide-react";
import { adminEntrar } from "@/lib/admin-clave.functions";
import { adminYo } from "@/lib/admin.functions";
import { borrarTokenAdmin, guardarTokenAdmin, leerTokenAdmin } from "@/lib/admin-sesion";

// El administrador se carga solo cuando se necesita: el público de la tienda no lo descarga.
const PanelMusica = lazy(() => import("./PanelMusicaAdmin"));

type Paso = "cerrado" | "clave" | "verificando" | "panel";

/**
 * Botón «Configuración» de la cabecera de la tienda.
 * Menú → «Modo administrador» → llave maestra (la misma de /admin) → Music Manager a pantalla completa.
 */
export function ConfiguracionTienda() {
  const qc = useQueryClient();
  const [menu, setMenu] = useState(false);
  const [paso, setPaso] = useState<Paso>("cerrado");
  const [conSesion, setConSesion] = useState(false);
  const [aviso, setAviso] = useState("");
  const caja = useRef<HTMLDivElement>(null);

  useEffect(() => setConSesion(leerTokenAdmin() !== null), []);

  // Cerrar el menú al pulsar fuera o con Escape
  useEffect(() => {
    if (!menu) return;
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setMenu(false);
    };
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("pointerdown", fuera);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fuera);
      document.removeEventListener("keydown", tecla);
    };
  }, [menu]);

  // Bloquear el scroll de la tienda mientras hay algo del administrador abierto
  useEffect(() => {
    if (paso === "cerrado") return;
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = antes;
    };
  }, [paso]);

  const abrirAdmin = async () => {
    setMenu(false);
    setAviso("");
    if (!leerTokenAdmin()) {
      setPaso("clave");
      return;
    }
    setPaso("verificando");
    try {
      await adminYo();
      setConSesion(true);
      setPaso("panel");
    } catch {
      borrarTokenAdmin();
      setConSesion(false);
      setAviso("Tu sesión caducó o la llave cambió. Entra de nuevo.");
      setPaso("clave");
    }
  };

  const cerrarPanel = () => {
    setPaso("cerrado");
    // La tienda recoge al instante los cambios hechos en el administrador
    void qc.invalidateQueries();
  };

  const salirAdmin = () => {
    borrarTokenAdmin();
    setConSesion(false);
    cerrarPanel();
  };

  return (
    <div className="jps-cfg" ref={caja}>
      <button
        type="button"
        className="jps-cfg-btn"
        aria-label="Configuración"
        aria-haspopup="menu"
        aria-expanded={menu}
        onClick={() => setMenu((v) => !v)}
      >
        <Settings size={17} />
      </button>

      {menu && (
        <div className="jps-cfg-menu" role="menu" aria-label="Configuración de la tienda">
          <p>Configuración</p>
          <button type="button" role="menuitem" onClick={() => void abrirAdmin()}>
            <ShieldCheck size={16} />
            <span>
              Modo administrador
              <small>{conSesion ? "Sesión activa" : "Requiere llave maestra"}</small>
            </span>
          </button>
          {conSesion && (
            <button type="button" role="menuitem" onClick={salirAdmin}>
              <LogOut size={16} />
              <span>
                Cerrar sesión de administrador
                <small>Vuelve al modo público</small>
              </span>
            </button>
          )}
        </div>
      )}

      {paso === "clave" &&
        createPortal(
          <DialogoClave
            aviso={aviso}
            alCerrar={() => setPaso("cerrado")}
            alEntrar={() => {
              setConSesion(true);
              setPaso("panel");
            }}
          />,
          document.body,
        )}

      {paso === "verificando" &&
        createPortal(
          <div className="jps-adm-velo" role="status">
            <p>Verificando sesión…</p>
          </div>,
          document.body,
        )}

      {paso === "panel" &&
        createPortal(
          <div className="jps-adm cc-raiz" role="dialog" aria-modal="true" aria-label="Modo administrador">
            <div className="cc-fondo" aria-hidden="true" />
            <div className="jps-adm-bar">
              <span>
                <ShieldCheck size={15} /> Modo administrador
              </span>
              <div>
                <button type="button" className="cc-boton" onClick={salirAdmin}>
                  <LogOut size={14} /> Salir
                </button>
                <button type="button" className="cc-boton cc-primario" onClick={cerrarPanel}>
                  <X size={14} /> Volver a la tienda
                </button>
              </div>
            </div>
            <div className="jps-adm-cuerpo">
              <Suspense fallback={<p className="jps-adm-cargando">Cargando administrador…</p>}>
                <PanelMusica />
              </Suspense>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function DialogoClave({
  aviso,
  alCerrar,
  alEntrar,
}: {
  aviso: string;
  alCerrar: () => void;
  alEntrar: () => void;
}) {
  const [clave, setClave] = useState("");
  const [estado, setEstado] = useState<"idle" | "enviando" | "error">("idle");
  const [msg, setMsg] = useState(aviso);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    campo.current?.focus();
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && alCerrar();
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [alCerrar]);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEstado("enviando");
    try {
      const r = await adminEntrar({ data: { clave } });
      if (r.ok) {
        guardarTokenAdmin(r.token, r.expira);
        setClave("");
        alEntrar();
        return;
      }
      setEstado("error");
      setMsg(
        r.motivo === "bloqueado"
          ? "Demasiados intentos. Espera 15 minutos."
          : r.motivo === "no-configurado"
            ? "Falta el secreto JP_MASTER_KEY (mínimo 10 caracteres)."
            : "Llave incorrecta.",
      );
    } catch {
      setEstado("error");
      setMsg("No se pudo conectar. Inténtalo de nuevo.");
    }
  };

  return (
    <div
      className="jps-adm-velo"
      onPointerDown={(e) => e.target === e.currentTarget && alCerrar()}
    >
      <form
        className="jps-adm-clave"
        onSubmit={enviar}
        role="dialog"
        aria-modal="true"
        aria-label="Acceso de administrador"
      >
        <button type="button" className="jps-adm-x" aria-label="Cerrar" onClick={alCerrar}>
          <X size={16} />
        </button>
        <ShieldCheck size={26} />
        <h2>Modo administrador</h2>
        <p>Introduce la llave maestra para gestionar la tienda.</p>
        <input
          ref={campo}
          type="password"
          required
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          autoComplete="current-password"
          placeholder="Llave maestra"
        />
        <button type="submit" disabled={estado === "enviando"}>
          {estado === "enviando" ? "Entrando…" : "Entrar"}
        </button>
        {msg && (
          <p role="alert" className="jps-adm-error">
            {msg}
          </p>
        )}
      </form>
    </div>
  );
}
