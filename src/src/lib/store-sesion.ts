// Claves activadas en este navegador (tokens firmados por el servidor). Solo cliente.
let CLAVE = "jpw_store_sesiones";

/** El demo guarda sus claves aparte, para no mezclarlas con las de la tienda real. */
export function fijarSesionDemo(demo: boolean): void {
  CLAVE = demo ? "jpw_store_demo_sesiones" : "jpw_store_sesiones";
}

interface Sesion {
  token: string;
  expira: number;
}

function leer(): Sesion[] {
  try {
    if (typeof window === "undefined") return [];
    const raw = window.localStorage.getItem(CLAVE);
    const lista = raw ? (JSON.parse(raw) as Sesion[]) : [];
    return lista.filter((s) => s && typeof s.token === "string" && Date.now() < s.expira);
  } catch {
    return [];
  }
}

function escribir(lista: Sesion[]): void {
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(lista));
  } catch {
    /* almacenamiento bloqueado */
  }
}

export const tokensGuardados = (): string[] => leer().map((s) => s.token);

export function guardarSesion(token: string, expira: number): void {
  const resto = leer().filter((s) => s.token !== token);
  escribir([...resto, { token, expira }].slice(-10));
}

/** Conserva solo los tokens que el servidor confirmó como válidos. */
export function conservarSolo(tokens: string[]): void {
  escribir(leer().filter((s) => tokens.includes(s.token)));
}

export function olvidarTodo(): void {
  escribir([]);
}
