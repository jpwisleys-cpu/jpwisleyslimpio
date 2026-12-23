import { registrarEvento, registrarVisita } from "./rastreo.functions";
import { trackGoogleEvent } from "./google-analytics";
import { readChoice } from "./consent";

const REDES: [string, string][] = [
  ["instagram.com", "instagram"],
  ["facebook.com", "facebook"],
  ["soundcloud.com", "soundcloud"],
  ["youtube.com", "youtube"],
  ["youtu.be", "youtube"],
  ["tiktok.com", "tiktok"],
  ["wa.me", "whatsapp"],
  ["whatsapp.com", "whatsapp"],
  ["x.com", "x"],
  ["twitter.com", "x"],
];

const idsEnMemoria = new Map<string, string>();
function obtener(almacen: Storage, clave: string) {
  try {
    let valor = almacen.getItem(clave);
    if (!valor) {
      valor = crypto.randomUUID();
      almacen.setItem(clave, valor);
    }
    return valor;
  } catch {
    // Si el navegador bloquea Storage, conserva el ID durante la vida de la aplicación.
    let valor = idsEnMemoria.get(clave);
    if (!valor && clave === "jp_vid") {
      valor = document.cookie
        .split(";")
        .map((x) => x.trim())
        .find((x) => x.startsWith("jp_vid="))
        ?.slice(7);
    }
    if (!valor) valor = crypto.randomUUID();
    idsEnMemoria.set(clave, valor);
    return valor;
  }
}

function textoElemento(elemento: Element | null): string {
  if (!elemento) return "";
  const explicito =
    elemento.getAttribute("data-analytics-label") ||
    elemento.getAttribute("aria-label") ||
    elemento.getAttribute("title");
  const texto = explicito || elemento.textContent || "";
  return texto.replace(/\s+/g, " ").trim().slice(0, 120);
}

