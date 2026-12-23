import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { MovimientoIntenso, type NivelJP } from "./MovimientoIntenso";

const MovimientoJP = createContext(false);
export const useMovimientoJP = () => useContext(MovimientoJP);

/** Permite activar o pausar las animaciones desde otros componentes (p. ej. el menú lateral). */
interface ControlMovimiento {
  activo: boolean;
  cambiar: (activo: boolean) => void;
}
const ControlMovimientoJP = createContext<ControlMovimiento>({ activo: false, cambiar: () => {} });
export const useControlMovimientoJP = () => useContext(ControlMovimientoJP);

const SUPERFICIES =
  ".glass, .cristal-sub, .banner-social, .billete, .titulo-cristal, .jp-luz-tarjeta";

const INCLINABLES = "article.glass, li.glass, .billete, .banner-social";

const ORDEN: NivelJP[] = ["alto", "medio", "bajo"];

/** Nivel inicial según el equipo: PC con mouse > móvil normal > móvil justo o con ahorro de datos. */
function detectarNivel(): NivelJP {
  if (typeof window === "undefined") return "medio";
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  const tactil = window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 900;
  const justo =
    (nav.deviceMemory ?? 8) <= 3 ||
    (nav.hardwareConcurrency ?? 8) <= 4 ||
    nav.connection?.saveData === true;
  // En pantallas táctiles priorizamos desplazamiento estable sobre efectos de movimiento continuo.
  if (tactil) return "bajo";
  return justo ? "medio" : "alto";
}

