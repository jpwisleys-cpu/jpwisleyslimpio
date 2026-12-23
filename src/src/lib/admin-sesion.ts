// Sesión del administrador con llave maestra (token firmado de 8 h guardado en sessionStorage).
const CLAVE = "jp_admin_token";

export function leerTokenAdmin(): string | null {
  try {
    if (typeof window === "undefined") return null;
    const raw = window.sessionStorage.getItem(CLAVE);
    if (!raw) return null;
    const { token, expira } = JSON.parse(raw) as { token: string; expira: number };
    if (!token || Date.now() >= expira) {
      window.sessionStorage.removeItem(CLAVE);
      return null;
    }
    return token;
  } catch {
    return null;
  }
}

export function guardarTokenAdmin(token: string, expira: number): void {
  try {
    window.sessionStorage.setItem(CLAVE, JSON.stringify({ token, expira }));
  } catch {
    /* almacenamiento bloqueado */
  }
}

export function borrarTokenAdmin(): void {
  try {
    window.sessionStorage.removeItem(CLAVE);
  } catch {
    /* nada */
  }
}
