// Clasifica de dónde llega cada visita (red social, buscador, directo…). Compartido por cliente, servidor y panel.
export type FuenteClave =
  | "instagram"
  | "facebook"
  | "tiktok"
  | "youtube"
  | "soundcloud"
  | "whatsapp"
  | "x"
  | "linktree"
  | "buscador"
  | "otro"
  | "directo";

export const FUENTES: Record<FuenteClave, { nombre: string; color: string }> = {
  instagram: { nombre: "Instagram", color: "#E1306C" },
  facebook: { nombre: "Facebook", color: "#1877F2" },
  tiktok: { nombre: "TikTok", color: "#25F4EE" },
  youtube: { nombre: "YouTube", color: "#FF0000" },
  soundcloud: { nombre: "SoundCloud", color: "#FF5500" },
  whatsapp: { nombre: "WhatsApp", color: "#25D366" },
  x: { nombre: "X / Twitter", color: "#9aa0a9" },
  linktree: { nombre: "Linktree / bio", color: "#43E660" },
  buscador: { nombre: "Buscadores", color: "#bda77a" },
  otro: { nombre: "Otros sitios", color: "#7c8591" },
  directo: { nombre: "Directo", color: "#c4c8ce" },
};

export const nombreFuente = (clave: string) => FUENTES[clave as FuenteClave]?.nombre ?? "Sin dato";
export const colorFuente = (clave: string) => FUENTES[clave as FuenteClave]?.color ?? "#5b616b";

const PATRONES: [RegExp, FuenteClave][] = [
  [/instagram|^ig$/, "instagram"],
  [/facebook|(^|\.)fb\.com|^fb$|messenger/, "facebook"],
  [/tiktok/, "tiktok"],
  [/youtube|youtu\.be|^yt$/, "youtube"],
  [/soundcloud/, "soundcloud"],
  [/whatsapp|(^|\.)wa\.me/, "whatsapp"],
  [/(^|\.)x\.com$|twitter|(^|\.)t\.co$/, "x"],
  [/linktr\.ee|beacons|bio\.link|linktree/, "linktree"],
  [/google|bing|duckduckgo|yahoo|ecosia|brave\.com/, "buscador"],
];

function porTexto(texto: string): FuenteClave | null {
  const t = texto.toLowerCase().trim();
  if (!t) return null;
  for (const [re, clave] of PATRONES) if (re.test(t)) return clave;
  return null;
}

export function clasificarFuente(i: {
  referrerHost?: string | null;
  utmSource?: string | null;
  userAgent?: string | null;
}): FuenteClave {
  const utm = i.utmSource ? porTexto(i.utmSource) : null;
  if (utm) return utm;
  const ref = i.referrerHost ? porTexto(i.referrerHost) : null;
  if (ref) return ref;
  // Los navegadores dentro de las apps casi nunca envían referrer: se detectan por el user-agent.
  const ua = i.userAgent ?? "";
  if (/Instagram/i.test(ua)) return "instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "facebook";
  if (/musical_ly|BytedanceWebview|TikTok/i.test(ua)) return "tiktok";
  if (i.utmSource) return "otro";
  return i.referrerHost ? "otro" : "directo";
}
