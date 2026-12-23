import { describe, expect, it } from "vitest";
import { aDjTrack, extraerBpm, extraerTonalidad, type StoreProducto } from "@/lib/store-tipos";

const producto = (o: Partial<StoreProducto>): StoreProducto => ({
  id: "1",
  slug: "x",
  titulo: "Pack",
  tipo: "pack",
  acceso: "gratuito",
  descripcion: "",
  portada: null,
  preview: "https://cdn.test/a.mp3",
  destacado: false,
  publicado: null,
  numArchivos: 1,
  requisitos: [],
  items: [],
  ...o,
});

describe("reproductor DJ · extracción de datos de la pista", () => {
  it("lee el BPM solo cuando está escrito y es razonable", () => {
    expect(extraerBpm("Tech House 128 BPM")).toBe(128);
    expect(extraerBpm("Edit 128,5bpm")).toBe(128.5);
    expect(extraerBpm("Pack Verano 2026")).toBeUndefined();
    expect(extraerBpm("Set 1280 BPM")).toBeUndefined();
    expect(extraerBpm("300 bpm")).toBeUndefined();
  });

  it("lee la tonalidad Camelot y la notación musical con prefijo", () => {
    expect(extraerTonalidad("Remix 8A")).toBe("8A");
    expect(extraerTonalidad("Tono: F#m")).toBe("F#m");
    expect(extraerTonalidad("key am - 12B")).toBe("12B / Am");
    expect(extraerTonalidad("Un Amor 3 canciones")).toBeUndefined();
  });

  it("convierte un producto en pista solo si tiene adelanto", () => {
    expect(aDjTrack(producto({ preview: null }))).toBeNull();
    expect(aDjTrack(producto({ titulo: "Edit 130 BPM 8A", portada: "https://cdn.test/p.jpg" }))).toEqual({
      id: "1",
      titulo: "Edit 130 BPM 8A",
      previewUrl: "https://cdn.test/a.mp3",
      portadaUrl: "https://cdn.test/p.jpg",
      bpmBase: 130,
      tonalidad: "8A",
    });
    expect(aDjTrack(producto({}))).toEqual({ id: "1", titulo: "Pack", previewUrl: "https://cdn.test/a.mp3" });
  });
});
