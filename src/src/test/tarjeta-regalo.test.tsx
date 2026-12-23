import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TarjetaRegalo } from "@/components/jp/TarjetaRegalo";
import { PACK_GRATIS_SOUNDCLOUD } from "@/lib/datos-jp";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children, to, search, ...resto }: { children: ReactNode; to: string; search?: Record<string, string> }) => (
    <a href={`${to}${search ? `?${new URLSearchParams(search).toString()}` : ""}`} {...resto}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
});

describe("TarjetaRegalo", () => {
  it("lleva a la tienda y ofrece la descarga directa en SoundCloud", () => {
    vi.stubGlobal("fetch", vi.fn(async (_url: string) => ({ ok: false })));
    render(<TarjetaRegalo />);
    const tienda = screen.getByRole("link", { name: /packs gratis en la tienda/i });
    expect(tienda.getAttribute("href")).toBe("/store?acceso=gratuito&tipo=pack");
    const descarga = screen.getByRole("link", { name: /descarga directa/i });
    expect(descarga.getAttribute("href")).toBe(PACK_GRATIS_SOUNDCLOUD);
    expect(descarga.getAttribute("target")).toBe("_blank");
    expect(descarga.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText("Obtener")).toBeTruthy();
    expect(screen.getByText("Descargar")).toBeTruthy();
  });

  it("abre la caja con clic, muestra la carátula real de SoundCloud y se cierra con Escape", async () => {
    const fetchMock = vi.fn(async (_url: string) => ({
      ok: true,
      json: async () => ({ thumbnail_url: "https://i1.sndcdn.com/artworks-x-t500x500.jpg" }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    const { container } = render(<TarjetaRegalo />);
    const raiz = container.querySelector(".regalo") as HTMLElement;
    expect(raiz.getAttribute("data-abierta")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: /abrir la caja/i }));
    expect(raiz.getAttribute("data-abierta")).toBe("true");
    await waitFor(() =>
      expect(screen.getByAltText(/carátula del pack/i).getAttribute("src")).toContain("sndcdn.com"),
    );
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(encodeURIComponent(PACK_GRATIS_SOUNDCLOUD));
    fireEvent.keyDown(document, { key: "Escape" });
    expect(raiz.getAttribute("data-abierta")).toBe("false");
  });

  it("no inventa una imagen si SoundCloud no responde", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new Error("sin red"); }));
    render(<TarjetaRegalo />);
    fireEvent.click(screen.getByRole("button", { name: /abrir la caja/i }));
    await new Promise((r) => setTimeout(r, 20));
    expect(screen.queryByAltText(/carátula del pack/i)).toBeNull();
  });
});
