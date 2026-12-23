import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  Bell,
  Disc3,
  Gauge,
  Grid2x2,
  LogOut,
  Printer,
  RefreshCw,
  SlidersHorizontal,
} from "lucide-react";
import {
  QueryClientProvider,
  onlineManager,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";
import { borrarTokenAdmin, leerTokenAdmin } from "@/lib/admin-sesion";
import { adminYo } from "@/lib/admin.functions";
import { AdminLogin } from "./AdminLogin";
import { Audiencia } from "./Audiencia";
import { CentroGestion, Finanzas } from "./CentroGestion";
import { Clientes } from "./Clientes";
import { DjControlCenter } from "./DjControlCenter";
import { ClientesCRM } from "./ClientesCRM";
import { GestionLeads } from "./GestionLeads";
import { Notificaciones } from "./Notificaciones";
import { MusicManager } from "./MusicManager";
import { Reportes } from "./Reportes";
import { Resumen } from "./Resumen";
import { PanelApariencia, RuedaPeriodo, useApariencia } from "./controles";
import { useNotificaciones } from "./datos";
import { crearClienteDemo } from "./datos-demo";
import { MODULOS, MODULOS_MOVIL, type Modulo, type Tab } from "./modulos";
import { BotonSec, Cargando } from "./ui";
import "./control-center.css";

const PERIODOS: [number, string][] = [
  [7, "7 días"],
  [30, "30 días"],
  [90, "90 días"],
  [365, "12 meses"],
];

export function AdminApp() {
  const [conSesion, setConSesion] = useState<boolean | undefined>(undefined);
  useEffect(() => setConSesion(leerTokenAdmin() !== null), []);
  const [vistaPrevia, setVistaPrevia] = useState(false);
  const salir = () => {
    borrarTokenAdmin();
    setConSesion(false);
  };

  const yo = useQuery({
    queryKey: ["admin", "yo", conSesion],
    queryFn: () => adminYo(),
    enabled: conSesion === true,
    retry: false,
  });

  if (conSesion === undefined)
    return (
      <Fondo>
        <Cargando />
      </Fondo>
    );
  if (!conSesion && vistaPrevia) return <VistaPrevia salir={() => setVistaPrevia(false)} />;
  if (!conSesion)
    return (
      <Fondo>
        <AdminLogin
          onEntrar={() => setConSesion(true)}
          onVistaPrevia={() => setVistaPrevia(true)}
        />
      </Fondo>
    );
  if (yo.isLoading)
    return (
      <Fondo>
        <Cargando />
      </Fondo>
    );
  if (yo.error) {
    return (
      <Fondo>
        <div className="mx-auto max-w-md px-5 py-20 text-center">
          <p className="font-display text-xl font-bold uppercase text-jp-hielo">Sesión no válida</p>
          <p className="mt-2 text-sm text-jp-plata">
            Tu sesión caducó o la llave cambió. Entra de nuevo con la llave maestra.
          </p>
          <div className="mt-4">
            <BotonSec onClick={salir}>Volver a entrar</BotonSec>
          </div>
        </div>
      </Fondo>
    );
  }
  return (
    <Fondo>
      <Panelcontrol correo="Llave maestra" salir={salir} />
    </Fondo>
  );
}

/** Muestra todo el panel con datos de ejemplo, sin servidor ni base de datos (nada se guarda). */
function VistaPrevia({ salir }: { salir: () => void }) {
  const [cliente, setCliente] = useState<QueryClient | null>(null);
  useEffect(() => {
    onlineManager.setOnline(false);
    setCliente(crearClienteDemo());
    return () => onlineManager.setOnline(true);
  }, []);
  if (!cliente)
    return (
      <Fondo>
        <Cargando />
      </Fondo>
    );
  return (
    <QueryClientProvider client={cliente}>
      <Fondo>
        <Panelcontrol correo="Vista previa con datos de ejemplo" salir={salir} demo />
      </Fondo>
    </QueryClientProvider>
  );
}

const Fondo = ({ children }: { children: React.ReactNode }) => (
  <div className="cc-raiz">
    <div className="cc-fondo" aria-hidden="true" />
    {children}
  </div>
);

export function Panelcontrol({
  correo,
  salir,
  demo = false,
}: {
  correo: string;
  salir: () => void;
  demo?: boolean;
}) {
  const [tab, setTab] = useState<Tab>("resumen");
  // Tras el login se abre el DJ Control Center; al activar un canal se abre su módulo.
  const [inicio, setInicio] = useState(true);
  const [ultimo, setUltimo] = useState<Tab | null>(null);
  const [dias, setDias] = useState(30);
  const [menu, setMenu] = useState(false);
  const [ajustes, setAjustes] = useState(false);
  const [ap, cambiarAp] = useApariencia();
  const { data: notifs } = useNotificaciones();
  const qc = useQueryClient();
  const arriba = useRef<HTMLDivElement>(null);
  const sinLeer = notifs?.sinLeer ?? 0;
  const conPeriodo = tab === "resumen" || tab === "audiencia";
  const modulo = MODULOS.find((m) => m.id === tab)!;

  const irA = (id: Tab) => {
    setTab(id);
    setUltimo(id);
    setInicio(false);
    setMenu(false);
    arriba.current?.scrollIntoView?.({ block: "start" });
  };
  const irInicio = () => {
    setInicio(true);
    setMenu(false);
    arriba.current?.scrollIntoView?.({ block: "start" });
  };

  const item = (m: Modulo) => (
    <button
      key={m.id}
      type="button"
      onClick={() => irA(m.id)}
      aria-current={tab === m.id ? "page" : undefined}
      aria-label={m.nombre}
      title={m.nombre}
      className="cc-item"
      style={{ "--tono": m.color } as CSSProperties}
    >
      <span className="cc-icono" style={{ "--tono": m.color } as CSSProperties}>
        <m.icono size={18} aria-hidden="true" />
      </span>
      <span className="cc-nombre">{m.nombre}</span>
      {m.id === "notificaciones" && sinLeer > 0 && <span className="cc-globo">{sinLeer}</span>}
    </button>
  );

  if (inicio) {
    return (
      <div
        ref={arriba}
        className={`cc-shell dj-inicio ${ap.compacta ? "cc-compacta" : ""} ${ap.ayudas ? "" : "cc-sin-ayudas"} ${ap.animaciones ? "" : "cc-sin-animaciones"}`}
        style={
          {
            "--cc-acento": "#22d3ee",
            "--cc-vidrio": (ap.vidrio / 1000).toFixed(3),
            "--cc-luz": ap.luz / 100,
          } as CSSProperties
        }
      >
        <div
          className="cc-fondo"
          aria-hidden="true"
          style={{ "--cc-acento": "#22d3ee", "--cc-luz": ap.luz / 100 } as CSSProperties}
        />
        <DjControlCenter
          correo={correo}
          demo={demo}
          dias={dias}
          periodos={PERIODOS}
          onDias={setDias}
          irA={irA}
          ultimo={ultimo}
          ap={ap}
          cambiarAp={cambiarAp}
          salir={salir}
        />
      </div>
    );
  }

  return (
    <div
      ref={arriba}
      className={`cc-shell ${ap.compacta ? "cc-compacta" : ""} ${ap.ayudas ? "" : "cc-sin-ayudas"} ${ap.animaciones ? "" : "cc-sin-animaciones"}`}
      style={
        {
          "--cc-acento": modulo.color,
          "--cc-vidrio": (ap.vidrio / 1000).toFixed(3),
          "--cc-luz": ap.luz / 100,
        } as CSSProperties
      }
    >
      {/* El fondo toma el color del módulo activo */}
      <div
        className="cc-fondo"
        aria-hidden="true"
        style={{ "--cc-acento": modulo.color, "--cc-luz": ap.luz / 100 } as CSSProperties}
      />
      <nav className="cc-panel cc-lateral print:hidden" aria-label="Secciones del administrador">
        <button
          type="button"
          onClick={irInicio}
          aria-label="Control Center"
          title="Control Center"
          className="cc-item"
          style={{ "--tono": "#22d3ee" } as CSSProperties}
        >
          <span className="cc-icono" style={{ "--tono": "#22d3ee" } as CSSProperties}>
            <Gauge size={18} aria-hidden="true" />
          </span>
          <span className="cc-nombre">Control Center</span>
        </button>
        {MODULOS.map(item)}
      </nav>

      <div className="min-w-0 space-y-4">
        {demo && (
          <p className="cc-panel px-4 py-3 text-xs text-(--cc-acento) print:hidden">
            Vista previa: todos los números y registros son de ejemplo. Nada se guarda ni se lee de
            la base de datos.
          </p>
        )}
        <header className="cc-panel flex flex-wrap items-center justify-between gap-3 p-3 print:hidden">
          <div className="flex min-w-0 items-center gap-3">
            <span className="cc-icono !h-11 !w-11">
              <Disc3 size={20} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="font-display text-xs font-bold uppercase tracking-[0.18em] sm:text-sm">
                JP Wisleys <span className="text-(--cc-acento)">Control Center</span>
              </p>
              <p className="truncate text-xs text-(--cc-suave)">{correo}</p>
            </div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={irInicio}
              aria-label="Volver al DJ Control Center"
              className="cc-boton dj-volver"
            >
              <Gauge size={15} />
              <span className="hidden sm:inline">Control Center</span>
            </button>
            <button
              type="button"
              onClick={() => irA("notificaciones")}
              aria-label={`Notificaciones: ${sinLeer} sin leer`}
              className="cc-boton relative !px-3"
            >
              <Bell size={15} />
              {sinLeer > 0 && <span className="cc-globo !-right-1 !-top-1">{sinLeer}</span>}
            </button>
            <button
              type="button"
              onClick={() => setAjustes((v) => !v)}
              aria-label="Apariencia"
              aria-expanded={ajustes}
              className="cc-boton !px-3"
            >
              <SlidersHorizontal size={15} />
            </button>
            <button
              type="button"
              onClick={() => void qc.invalidateQueries({ queryKey: ["admin"] })}
              aria-label="Actualizar"
              className="cc-boton !px-3"
            >
              <RefreshCw size={15} />
            </button>
            <button type="button" onClick={salir} className="cc-boton" aria-label="Salir">
              <LogOut size={15} />
              <span className="hidden sm:inline">Salir</span>
            </button>
          </div>
        </header>

        {ajustes && <PanelApariencia ap={ap} cambiar={cambiarAp} />}

        <div className="flex flex-wrap items-end justify-between gap-4 px-1">
          <div className="min-w-0 max-w-2xl">
            <h1 className="cc-titulo font-display text-3xl font-bold tracking-tight">
              {modulo.nombre}
            </h1>
            <p className="mt-2 text-sm text-jp-plata">{modulo.descripcion}</p>
            <p className="cc-ayuda mt-2 print:hidden">{modulo.ayuda}</p>
          </div>
          {conPeriodo && (
            <div className="flex flex-wrap items-center gap-4 print:hidden">
              <RuedaPeriodo opciones={PERIODOS} valor={dias} onCambiar={setDias} />
              <button type="button" onClick={() => window.print()} className="cc-boton">
                <Printer size={15} /> Imprimir / PDF
              </button>
            </div>
          )}
        </div>

        <main key={tab} className="cc-entra min-w-0">
          {tab === "resumen" && <Resumen dias={dias} irA={irA} />}
          {tab === "audiencia" && <Audiencia dias={dias} />}
          {tab === "propuestas" && <GestionLeads tipo="propuestas" />}
          {tab === "mensajes" && <GestionLeads tipo="mensajes" />}
          {tab === "crm" && <ClientesCRM />}
          {tab === "contactos" && <Clientes />}
          {tab === "comercial" && <CentroGestion key="comercial" grupo="comercial" />}
          {tab === "finanzas" && <Finanzas />}
          {tab === "contenido" && <CentroGestion key="contenido" grupo="contenido" />}
          {tab === "crecimiento" && <CentroGestion key="crecimiento" grupo="crecimiento" />}
          {tab === "reportes" && <Reportes />}
          {tab === "notificaciones" && <Notificaciones irA={irA} />}
          {tab === "musica" && <MusicManager />}
        </main>
      </div>

      {menu && (
        <nav className="cc-panel cc-hoja print:hidden" aria-label="Todas las secciones">
          {MODULOS.map(item)}
        </nav>
      )}
      <nav className="cc-panel cc-movil print:hidden" aria-label="Accesos rápidos">
        {MODULOS_MOVIL.map((id) => {
          const m = MODULOS.find((x) => x.id === id)!;
          return (
            <button
              key={id}
              type="button"
              onClick={() => irA(id)}
              aria-current={tab === id ? "page" : undefined}
            >
              <m.icono size={20} style={{ color: m.color }} aria-hidden="true" />
              {m.nombre}
            </button>
          );
        })}
        <button type="button" onClick={() => setMenu((v) => !v)} aria-expanded={menu}>
          <Grid2x2 size={20} aria-hidden="true" />
          Más
          {sinLeer > 0 && <span className="cc-globo">{sinLeer}</span>}
        </button>
      </nav>
    </div>
  );
}
