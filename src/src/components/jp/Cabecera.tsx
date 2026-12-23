import { useEffect, useRef, useState } from "react";
import { Home, Menu, Store } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SECCIONES, urlWhatsapp } from "@/lib/datos-jp";
import { Logo } from "./ui-jp";
import { IconoRed } from "./IconoRed";
import { AjustesMenu } from "./AjustesMenu";

const MENSAJE_WA_RAPIDO = "Hola JP, quiero información para contratarte.";

export function Cabecera() {
  const cab = useRef<HTMLElement | null>(null);
  const [activa, setActiva] = useState<string>("inicio");
  const [abierto, setAbierto] = useState(false);
  const menu = useRef<HTMLUListElement | null>(null);
  const [pastilla, setPastilla] = useState({ left: 0, width: 0 });

  useEffect(() => {
    const medir = () => {
      const a = menu.current?.querySelector<HTMLAnchorElement>(`a[href="#${activa}"]`);
      setPastilla(
        a ? { left: a.offsetLeft - 8, width: a.offsetWidth + 16 } : { left: 0, width: 0 },
      );
    };
    medir();
    window.addEventListener("resize", medir);
    void document.fonts?.ready.then(medir);
    return () => window.removeEventListener("resize", medir);
  }, [activa]);

  useEffect(() => {
    // La cabecera se desvanece de forma progresiva: el progreso (0..1) se escribe como variable CSS,
    // sin re-render de React, para no penalizar el scroll en móvil.
    const el = cab.current;
    let raf = 0;
    const pintar = () => {
      raf = 0;
      if (!el) return;
      const p = Math.min(1, Math.max(0, window.scrollY / 220));
      el.style.setProperty("--cab-p", p.toFixed(3));
      el.dataset["oculta"] = p > 0.85 ? "true" : "false";
    };
    const alScroll = () => {
      if (!raf) raf = requestAnimationFrame(pintar);
    };
    pintar();
    window.addEventListener("scroll", alScroll, { passive: true });
    const obs = new IntersectionObserver(
      (entradas) => {
        for (const e of entradas) if (e.isIntersecting) setActiva(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    SECCIONES.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => {
      window.removeEventListener("scroll", alScroll);
      if (raf) cancelAnimationFrame(raf);
      obs.disconnect();
    };
  }, []);

  return (
    <>
      <header ref={cab} className="cab-dinamica fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6">
        <nav
          aria-label="Principal"
          className="cabecera-cristal cabecera-top mx-auto flex max-w-6xl items-center justify-between rounded-full border px-4 py-2.5 sm:px-6"
        >
          <a href="#inicio" aria-label="JP WISLEYS inicio" className="cab-fade text-sm">
            <Logo />
          </a>
          <a
            href="#solicitud"
            className="boton-contrataciones cab-fade min-w-0 flex-1 truncate rounded-full px-3 py-2.5 text-center text-[12px] font-medium uppercase tracking-[0.14em] text-jp-hielo sm:mx-3 sm:flex-none sm:px-6 sm:text-sm lg:hidden xl:block xl:text-xs"
          >
            Contrataciones…
          </a>
          <ul ref={menu} className="cab-fade relative hidden items-center gap-4 lg:flex">
            <li
              aria-hidden="true"
              className="pointer-events-none absolute -inset-y-2 rounded-full bg-white/10 shadow-[inset_0_1px_0_rgb(255_255_255/0.3)] transition-all duration-500"
              style={{
                left: pastilla.left,
                width: pastilla.width,
                opacity: pastilla.width ? 1 : 0,
              }}
            />
            {SECCIONES.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  className={`relative whitespace-nowrap text-[11px] uppercase tracking-[0.12em] transition-colors hover:text-jp-hielo ${
                    activa === s.id ? "text-jp-hielo" : "text-jp-humo"
                  }`}
                >
                  {s.etiqueta}
                  <span
                    className={`absolute -bottom-1.5 left-0 h-px bg-jp-champan transition-all duration-300 ${
                      activa === s.id ? "w-full" : "w-0"
                    }`}
                  />
                </a>
              </li>
            ))}
          </ul>
          <div className="flex shrink-0 items-center gap-2 lg:pl-3">
            <Sheet open={abierto} onOpenChange={setAbierto}>
              <SheetTrigger asChild>
                <button
                  type="button"
                  aria-label="Abrir menú"
                  className="glass flex h-10 w-10 items-center justify-center rounded-full text-jp-hielo"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </SheetTrigger>
              <SheetContent
                side="right"
                className="overflow-y-auto border-white/10 bg-jp-negro/95 text-jp-hielo backdrop-blur-xl"
              >
                <SheetTitle className="sr-only">Menú</SheetTitle>
                <div className="mt-10 flex flex-col gap-1">
                  {SECCIONES.map((s) => (
                    <a
                      key={s.id}
                      href={`#${s.id}`}
                      onClick={() => setAbierto(false)}
                      className={`rounded-xl px-4 py-3 text-sm uppercase tracking-[0.25em] ${
                        activa === s.id ? "bg-white/10 text-jp-hielo" : "text-jp-plata"
                      }`}
                    >
                      {s.etiqueta}
                    </a>
                  ))}
                </div>
                <AjustesMenu />
              </SheetContent>
            </Sheet>
          </div>
        </nav>
      </header>
      <nav
        aria-label="Acciones rápidas"
        className="barra-inferior pointer-events-none fixed inset-x-0 z-50 flex justify-center"
      >
        <div className="glass capsula-cristal pointer-events-auto flex w-full max-w-[27rem] items-center justify-between gap-1 rounded-full p-1.5 sm:gap-2">
          <a
            href="#inicio"
            aria-label="Ir al inicio"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-jp-hielo transition-colors hover:bg-white/10"
          >
            <Home className="h-5 w-5" aria-hidden="true" />
          </a>
          <a
            href={urlWhatsapp(MENSAJE_WA_RAPIDO)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Escribir por WhatsApp"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/10"
          >
            <IconoRed nombre="WhatsApp" compacto />
          </a>
          <Link
            to="/store"
            aria-label="Abrir tienda musical JP Wisleys"
            title="JP WISLEYS MULTIMEDIA STORE"
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-jp-champan/40 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-jp-hielo transition-all hover:bg-white/10 active:scale-95">
            <Store className="h-4 w-4 text-jp-champan" aria-hidden="true" />
            <span>Tienda</span>
          </Link>
          <a
            href="#solicitud"
            aria-label="Contratar"
            className="shrink-0 rounded-full bg-jp-hielo px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-jp-negro transition-all hover:bg-white active:scale-95"
          >
            Contratar
          </a>
        </div>
      </nav>
    </>
  );
}
