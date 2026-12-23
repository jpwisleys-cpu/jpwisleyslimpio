/**
 * Registra una operación administrativa (acción, elemento y resultado; nunca claves ni datos sensibles).
 * Si la tabla aún no existe, la operación sigue funcionando.
 */
export async function registrar<T>(
  accion: string,
  elemento: string,
  fn: () => Promise<T>,
): Promise<T> {
  const anotar = async (resultado: "ok" | "error") => {
    try {
      const { db } = await import("./admin-servidor.server");
      await db().from("store_admin_log").insert({ accion, elemento, resultado });
    } catch (e) {
      console.error("[store] registro", e);
    }
  };
  try {
    const r = await fn();
    await anotar("ok");
    return r;
  } catch (e) {
    await anotar("error");
    throw e;
  }
}
