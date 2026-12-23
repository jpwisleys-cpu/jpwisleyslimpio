// MODO DEMO de la tienda (/store-demo): canciones, archivos y descargas FICTICIOS.
// No lee ni escribe en Supabase, no entrega archivos reales y no envía nada a WhatsApp.
// Sirve solo para ver y probar la interfaz completa. La tienda real (/store) no usa nada de aquí.
import type { StoreApi } from "./store-api";
import type { BibliotecaItem, StoreArchivo, StoreProducto } from "./store-tipos";

/** Clave de prueba que desbloquea el contenido exclusivo del demo. */
export const CLAVE_DEMO = "DEMO-2027-JPWS";
const CLAVE_NORMAL = CLAVE_DEMO.replace(/[^A-Z0-9]/g, "");

const esperar = (ms = 350) => new Promise((r) => setTimeout(r, ms));

/** Pista de ~10 s generada en el navegador (bombo + sinusoide): no hay audio real de JP Wisleys. */
function crearPreview(bpm: number, nota: number): string {
  const sr = 11025;
  const seg = 10;
  const n = sr * seg;
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  const txt = (o: number, t: string) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, "RIFF");
  v.setUint32(4, 36 + n * 2, true);
  txt(8, "WAVEfmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, sr, true);
  v.setUint32(28, sr * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  txt(36, "data");
  v.setUint32(40, n * 2, true);
  const beat = (60 / bpm) * sr;
  for (let i = 0; i < n; i++) {
    const t = (i % beat) / sr;
    const bombo = Math.sin(2 * Math.PI * (120 * Math.exp(-t * 18) + 40) * t) * Math.exp(-t * 7);
    const hat = (i % (beat / 2) < 90 ? (Math.random() * 2 - 1) * 0.12 : 0);
    const pad = Math.sin((2 * Math.PI * nota * i) / sr) * 0.12;
    const x = Math.max(-1, Math.min(1, bombo * 0.8 + hat + pad));
    v.setInt16(44 + i * 2, x * 32767, true);
  }
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

function crearPortada(titulo: string, h1: number, h2: number): string {
  const ini = titulo.replace(/[^A-Za-zÁÉÍÓÚÑ0-9 ]/g, "").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h1} 38% 40%)"/><stop offset="1" stop-color="hsl(${h2} 34% 16%)"/></linearGradient></defs><rect width="400" height="400" fill="url(#g)"/><circle cx="200" cy="200" r="120" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/><circle cx="200" cy="200" r="70" fill="none" stroke="#fff" stroke-opacity=".18" stroke-width="2"/><text x="200" y="228" text-anchor="middle" font-family="Arial" font-weight="900" font-size="84" fill="#fff" fill-opacity=".9">${ini}</text><text x="24" y="40" font-family="monospace" font-size="16" letter-spacing="5" fill="#fff" fill-opacity=".6">DEMO</text></svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

interface Def {
  id: string;
  titulo: string;
  tipo: StoreProducto["tipo"];
  acceso: StoreProducto["acceso"];
  desc: string;
  bpm: number;
  tono: string;
  nota: number;
  h: [number, number];
  destacado?: boolean;
  gate?: boolean;
  archivos: [string, string, number][];
  items?: string[];
  dias: number;
}

const DEFS: Def[] = [
  { id: "d1", titulo: "Neon Nights Vol. 1", tipo: "pack", acceso: "gratuito", gate: false, destacado: true, dias: 2, bpm: 128, tono: "8A", nota: 220, h: [190, 260], desc: "Pack de demostración con 3 edits de club. 128 BPM · Tono: Am · 8A. Contenido ficticio.", archivos: [["neon-nights-vol1.zip", "zip", 48_300_000], ["neon-nights-preview.mp3", "mp3", 4_200_000]] },
  { id: "d2", titulo: "Midnight Drive (Extended Mix)", tipo: "cancion", acceso: "gratuito", gate: true, dias: 5, bpm: 124, tono: "5A", nota: 196, h: [280, 330], desc: "Canción de ejemplo con Social Gate. 124 BPM · Tono: Cm. Contenido ficticio.", archivos: [["midnight-drive-extended.mp3", "mp3", 11_800_000], ["midnight-drive-extended.wav", "wav", 58_000_000]] },
  { id: "d3", titulo: "Cumbia Club Edit", tipo: "cancion", acceso: "gratuito", gate: false, dias: 9, bpm: 100, tono: "10B", nota: 262, h: [30, 350], desc: "Edit de demostración listo para descargar. 100 BPM · Tono: D. Contenido ficticio.", archivos: [["cumbia-club-edit.mp3", "mp3", 9_100_000]] },
  { id: "d4", titulo: "Afro House Essentials", tipo: "pack", acceso: "exclusivo", dias: 12, bpm: 122, tono: "6A", nota: 175, h: [140, 200], destacado: false, desc: "Pack exclusivo de ejemplo: se desbloquea con la clave de prueba. 122 BPM · Tono: Gm. Contenido ficticio.", archivos: [["afro-house-essentials.zip", "zip", 96_500_000]] },
  { id: "d5", titulo: "Sunrise Set — Lanzamiento", tipo: "lanzamiento", acceso: "exclusivo", dias: 1, bpm: 126, tono: "9A", nota: 247, h: [20, 320], desc: "Lanzamiento exclusivo de demostración. 126 BPM · Tono: Em. Contenido ficticio.", archivos: [["sunrise-set.wav", "wav", 72_400_000], ["sunrise-set.mp3", "mp3", 14_300_000]] },
  { id: "d6", titulo: "Mashup Pack 2027", tipo: "pack", acceso: "gratuito", gate: true, dias: 15, bpm: 130, tono: "11B", nota: 294, h: [310, 20], desc: "Mashups de ejemplo con Social Gate. 130 BPM · Tono: A. Contenido ficticio.", archivos: [["mashup-pack-2027.zip", "zip", 63_000_000]] },
  { id: "d7", titulo: "Acapellas Vol. 3", tipo: "pack", acceso: "gratuito", gate: false, dias: 20, bpm: 118, tono: "4B", nota: 233, h: [210, 170], desc: "Acapellas ficticias para probar descargas. 118 BPM · Tono: Ab. Contenido ficticio.", archivos: [["acapellas-vol3.zip", "zip", 31_200_000]] },
  { id: "d8", titulo: "Colección Verano (Exclusiva)", tipo: "coleccion", acceso: "exclusivo", dias: 3, bpm: 125, tono: "7A", nota: 208, h: [45, 10], desc: "Colección de demostración que reúne los packs exclusivos. Contenido ficticio.", archivos: [], items: ["d4", "d5"] },
];

const REQ = [
  { red: "instagram", accion: "seguir", url: "https://instagram.com/" },
  { red: "soundcloud", accion: "seguir", url: "https://soundcloud.com/" },
] as const;

let cache: { productos: StoreProducto[]; archivos: Map<string, StoreArchivo[]> } | null = null;

function construir() {
  if (cache) return cache;
  const archivos = new Map<string, StoreArchivo[]>();
  const productos = DEFS.map((d): StoreProducto => {
    const fs = d.archivos.map(([nombre, formato, bytes], i): StoreArchivo => ({ id: `${d.id}-f${i}`, nombre, formato, bytes }));
    archivos.set(d.id, fs);
    return {
      id: d.id,
      slug: `demo-${d.id}`,
      titulo: d.titulo,
      tipo: d.tipo,
      acceso: d.acceso,
      descripcion: d.desc,
      portada: crearPortada(d.titulo, d.h[0], d.h[1]),
      preview: d.tipo === "coleccion" ? null : crearPreview(d.bpm, d.nota),
      destacado: !!d.destacado,
      publicado: new Date(Date.now() - d.dias * 86_400_000).toISOString(),
      numArchivos: fs.length,
      requisitos: d.gate ? REQ.map((r, i) => ({ id: `${d.id}-r${i}`, ...r })) : [],
      items: d.items ?? [],
    };
  });
  cache = { productos, archivos };
  return cache;
}

const tokenValido = (t: string) => {
  const m = /^demo\.(\d+)$/.exec(t);
  return !!m && Date.now() < Number(m[1]);
};

/** Archivo de texto que se «descarga» en el demo (no es música). */
function archivoDemo(nombre: string): { ok: true; url: string; nombre: string } {
  const txt = `ARCHIVO DE DEMOSTRACIÓN\n\n"${nombre}" no es un archivo real.\nEste demo de JP WISLEYS MULTIMEDIA STORE no entrega música: solo prueba el flujo de descarga.\n`;
  return { ok: true, url: URL.createObjectURL(new Blob([txt], { type: "text/plain" })), nombre: `DEMO-${nombre}.txt` };
}

const buscarArchivo = (id: string) => [...construir().archivos.values()].flat().find((a) => a.id === id);

export const apiDemo: StoreApi = {
  demo: true,
  async catalogo() {
    await esperar(200);
    return { disponible: true, productos: construir().productos };
  },
  async biblioteca(tokens) {
    await esperar(200);
    const validos = tokens.filter(tokenValido);
    if (!validos.length) return { items: [], tokensValidos: [] };
    const { productos, archivos } = construir();
    const items: BibliotecaItem[] = productos
      .filter((p) => p.acceso === "exclusivo")
      .map((p) => ({
        producto: p,
        archivos: p.tipo === "coleccion" ? p.items.flatMap((id) => archivos.get(id) ?? []) : (archivos.get(p.id) ?? []),
      }));
    return { items, tokensValidos: validos };
  },
  async activarClave(codigo) {
    await esperar();
    if (codigo.toUpperCase().replace(/[^A-Z0-9]/g, "") !== CLAVE_NORMAL)
      return { ok: false, error: `Clave no válida. En el demo usa ${CLAVE_DEMO}.` };
    const expira = Date.now() + 3_600_000;
    return { ok: true, token: `demo.${expira}`, expira };
  },
  async descargarConClave(token, archivoId) {
    await esperar();
    const a = buscarArchivo(archivoId);
    if (!tokenValido(token) || !a) return { ok: false, error: "Este archivo no está disponible en tu biblioteca." };
    return archivoDemo(a.nombre);
  },
  async descargarLibre(archivoId) {
    await esperar();
    const a = buscarArchivo(archivoId);
    return a ? archivoDemo(a.nombre) : { ok: false, error: "Archivo no disponible." };
  },
  async archivosLibres(productoId) {
    await esperar(150);
    return construir().archivos.get(productoId) ?? [];
  },
  async enlacesLibres() { await esperar(100); return []; },
  async registrarClickEnlace() { await esperar(50); return { ok: true }; },
  async solicitar() {
    await esperar();
    return { ok: true, duplicada: false };
  },
};
