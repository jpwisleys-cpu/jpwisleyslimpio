import { useEffect, useRef, type RefObject } from "react";

export type NivelJP = "alto" | "medio" | "bajo";

// Intensidad según el dispositivo: PC potente > móvil normal > equipo justo.
const PERFILES = {
  alto: {
    distancia: 460,
    giro: 24,
    escalaInicial: 0.82,
    rebote: 0.07,
    recorrido: 0.46,
    suavidad: 130,
  },
  medio: {
    distancia: 240,
    giro: 8,
    escalaInicial: 0.9,
    rebote: 0.04,
    recorrido: 0.42,
    suavidad: 110,
  },
  bajo: { distancia: 110, giro: 0, escalaInicial: 0.95, rebote: 0, recorrido: 0.38, suavidad: 90 },
} as const;

const TARJETAS = ".glass, .cristal-sub, .banner-social, .billete, .jp-luz-tarjeta, .titulo-cristal";
const BLOQUES = `.revelar, ${TARJETAS}, footer > div:first-child > div`;
const BOTONES =
  "button:not(.w-full), .boton-cristal-claro, a[class*='rounded-full'], a.cristal-sub";
const INTERIORES = ".jp-lista li, .revelar p, .jp-luz-tarjeta li, .glass ul li";
const FIJOS = "header, nav, [role='dialog'], #inicio";

interface Deslizable {
  el: HTMLElement;
  top: number;
  alto: number;
  lado: 1 | -1;
  p: number; // avance de 0 a 1; -1 = todavía sin calcular
  pintado: string;
}

const entre = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
// Curva suave de principio a fin, con un pasón redondeado antes de acomodarse.
const curva = (p: number, rebote: number) =>
  p * p * p * (p * (p * 6 - 15) + 10) +
  rebote * Math.sin(Math.PI * entre((p - 0.45) / 0.55, 0, 1)) ** 2;

function posicion(el: HTMLElement) {
  let top = 0;
  let left = 0;
  let n: HTMLElement | null = el;
  while (n) {
    top += n.offsetTop;
    left += n.offsetLeft;
    n = n.offsetParent as HTMLElement | null;
  }
  return { top, left };
}