// All browser work stays inside effects; decorative layers never intercept controls.
export function AnimacionesJP({ children }: { children: ReactNode }) {
  const raiz = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState(false);
  const [nivel, setNivel] = useState<NivelJP>("medio"); // igual que el servidor; el efecto ajusta el nivel real al montar

  // Nivel inicial y ajuste automático: si al desplazarse hay cuadros lentos, baja un escalón (nunca sube).
  useEffect(() => {
    const inicial = detectarNivel();
    setNivel(inicial);
    // El muestreo de cuadros solo aporta valor en equipos que ejecutan el sistema de movimiento.
    if (inicial === "bajo") return;
    let ultimo = 0,
      lentos = 0,
      total = 0,
      raf = 0,
      activoScroll = 0;
    const medir = (ahora: number) => {
      if (ultimo) {
        total++;
        if (ahora - ultimo > 34) lentos++;
      }
      ultimo = ahora;
      if (total >= 90) {
        if (lentos / total > 0.35)
          setNivel((n) => ORDEN[Math.min(ORDEN.length - 1, ORDEN.indexOf(n) + 1)] ?? n);
        total = 0;
        lentos = 0;
      }
      raf = performance.now() - activoScroll < 160 ? requestAnimationFrame(medir) : 0;
      if (!raf) ultimo = 0;
    };
    const alScroll = () => {
      activoScroll = performance.now();
      if (!raf) raf = requestAnimationFrame(medir);
    };
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", alScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  useEffect(() => {
    const preferencia = window.matchMedia("(prefers-reduced-motion: reduce)");
    const actualizar = () => setActivo(!preferencia.matches);
    actualizar();
    preferencia.addEventListener("change", actualizar);
    return () => preferencia.removeEventListener("change", actualizar);
  }, []);

  useEffect(() => {
    const contenedor = raiz.current;
    if (!contenedor || !activo) return;
    const titulo = contenedor.querySelector<HTMLElement>("#inicio .titulo-cristal");
    let seleccionado: HTMLElement | null = null;
    let cursorFrame = 0;
    let destinoX = window.innerWidth / 2;
    let destinoY = window.innerHeight / 2;
    let cursorX = destinoX;
    let cursorY = destinoY;

    const soltar = () => {
      if (seleccionado) seleccionado.style.removeProperty("rotate");
      seleccionado = null;
    };
    let antes = 0;
    const suavizarCursor = (ahora: number) => {
      const paso = 1 - Math.exp(-Math.min(64, antes ? ahora - antes : 16) / 140);
      antes = ahora;
      cursorX += (destinoX - cursorX) * paso;
      cursorY += (destinoY - cursorY) * paso;
      if (titulo)
        titulo.style.translate = `${(0.5 - cursorX / window.innerWidth) * 24}px ${(0.5 - cursorY / window.innerHeight) * 24}px`;
      cursorFrame =
        Math.abs(destinoX - cursorX) + Math.abs(destinoY - cursorY) > 0.5
          ? requestAnimationFrame(suavizarCursor)
          : 0;
      if (!cursorFrame) antes = 0;
    };
    const alCursor = (evento: PointerEvent) => {
      if (evento.pointerType !== "mouse") return;
      destinoX = evento.clientX;
      destinoY = evento.clientY;
      if (!cursorFrame) cursorFrame = requestAnimationFrame(suavizarCursor);
      const objetivo =
        evento.target instanceof Element ? evento.target.closest<HTMLElement>(SUPERFICIES) : null;
      if (objetivo !== seleccionado) soltar();
      if (!objetivo || !contenedor.contains(objetivo)) return;
      seleccionado = objetivo;
      const caja = objetivo.getBoundingClientRect();
      const x = evento.clientX - caja.left;
      const y = evento.clientY - caja.top;
      if (objetivo.matches(INCLINABLES) && caja.width && caja.height) {
        const horizontal = x / caja.width - 0.5;
        const vertical = y / caja.height - 0.5;
        objetivo.style.rotate = `${-vertical} ${horizontal} 0 ${Math.min(1, Math.hypot(horizontal, vertical) * 2) * 11}deg`;
      }
    };
    const alSalir = () => {
      soltar();
    };
    const entradas = new Set<Animation>();
    const alNavegar = (evento: MouseEvent) => {
      const enlace =
        evento.target instanceof Element
          ? evento.target.closest<HTMLAnchorElement>("a[href^='#']")
          : null;
      const id = enlace?.getAttribute("href")?.slice(1);
      const seccion = id ? document.getElementById(id)?.firstElementChild : null;
      if (!seccion) return;
      const animacion = seccion.animate(
        [
          { opacity: 0, translate: "0 24px" },
          { opacity: 1, translate: "0 0" },
        ],
        { duration: 500, delay: 150, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" },
      );
      entradas.add(animacion);
      animacion.onfinish = () => entradas.delete(animacion);
    };
    const raton =
      nivel === "alto" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    contenedor.addEventListener("click", alNavegar);
    if (raton) {
      contenedor.addEventListener("pointermove", alCursor, { passive: true });
      contenedor.addEventListener("pointerleave", alSalir);
    }
    return () => {
      contenedor.removeEventListener("click", alNavegar);
      contenedor.removeEventListener("pointermove", alCursor);
      contenedor.removeEventListener("pointerleave", alSalir);
      cancelAnimationFrame(cursorFrame);
      entradas.forEach((animacion) => animacion.cancel());
      seleccionado?.style.removeProperty("rotate");
      titulo?.style.removeProperty("translate");
    };
  }, [activo, nivel]);

  const control = useMemo<ControlMovimiento>(() => ({ activo, cambiar: setActivo }), [activo]);

  return (
    <MovimientoJP.Provider value={activo}>
      <ControlMovimientoJP.Provider value={control}>
        <div
          ref={raiz}
          className="jp-escena min-h-screen bg-jp-negro text-jp-hielo"
          data-jp-motion={activo ? "active" : "paused"}
          data-jp-nivel={nivel}
        >
          {nivel === "alto" ? (
            <div className="jp-ambiente" aria-hidden="true">
              <i className="jp-mancha jp-mancha-oro" />
              <i className="jp-mancha jp-mancha-roja" />
            </div>
          ) : null}
          {children}
          {activo && nivel !== "bajo" ? <MovimientoIntenso raiz={raiz} nivel={nivel} /> : null}
        </div>
      </ControlMovimientoJP.Provider>
    </MovimientoJP.Provider>
  );
}
