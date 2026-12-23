import { useEffect } from "react";
import { useMovimientoJP } from "./AnimacionesJP";

const CHISPAS = 10;

/** Pequeño destello de luz con chispas en el punto donde el usuario hace click o toca la pantalla. */
export function ChispasClick() {
  const activo = useMovimientoJP();
  useEffect(() => {
    if (
      !activo ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
      window.matchMedia("(pointer: coarse)").matches
    )
      return;

    const alPulsar = (e: PointerEvent) => {
      const raiz = document.createElement("span");
      raiz.className = "jp-click";
      raiz.setAttribute("aria-hidden", "true");
      raiz.style.left = `${e.clientX}px`;
      raiz.style.top = `${e.clientY}px`;

      const destello = document.createElement("i");
      destello.className = "jp-click-destello";
      raiz.appendChild(destello);

      for (let i = 0; i < CHISPAS; i++) {
        const angulo = (Math.PI * 2 * i) / CHISPAS + Math.random() * 0.5;
        const distancia = 26 + Math.random() * 30;
        const chispa = document.createElement("b");
        chispa.className = "jp-click-chispa";
        chispa.style.setProperty("--dx", `${(Math.cos(angulo) * distancia).toFixed(1)}px`);
        chispa.style.setProperty("--dy", `${(Math.sin(angulo) * distancia).toFixed(1)}px`);
        chispa.style.animationDelay = `${(Math.random() * 40).toFixed(0)}ms`;
        raiz.appendChild(chispa);
      }

      document.body.appendChild(raiz);
      window.setTimeout(() => raiz.remove(), 800);
    };

    document.addEventListener("pointerdown", alPulsar, { passive: true });
    return () => document.removeEventListener("pointerdown", alPulsar);
  }, [activo]);

  return null;
}