/** Entrada lateral ligada al scroll y respuesta a cada interacción. Se desmonta al pausar. */
export function MovimientoIntenso({
  raiz,
  nivel,
}: {
  raiz: RefObject<HTMLDivElement | null>;
  nivel: NivelJP;
}) {
  const barraRef = useRef<HTMLDivElement>(null);
  const capaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const escena = raiz.current;
    const barra = barraRef.current;
    const capa = capaRef.current;
    if (!escena || !barra || !capa) return;
    const tactil = window.matchMedia("(pointer: coarse)").matches;
    const AJUSTES = PERFILES[nivel];

    const vistos = new WeakSet<HTMLElement>();
    let deslizables: Deslizable[] = [];
    let cuadro = 0;
    let antes = 0;
    let total = document.documentElement.scrollHeight;
    let ultimoY = window.scrollY;
    let velocidad = 0;
    let medirPendiente = true;

    const medir = () => {
      medirPendiente = false;
      total = document.documentElement.scrollHeight;
      deslizables = deslizables.filter((d) => d.el.isConnected);
      deslizables.forEach((d, i) => {
        const { top, left } = posicion(d.el);
        const ancho = d.el.offsetWidth;
        d.top = top;
        d.alto = d.el.offsetHeight;
        d.lado =
          ancho > window.innerWidth * 0.7
            ? i % 2
              ? 1
              : -1
            : left + ancho / 2 < window.innerWidth / 2
              ? -1
              : 1;
      });
    };

    const pintar = (ahora: number) => {
      cuadro = 0;
      if (medirPendiente) medir();
      const y = window.scrollY;
      const alto = window.innerHeight;
      // Suavizado por tiempo: se ve igual a 60 o 120 Hz y no salta si se pierde un cuadro.
      const paso = 1 - Math.exp(-Math.min(64, antes ? ahora - antes : 16) / AJUSTES.suavidad);
      antes = ahora;
      velocidad += (Math.abs(y - ultimoY) - velocidad) * paso;
      ultimoY = y;
      const distancia = Math.min(AJUSTES.distancia, window.innerWidth * 0.75);
      let seguir = velocidad > 0.3;

      for (const d of deslizables) {
        const margen = Math.min(60, (total - d.top) * 0.3);
        const tramo = Math.max(1, Math.min(alto * AJUSTES.recorrido, total - d.top - margen - 1));
        const entrando = entre((y + alto - margen - d.top) / tramo, 0, 1);
        const saliendo = entre((d.top + d.alto - y) / (alto * 0.2), 0, 1);
        const meta = d.el.contains(document.activeElement) ? 1 : Math.min(entrando, saliendo);
        d.p = d.p < 0 ? meta : d.p + (meta - d.p) * paso;
        if (Math.abs(meta - d.p) < 0.001) d.p = meta;
        else seguir = true;

        let transform = "";
        let opacidad = "";
        if (d.p < 1) {
          const k = curva(d.p, AJUSTES.rebote);
          const falta = 1 - k;
          transform = `${AJUSTES.giro ? "perspective(1100px) " : ""}translate3d(${(falta * d.lado * distancia).toFixed(2)}px, 0, 0) ${AJUSTES.giro ? `rotateY(${(falta * -d.lado * AJUSTES.giro).toFixed(2)}deg) ` : ""}scale(${(AJUSTES.escalaInicial + (1 - AJUSTES.escalaInicial) * k).toFixed(4)})`;
          opacidad = Math.min(1, d.p * 2.2).toFixed(3);
        }
        const nuevo = transform + opacidad;
        if (nuevo === d.pintado) continue;
        d.pintado = nuevo;
        d.el.style.transform = transform;
        d.el.style.opacity = opacidad;
        d.el.toggleAttribute("data-jp-viajando", transform !== "");
      }

      barra.style.scale = `${entre(y / Math.max(1, total - alto), 0, 1)} 1`;
      // El texto gigante del pie acelera al deslizar.
      escena
        .querySelector(".jp-marq > div, .jp-marquesina > div")
        ?.getAnimations()[0]
        ?.updatePlaybackRate(1 + Math.min(6, velocidad / 5));
      if (seguir) pedir();
      else antes = 0;
    };
    function pedir() {
      if (!cuadro) cuadro = requestAnimationFrame(pintar);
    }
    const remedir = () => {
      medirPendiente = true;
      pedir();
    };

    // Interiores: entran de lado, escalonados.
    const io = new IntersectionObserver((entradas) => {
      entradas
        .filter((e) => e.isIntersecting)
        .sort(
          (a, b) =>
            a.boundingClientRect.top - b.boundingClientRect.top ||
            a.boundingClientRect.left - b.boundingClientRect.left,
        )
        .forEach((e, i) => {
          const el = e.target as HTMLElement;
          io.unobserve(el);
          el.removeAttribute("data-jp-espera");
          const lado =
            e.boundingClientRect.left + e.boundingClientRect.width / 2 < window.innerWidth / 2
              ? -1
              : 1;
          el.animate(
            [
              { opacity: 0, translate: `${lado * 120}px 24px`, scale: "0.8" },
              { opacity: 1, translate: "0 0", scale: "1" },
            ],
            {
              duration: 800,
              delay: Math.min(i, 8) * 60,
              easing: "cubic-bezier(0.22, 1.2, 0.36, 1)",
              fill: "backwards",
            },
          );
        });
    });

    const preparar = () => {
      let nuevos = false;
      escena.querySelectorAll<HTMLElement>(`${BLOQUES}, ${INTERIORES}`).forEach((el) => {
        if (vistos.has(el) || el.closest(FIJOS)) return;
        vistos.add(el);
        const boton = el.matches("a.rounded-full, button.rounded-full");
        const contenedor = !el.matches(TARJETAS) && el.querySelector(TARJETAS) !== null;
        const dentro = el.parentElement?.closest("[data-jp-lado]");
        if (el.matches(BLOQUES) && !boton && !contenedor && !dentro) {
          el.setAttribute("data-jp-lado", "");
          deslizables.push({ el, top: 0, alto: 0, lado: 1, p: -1, pintado: "" });
          nuevos = true;
        } else if (!contenedor && el.getBoundingClientRect().top > window.innerHeight) {
          el.setAttribute("data-jp-espera", "");
          io.observe(el);
        }
      });
      if (nuevos) remedir();
    };

    const efimero = (clase: string, x: number, y: number, cuadros: Keyframe[], ms: number) => {
      const n = document.createElement("i");
      n.className = clase;
      n.style.left = `${x}px`;
      n.style.top = `${y}px`;
      capa.appendChild(n);
      n.animate(cuadros, {
        duration: ms,
        easing: "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "forwards",
      }).onfinish = () => n.remove();
    };

    const alTocar = (e: MouseEvent) => {
      const objetivo = e.target as Element;
      const boton = objetivo.closest<HTMLElement>(BOTONES);
      boton?.animate(
        [
          { scale: "0.84" },
          { scale: "1.16" },
          { scale: "0.96" },
          { scale: "1.03" },
          { scale: "1" },
        ],
        {
          duration: 700,
          easing: "cubic-bezier(0.37, 0, 0.63, 1)",
        },
      );
      if (e.detail === 0) return; // activado con teclado: sin partículas
      efimero(
        "jp-onda",
        e.clientX,
        e.clientY,
        [
          { scale: "0", opacity: 1 },
          { scale: "1", opacity: 0 },
        ],
        800,
      );
      if (tactil && boton) navigator.vibrate?.(15);
    };

    // En móvil la tarjeta se hunde e inclina hacia el dedo.
    let presionada: HTMLElement | null = null;
    let espera = 0;
    const limpiar = (el: HTMLElement) => {
      el.style.rotate = "";
      el.style.scale = "";
      el.style.setProperty("--luz", "0");
    };
    const soltar = () => {
      if (!presionada) return;
      const el = presionada;
      presionada = null;
      espera = window.setTimeout(() => limpiar(el), 180);
    };
    const presionar = (e: PointerEvent) => {
      if (e.pointerType !== "touch") return;
      const el = (e.target as Element).closest<HTMLElement>(TARJETAS);
      if (!el || el.matches("a.rounded-full, button.rounded-full")) return;
      if (nivel === "bajo") return;
      presionada = el;
      const r = el.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      el.style.rotate = `${-(y / r.height - 0.5)} ${x / r.width - 0.5} 0 9deg`;
      el.style.scale = "0.96";
    };

    // Botones magnéticos: se acercan al cursor.
    let iman: HTMLElement | null = null;
    const atraer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const boton = (e.target as Element).closest<HTMLElement>(BOTONES);
      if (iman && iman !== boton) iman.style.translate = "";
      iman = boton;
      if (!boton) return;
      const r = boton.getBoundingClientRect();
      const [ox = 0, oy = 0] = boton.style.translate.split(" ").map((v) => parseFloat(v) || 0);
      const dx = e.clientX - (r.left - ox + r.width / 2);
      const dy = e.clientY - (r.top - oy + r.height / 2);
      boton.style.translate = `${entre(dx * 0.3, -14, 14)}px ${entre(dy * 0.35, -10, 10)}px`;
    };

    preparar();
    const mo = new MutationObserver((cambios) => {
      if (cambios.some((c) => c.target !== capa)) preparar();
    });
    mo.observe(escena, { childList: true, subtree: true });
    const ro = new ResizeObserver(remedir);
    ro.observe(escena);

    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", remedir);
    escena.addEventListener("focusin", pedir);
    escena.addEventListener("click", alTocar);
    escena.addEventListener("pointerdown", presionar, { passive: true });
    window.addEventListener("pointerup", soltar);
    window.addEventListener("pointercancel", soltar);
    if (nivel === "alto") escena.addEventListener("pointermove", atraer, { passive: true });

    return () => {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", remedir);
      escena.removeEventListener("focusin", pedir);
      escena.removeEventListener("click", alTocar);
      escena.removeEventListener("pointerdown", presionar);
      window.removeEventListener("pointerup", soltar);
      window.removeEventListener("pointercancel", soltar);
      escena.removeEventListener("pointermove", atraer);
      cancelAnimationFrame(cuadro);
      window.clearTimeout(espera);
      io.disconnect();
      mo.disconnect();
      ro.disconnect();
      if (presionada) limpiar(presionada);
      if (iman) iman.style.translate = "";
      escena
        .querySelector(".jp-marq > div, .jp-marquesina > div")
        ?.getAnimations()[0]
        ?.updatePlaybackRate(1);
      deslizables.forEach((d) => {
        d.el.style.transform = "";
        d.el.style.opacity = "";
        d.el.removeAttribute("data-jp-lado");
        d.el.removeAttribute("data-jp-viajando");
      });
      escena
        .querySelectorAll("[data-jp-espera]")
        .forEach((el) => el.removeAttribute("data-jp-espera"));
      capa.replaceChildren();
    };
  }, [raiz, nivel]);

  return (
    <>
      <div ref={barraRef} className="jp-progreso" aria-hidden="true" />
      <div ref={capaRef} className="jp-particulas" aria-hidden="true" />
    </>
  );
}
