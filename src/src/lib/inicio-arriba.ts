// Al abrir o recargar la página siempre se empieza en el Hero (arriba del todo),
// aunque la URL tenga #solicitud o el navegador recuerde la posición anterior.
// Los enlaces internos (#solicitud, #bio...) siguen funcionando con normalidad después de cargar.
if (typeof window !== "undefined") {
  const w = window as unknown as { __jpInicioArriba?: boolean };
  if (!w.__jpInicioArriba) {
    w.__jpInicioArriba = true;

    if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";

    // Quita el #hash de la URL solo en la carga inicial.
    if (window.location.hash) {
      window.history.replaceState(
        window.history.state,
        "",
        window.location.pathname + window.location.search,
      );
    }

    let usuarioMovio = false;
    const marcar = () => {
      usuarioMovio = true;
    };
    for (const ev of ["wheel", "touchstart", "keydown", "pointerdown"]) {
      window.addEventListener(ev, marcar, { once: true, passive: true });
    }

    const arriba = () => {
      if (!usuarioMovio)
        window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
    };
    arriba();
    document.addEventListener("DOMContentLoaded", arriba);
    window.addEventListener("load", arriba);
    window.addEventListener("pageshow", (e) => {
      // Solo en recargas (no al volver desde la caché del navegador).
      if (e.persisted) return;
      usuarioMovio = false;
      arriba();
    });
    // Por si las imágenes o fuentes cambian la altura después de cargar.
    setTimeout(arriba, 400);
    setTimeout(arriba, 1200);
  }
}
export {};
