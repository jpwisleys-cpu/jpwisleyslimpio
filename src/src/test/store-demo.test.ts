import { beforeAll, describe, expect, it } from "vitest";
import { apiDemo, CLAVE_DEMO } from "@/lib/store-demo";

beforeAll(() => {
  let n = 0;
  URL.createObjectURL = () => `blob:demo-${n++}`;
});

describe("modo demo de la tienda", () => {
  it("ofrece un catálogo ficticio con previews y colección", async () => {
    const { disponible, productos } = await apiDemo.catalogo();
    expect(disponible).toBe(true);
    expect(productos.length).toBeGreaterThanOrEqual(6);
    expect(productos.some((p) => p.tipo === "coleccion" && p.items.length > 0)).toBe(true);
    expect(productos.filter((p) => p.tipo !== "coleccion").every((p) => !!p.preview)).toBe(true);
  });

  it("rechaza claves ajenas y desbloquea el contenido exclusivo con la clave de prueba", async () => {
    expect((await apiDemo.activarClave("XXXX-YYYY-ZZZZ")).ok).toBe(false);
    const r = await apiDemo.activarClave(CLAVE_DEMO.toLowerCase());
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const bib = await apiDemo.biblioteca([r.token, "token-falso"]);
    expect(bib.tokensValidos).toEqual([r.token]);
    expect(bib.items.every((i) => i.producto.acceso === "exclusivo")).toBe(true);
    const archivo = bib.items.flatMap((i) => i.archivos)[0]!;
    expect((await apiDemo.descargarConClave(r.token, archivo.id)).ok).toBe(true);
    expect((await apiDemo.descargarConClave("token-falso", archivo.id)).ok).toBe(false);
  });

  it("entrega un archivo de texto de demostración, nunca música real", async () => {
    const { productos } = await apiDemo.catalogo();
    const libre = productos.find((p) => p.acceso === "gratuito" && p.requisitos.length === 0)!;
    const [f] = await apiDemo.archivosLibres(libre.id);
    const d = await apiDemo.descargarLibre(f!.id);
    expect(d.ok && d.nombre.startsWith("DEMO-") && d.nombre.endsWith(".txt")).toBe(true);
  });
});
