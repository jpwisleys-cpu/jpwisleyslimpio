import { createMiddleware } from "@tanstack/react-start";
import { leerTokenAdmin } from "./admin-sesion";

/**
 * Deja pasar solo a quien entró con la llave maestra (secreto JP_MASTER_KEY).
 * El navegador envía el token firmado de 8 h en la cabecera x-jp-admin-token.
 */
export const requireAdmin = createMiddleware({ type: "function" })
  .client(async ({ next }) => {
    const token = leerTokenAdmin();
    return next({ headers: token ? { "x-jp-admin-token": token } : {} });
  })
  .server(async ({ next }) => {
    const { getRequest } = await import("@tanstack/react-start/server");
    const { tokenValido } = await import("./admin.server");
    const token = getRequest()?.headers.get("x-jp-admin-token") ?? "";
    if (!token || !(await tokenValido(token)))
      throw new Error("No autorizado: inicia sesión con la llave maestra.");
    return next({ context: { adminEmail: "llave-maestra" } });
  });