/** Rastreo seudónimo: no almacena IP, respeta DNT y nunca se ejecuta en el panel. */
export function iniciarRastreo(pathname = window.location.pathname): () => void {
  if (
    typeof window === "undefined" ||
    navigator.doNotTrack === "1" ||
    readChoice("analytics") === "denied" ||
    window.location.pathname.startsWith("/admin")
  )
    return () => {};

  const visitorId = obtener(localStorage, "jp_vid");
  const sessionId = obtener(sessionStorage, "jp_sid");
  const path = pathname.slice(0, 300) || "/";
  document.cookie = `jp_vid=${visitorId}; Max-Age=31536000; Path=/; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;

  // Una fila por navegación a ruta: permite medir páginas vistas, no solo sesiones.
  const ultimaVista = sessionStorage.getItem("jp_last_page_view");
  let duplicada = false;
  try {
    const anterior = ultimaVista
      ? (JSON.parse(ultimaVista) as { path?: string; at?: number })
      : null;
    duplicada = anterior?.path === path && Date.now() - (anterior.at ?? 0) < 1500;
  } catch {
    /* registro anterior inválido: se cuenta la vista */
  }
  if (!duplicada) {
    sessionStorage.setItem("jp_last_page_view", JSON.stringify({ path, at: Date.now() }));
    const q = new URLSearchParams(location.search);
    void registrarVisita({
      data: {
        visitorId,
        sessionId,
        path,
        referrer: document.referrer || undefined,
        utmSource: q.get("utm_source") ?? q.get("ref") ?? undefined,
        utmMedium: q.get("utm_medium") ?? undefined,
        utmCampaign: q.get("utm_campaign") ?? undefined,
        screenW: window.innerWidth,
        lang: navigator.language,
      },
    }).catch(() => {});
  }

  let cancelado = false;
  const emitir = (event: string, label?: string) => {
    if (cancelado) return;
    void trackGoogleEvent(event, label);
    void registrarEvento({
      data: { visitorId, sessionId, event, label: label?.slice(0, 120), path },
    }).catch(() => {});
  };

  // Medición de secciones realmente visibles, no solo de enlaces pulsados.
  const observadas = new WeakSet<Element>();
  const secciones = document.querySelectorAll<HTMLElement>(
    "main section[id], main [data-analytics-section]",
  );
  const observer =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (
                entry.isIntersecting &&
                entry.intersectionRatio >= 0.35 &&
                !observadas.has(entry.target)
              ) {
                observadas.add(entry.target);
                const el = entry.target as HTMLElement;
                emitir(
                  "section_view",
                  el.dataset["analyticsLabel"] || el.id || "seccion_sin_nombre",
                );
              }
            }
          },
          { threshold: [0.35, 0.6] },
        )
      : null;
  secciones.forEach((elemento) => observer?.observe(elemento));

  // Profundidad máxima de lectura alcanzada durante esta vista.
  const profundidades = [25, 50, 75, 90];
  const alcanzadas = new Set<number>();
  const alScroll = () => {
    const maximo = document.documentElement.scrollHeight - window.innerHeight;
    if (maximo <= 0) return;
    const porcentaje = Math.min(100, Math.round((window.scrollY / maximo) * 100));
    for (const nivel of profundidades)
      if (porcentaje >= nivel && !alcanzadas.has(nivel)) {
        alcanzadas.add(nivel);
        emitir("scroll_depth", `${nivel}%`);
      }
  };
  window.addEventListener("scroll", alScroll, { passive: true });

  const alClic = (e: MouseEvent) => {
    const objetivo = e.target as Element | null;
    const accion = objetivo?.closest<HTMLElement>("[data-analytics-event]");
    const boton = objetivo?.closest<HTMLButtonElement>("button");
    if (accion) emitir(accion.dataset["analyticsEvent"] || "click_cta", textoElemento(accion));
    else if (boton) emitir("click_cta", textoElemento(boton) || "Botón sin etiqueta");

    const enlace = objetivo?.closest<HTMLAnchorElement>("a[href]") ?? null;
    const href = enlace?.getAttribute("href") ?? "";
    if (!href) return;
    if (href.startsWith("#") && !accion && !href.includes("#solicitud"))
      emitir("click_cta", textoElemento(enlace) || href);
    if (/wa\.me|whatsapp\.com/i.test(href))
      emitir("click_whatsapp", textoElemento(enlace) || "WhatsApp");
    else if (href.includes("#solicitud"))
      emitir("click_contratar", textoElemento(enlace) || "Contratar");
    else if (href.startsWith("mailto:")) emitir("click_correo", textoElemento(enlace) || "Correo");
    else if (href.startsWith("tel:")) emitir("click_telefono", textoElemento(enlace) || "Teléfono");
    else {
      const red = REDES.find(([dominio]) => href.includes(dominio));
      if (red) emitir("click_red", red[1]);
      else if (/^https?:\/\//i.test(href) && !href.includes(location.host))
        emitir("outbound_click", new URL(href).hostname);
    }
  };
  document.addEventListener("click", alClic, { passive: true });

  // SoundCloud Widget API: registra reproducción real (no la simple vista del iframe).
  let widgetApi:
    | { Widget: (iframe: HTMLIFrameElement) => { bind: (event: string, cb: () => void) => void } }
    | undefined;
  const conectarSoundCloud = () => {
    if (cancelado) return;
    const api = (window as Window & { SC?: typeof widgetApi }).SC;
    if (!api?.Widget) return;
    widgetApi = api;
    document
      .querySelectorAll<HTMLIFrameElement>('iframe[src*="w.soundcloud.com/player"]')
      .forEach((iframe) => {
        if (iframe.dataset["jpAnalyticsBound"] === "1") return;
        iframe.dataset["jpAnalyticsBound"] = "1";
        try {
          const widget = api.Widget(iframe);
          widget.bind("PLAY", () =>
            emitir(
              "soundcloud_play",
              iframe.title.replace(/^Reproductor de SoundCloud:\s*/i, "") || "SoundCloud",
            ),
          );
        } catch {
          /* el reproductor puede no estar listo */
        }
      });
  };
  if (document.querySelector('iframe[src*="w.soundcloud.com/player"]')) {
    if (!(window as Window & { SC?: typeof widgetApi }).SC) {
      let script = document.getElementById("jp-soundcloud-widget-api") as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement("script");
        script.id = "jp-soundcloud-widget-api";
        script.src = "https://w.soundcloud.com/player/api.js";
        script.async = true;
        document.head.appendChild(script);
      }
      script.addEventListener("load", conectarSoundCloud, { once: true });
    } else conectarSoundCloud();
  }

  return () => {
    cancelado = true;
    observer?.disconnect();
    window.removeEventListener("scroll", alScroll);
    document.removeEventListener("click", alClic);
  };
}
