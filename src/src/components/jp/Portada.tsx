import { useEffect, useRef } from "react";
import { ArrowDown } from "lucide-react";
import { FOTO_BIO, FOTO_BIO_ALTO, FOTO_BIO_ANCHO, FOTO_HERO } from "@/lib/datos-jp";
import { FirmaJP } from "./ui-jp";

export function Portada() {
  const fondo = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // El parallax por scroll solo en escritorio: en móvil fuerza repintados de una imagen grande en cada frame.
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const alScroll = () => {
      if (fondo.current)
        fondo.current.style.transform = `translate3d(0, ${Math.min(window.scrollY, 800) * 0.15}px, 0)`;
    };
    window.addEventListener("scroll", alScroll, { passive: true });
    return () => window.removeEventListener("scroll", alScroll);
  }, []);

  return (
    <section
      id="inicio"
      className="relative isolate flex flex-col overflow-hidden px-5 sm:px-8 lg:px-12"
    >
      {/* Fotografía de fondo: cover + centrada, desenfoque sutil y velo oscuro (el texto queda fuera del filtro) */}
      <div
        ref={fondo}
        className="absolute inset-x-0 -top-32 bottom-0 -z-10 will-change-transform"
        aria-hidden="true"
      >
        {FOTO_HERO ? (
          <img
            src={FOTO_HERO}
            alt=""
            fetchPriority="high"
            decoding="async"
            className="hero-foto h-full w-full scale-[1.04] object-cover object-center"
          />
        ) : (
          <>
            <div className="absolute -left-20 top-0 h-[70%] w-[60%] rounded-full bg-jp-plata/10 blur-[120px]" />
            <div className="absolute -right-20 bottom-0 h-[60%] w-[50%] rounded-full bg-jp-champan/10 blur-[140px]" />
            <span className="font-display absolute -right-6 top-1/2 -translate-y-1/2 select-none text-[34vw] font-black leading-none text-white/[0.03]">
              JP
            </span>
          </>
        )}
        <div className="hero-velo" />
      </div>

      <div className="mx-auto flex w-full max-w-[96rem] flex-1 flex-col justify-between gap-6 lg:justify-end lg:gap-8">
        <div className="hero-texto hero-entra border-l-2 border-jp-champan pl-3">
          <h1 className="sr-only">JP Wisleys</h1>
          <p className="text-base text-jp-plata sm:text-lg">¡Hola! Bienvenido.</p>
          <p className="font-display text-[1.65rem] font-bold uppercase leading-[1.08] tracking-tight text-jp-hielo sm:text-4xl">
            SOY, DJ JP WISLEYS, TODO SOBRE MI AQUÍ.
          </p>
          <p className="mt-2 max-w-xl text-sm text-jp-plata sm:text-base">
            Soy el DJ que estás buscando para tu evento. Aquí resuelvo tus dudas.
          </p>
        </div>

        <div className="hero-base flex flex-col items-center gap-3">
          <a
            href="#bio"
            aria-label="Desplazarse hacia abajo"
            className="hero-flecha flex flex-col items-center gap-1.5 text-[11px] uppercase tracking-[0.35em] text-jp-plata"
          >
            JP WISLEYS
            <ArrowDown className="scroll-flecha h-4 w-4" />
          </a>

          <div className="manager-contenedor manager-entra w-full">
            <div className="titulo-cristal manager-cristal manager-fila font-display w-full">
              <div className="manager-col-estado">
                <div className="manager-online">
                  <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
                    <span className="punto-online-pulso absolute inline-flex h-full w-full rounded-full" />
                    <span className="punto-online relative inline-flex h-2.5 w-2.5 rounded-full" />
                  </span>
                  Online
                </div>
                <p className="manager-titulo font-bold uppercase tracking-tight text-jp-hielo">
                  MANAGER ONLINE DE JP.
                </p>
                <p className="manager-contratos">Contratos disponibles: 75% para este mes.</p>
              </div>
              <p className="manager-agenda">Agenda abierta para nuevas fechas para tus eventos.</p>
              <div className="manager-disp" role="img" aria-label="Disponibilidad: 75%">
                <svg viewBox="0 0 100 100" className="manager-anillo -rotate-90" aria-hidden="true">
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    strokeWidth="9"
                    className="stroke-white/10"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="40"
                    fill="none"
                    strokeWidth="9"
                    strokeLinecap="round"
                    pathLength={100}
                    strokeDasharray="75 100"
                    className="stroke-jp-champan"
                  />
                </svg>
                <span className="manager-pct" aria-hidden="true">
                  75%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const BIO_GENEROS = [
  "Groove House",
  "House",
  "Afro House",
  "Tech House",
  "Guaracha",
  "Hip Hop",
  "Trap",
  "Rap",
  "Perreo",
];
const BIO_ROLES = ["DJ", "Diseñador gráfico", "Organizador de eventos", "Promotor musical"];
const BIO_LEMA = ["Música", "Pasión", "Disciplina", "Visión"];

/** Limita un valor al rango 0..1. */
const c01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * STICKY LIQUID GLASS BIOGRAPHY EXPERIENCE.
 * El escenario queda fijo (position: sticky) mientras el scroll natural del usuario controla la lectura.
 * La tarjeta NO sube pegada al scroll: cuando asoma la mitad de la fotografía se dispara sola con una
 * animación de resortera (física de muelle con rebote) y se posa encima de la foto. Si el usuario vuelve
 * hacia arriba, el muelle la devuelve a su sitio. Después, el scroll recorre el texto de la tarjeta.
 * Todo se escribe como variables CSS (sin re-render de React) para mantener 60 fps en móvil.
 */
export function Artista() {
  const escena = useRef<HTMLElement | null>(null);
  const escenario = useRef<HTMLDivElement | null>(null);
  const tarjeta = useRef<HTMLDivElement | null>(null);
  const contenido = useRef<HTMLDivElement | null>(null);
  // Frase final en marquesina lenta: dos mitades idénticas para un bucle continuo sin cortes.
  const lema = [0, 1].flatMap((v) =>
    BIO_LEMA.map((w) => (
      <span key={`${v}-${w}`} className="bio-marq-item">
        {w}
        <span className="bio-marq-sep" aria-hidden="true">
          ✦
        </span>
      </span>
    )),
  );

  useEffect(() => {
    const raiz = escena.current;
    const stage = escenario.current;
    const card = tarjeta.current;
    const cont = contenido.current;
    if (!raiz || !stage || !card || !cont) return;

    // Con movimiento reducido: composición estática, sin sticky ni animación (ver CSS).
    const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (reducido.matches) {
      raiz.dataset["estatico"] = "true";
      return;
    }
    delete raiz.dataset["estatico"];

    const bloques: HTMLElement[] = Array.from(
      cont.querySelectorAll<HTMLElement>("[data-bio-bloque]"),
    );
    bloques.forEach((b, i) => b.style.setProperty("--bi", String(i)));

    // Disparo: la tarjeta salta cuando la parte alta del escenario llega a la mitad de la ventana,
    // es decir, cuando se ve la mitad de la fotografía. La histéresis evita que "parpadee" en el límite.
    const DISPARO = 0.5;
    const HISTERESIS = 0.1;
    // Muelle (resortera): rigidez, amortiguación e impulso inicial. ≈9 % de rebote y reposo en ~0,7 s.
    const K = 220;
    const C = 17;
    const IMPULSO = 1.4;

    let altoVentana = window.innerHeight;
    let recorridoTexto = 0; // px que debe desplazarse el contenido dentro de la tarjeta
    let inicio = 0; // scrollY absoluto donde empieza la escena
    let total = 1; // px de scroll útiles de toda la escena
    let raf = 0; // fotograma pendiente del scroll
    let anim = 0; // fotograma pendiente del muelle
    let ultimo = 0;
    let pos = 0; // posición del muelle: 0 = tarjeta abajo, 1 = tarjeta en su sitio
    let vel = 0;
    let abierta = false;
    let tLanz: ReturnType<typeof setTimeout> | undefined;

    const pausaFija = () => altoVentana * 0.15; // un respiro con la foto completa antes de leer
    const lectura = () => Math.max(altoVentana * 0.5, recorridoTexto * 1.1);

    const medir = () => {
      altoVentana = stage.clientHeight || window.innerHeight;
      const areaTexto =
        card.querySelector<HTMLElement>(".bio-tarjeta-scroll")?.clientHeight ?? card.clientHeight;
      recorridoTexto = Math.max(0, cont.scrollHeight - areaTexto);
      // Escena = escenario + respiro + lectura (proporcional al texto) + pausa final.
      const altura = altoVentana + pausaFija() + lectura() + altoVentana * 0.2;
      raiz.style.height = `${Math.round(altura)}px`;
      inicio = raiz.getBoundingClientRect().top + window.scrollY;
      total = Math.max(1, altura - altoVentana);
    };

    const dibujar = () => {
      const y = window.scrollY - inicio;
      const lee = c01((y - pausaFija()) / lectura());
      stage.style.setProperty("--bio-subida", pos.toFixed(4));
      stage.style.setProperty("--bio-global", c01(y / total).toFixed(4));
      cont.style.transform = `translate3d(0, ${(-recorridoTexto * lee).toFixed(1)}px, 0)`;

      // Aparición de cada bloque según su posición dentro del área visible de la tarjeta.
      const area = card.querySelector<HTMLElement>(".bio-tarjeta-scroll")?.clientHeight ?? 0;
      const desplaz = recorridoTexto * lee;
      const lista = abierta && pos > 0.75;
      for (const b of bloques) {
        const top = b.offsetTop - desplaz;
        const entra = c01((area * 0.95 - top) / (area * 0.22 + 1));
        b.style.setProperty("--bio-v", (lista ? entra : 0).toFixed(3));
      }
    };

    const paso = (ahora: number) => {
      const dt = Math.min(0.032, (ahora - ultimo) / 1000 || 0.016);
      ultimo = ahora;
      const meta = abierta ? 1 : 0;
      vel += (-K * (pos - meta) - C * vel) * dt;
      pos += vel * dt;
      if (Math.abs(pos - meta) < 0.0007 && Math.abs(vel) < 0.002) {
        pos = meta;
        vel = 0;
        anim = 0;
      } else {
        anim = requestAnimationFrame(paso);
      }
      dibujar();
    };
    const mover = () => {
      if (anim) return;
      ultimo = performance.now();
      anim = requestAnimationFrame(paso);
    };

    const evaluar = () => {
      const y = window.scrollY - inicio;
      const limite = altoVentana * (abierta ? DISPARO + HISTERESIS : DISPARO);
      const quiere = abierta ? y > -limite : y >= -limite;
      if (quiere === abierta) return;
      abierta = quiere;
      if (abierta) {
        vel = Math.max(vel, IMPULSO); // el tirón de la resortera
        stage.dataset["lanzando"] = "true";
        clearTimeout(tLanz);
        tLanz = setTimeout(() => delete stage.dataset["lanzando"], 1300);
      }
      mover();
    };

    const pintar = () => {
      raf = 0;
      evaluar();
      dibujar();
    };
    const pedir = () => {
      if (!raf) raf = requestAnimationFrame(pintar);
    };
    const recalcular = () => {
      medir();
      evaluar();
      dibujar();
    };

    recalcular();
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", recalcular);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(recalcular) : null;
    ro?.observe(cont);
    const img = stage.querySelector("img");
    img?.addEventListener("load", recalcular);
    document.fonts?.ready.then(recalcular).catch(() => {});

    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", recalcular);
      ro?.disconnect();
      img?.removeEventListener("load", recalcular);
      if (raf) cancelAnimationFrame(raf);
      if (anim) cancelAnimationFrame(anim);
      clearTimeout(tLanz);
      delete stage.dataset["lanzando"];
      raiz.style.height = "";
    };
  }, []);

  return (
    <section id="bio" ref={escena} className="bio-escena" aria-label="Biografía de JP WISLEYS">
      <div ref={escenario} className="bio-escenario">
        {/* Capa 1 · fondo: fotografía original (se desenfoca y oscurece solo esta capa) */}
        <div className="bio-fondo" aria-hidden={FOTO_BIO ? undefined : true}>
          {FOTO_BIO ? (
            <img
              src={FOTO_BIO}
              alt="JP WISLEYS, DJ y productor"
              width={FOTO_BIO_ANCHO}
              height={FOTO_BIO_ALTO}
              decoding="async"
            />
          ) : null}
          <span className="bio-velo" aria-hidden="true" />
        </div>

        {/* Capa 2 · presentación: nombre e identificación */}
        <header className="bio-cabecera">
          <div className="bio-firma">
            <FirmaJP eager />
          </div>
          <span className="bio-divisor" aria-hidden="true" />
          <h2 className="bio-kicker">Biografía</h2>
        </header>

        {/* Capa 3 · tarjeta Liquid Glass ascendente (sin desenfoque propio: solo backdrop-filter) */}
        <div ref={tarjeta} className="bio-tarjeta">
          <div className="bio-tarjeta-asa" aria-hidden="true" />
          <p className="bio-tarjeta-marca font-display">
            JP WISLEYS <span>·</span> DJ | Productor
          </p>
          <div className="bio-tarjeta-scroll">
            <div ref={contenido} className="bio-contenido">
              <div className="bio-bloque" data-bio-bloque>
                <span className="bio-num">01</span>
                <h3 className="bio-titulo font-display">Sobre el artista</h3>
                <p>
                  JP WISLEYS es un DJ y productor musical colombiano, radicado en Bogotá, con más de
                  seis años de trayectoria en la escena musical.
                </p>
              </div>

              <div className="bio-bloque" data-bio-bloque>
                <span className="bio-num">02</span>
                <h3 className="bio-titulo font-display">Trayectoria profesional</h3>
                <p>
                  Experiencia como DJ, diseñador gráfico, organizador de eventos y promotor musical.
                </p>
                <ul className="bio-roles">
                  {BIO_ROLES.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>

              <div className="bio-bloque" data-bio-bloque>
                <span className="bio-num">03</span>
                <h3 className="bio-titulo font-display">Identidad musical</h3>
                <p>Groove House, House, Afro House, Tech House, Guaracha y sonidos urbanos.</p>
                <ul className="bio-generos">
                  {BIO_GENEROS.map((g) => (
                    <li key={g} className="bio-chip">
                      {g}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bio-bloque" data-bio-bloque>
                <span className="bio-num">04</span>
                <h3 className="bio-titulo font-display">Propuesta artística</h3>
                <p>Versatilidad musical, identidad sonora y experiencia en escenarios y eventos.</p>
                <p>
                  Conecta con el público y lee la energía de cada evento, creando experiencias
                  musicales dinámicas en discotecas, eventos privados y escenarios de
                  entretenimiento.
                </p>
                <div className="bio-marq" role="marquee" aria-label={BIO_LEMA.join(" · ")}>
                  <div className="bio-marq-pista" aria-hidden="true">
                    <div className="bio-marq-mitad">{lema}</div>
                    <div className="bio-marq-mitad">{lema}</div>
                  </div>
                </div>
              </div>

              {/* Cierre: la firma aparece al final del recorrido, debajo de la última marquesina */}
              <div className="bio-bloque bio-cierre" data-bio-bloque>
                <FirmaJP />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
