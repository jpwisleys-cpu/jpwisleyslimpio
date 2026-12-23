// Acceso del administrador con llave maestra. Solo servidor.
// La llave vive en el secreto JP_MASTER_KEY; nunca se guarda en el código ni en la base de datos.
// Al entrar con la llave correcta se emite un token firmado (HMAC-SHA256) que caduca en 8 horas.
// Cambiar la llave en los secretos invalida todas las sesiones abiertas.

const enc = new TextEncoder();
const DURACION_MS = 8 * 60 * 60 * 1000;
export const LARGO_MINIMO_LLAVE = 10;

const hex = (b: ArrayBuffer): string =>
  [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");

async function hmac(clave: string, mensaje: string): Promise<string> {
  const k = await crypto.subtle.importKey(
    "raw",
    enc.encode(clave),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(await crypto.subtle.sign("HMAC", k, enc.encode(mensaje)));
}

/** Comparación en tiempo constante de dos cadenas de igual longitud. */
function iguales(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

const llaveMaestra = (): string => (process.env["JP_MASTER_KEY"] ?? "").trim();

export const adminConfigurado = (): boolean => llaveMaestra().length >= LARGO_MINIMO_LLAVE;

export async function claveCorrecta(intento: string): Promise<boolean> {
  if (!adminConfigurado()) return false;
  const [a, b] = await Promise.all([hmac("jp-cmp", intento), hmac("jp-cmp", llaveMaestra())]);
  return iguales(a, b);
}

export async function emitirToken(ahora = Date.now()): Promise<{ token: string; expira: number }> {
  const expira = ahora + DURACION_MS;
  const nonce = hex(crypto.getRandomValues(new Uint8Array(12)).buffer);
  const carga = `${expira}.${nonce}`;
  const firma = await hmac(`jp-token:${llaveMaestra()}`, carga);
  return { token: `${carga}.${firma}`, expira };
}

export async function tokenValido(token: string, ahora = Date.now()): Promise<boolean> {
  if (!adminConfigurado()) return false;
  const partes = token.split(".");
  if (partes.length !== 3) return false;
  const [exp, nonce, firma] = partes as [string, string, string];
  if (!/^\d+$/.test(exp) || Number(exp) <= ahora) return false;
  return iguales(await hmac(`jp-token:${llaveMaestra()}`, `${exp}.${nonce}`), firma);
}

// --- Freno a intentos fallidos (por IP y global). En memoria: es un freno de mejor esfuerzo por instancia.
const MAX_FALLOS = 5;
const VENTANA_MS = 15 * 60 * 1000;
const fallos = new Map<string, { n: number; hasta: number }>();

export function bloqueado(ip: string, ahora = Date.now()): boolean {
  for (const k of [ip, "*"]) {
    const f = fallos.get(k);
    if (f && f.hasta > ahora && f.n >= (k === "*" ? MAX_FALLOS * 4 : MAX_FALLOS)) return true;
  }
  return false;
}

export function registrarFallo(ip: string, ahora = Date.now()): void {
  for (const k of [ip, "*"]) {
    const f = fallos.get(k);
    fallos.set(
      k,
      f && f.hasta > ahora ? { n: f.n + 1, hasta: f.hasta } : { n: 1, hasta: ahora + VENTANA_MS },
    );
  }
}

export function limpiarFallos(ip: string): void {
  fallos.delete(ip);
}

export const _reiniciarFallosParaPruebas = (): void => fallos.clear();
