import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { StorePage } from "@/components/store/StorePage";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/">{children}</a>,
}));

beforeAll(() => {
  let n = 0;
  URL.createObjectURL = () => `blob:demo-${n++}`;
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView = vi.fn();
  window.matchMedia ??= ((q: string) => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })) as never;
});

function pintar(filtro?: { acceso?: "gratuito" | "exclusivo"; tipo?: "pack" }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <StorePage demo {...(filtro ? { filtroInicial: filtro } : {})} />
    </QueryClientProvider>,
  );
}

describe("tienda con filtro inicial desde la URL", () => {
  it("abre en Packs gratis y baja al catálogo", async () => {
    pintar({ acceso: "gratuito", tipo: "pack" });
    const chipGratis = await screen.findByRole("button", { name: "Gratis" });
    expect(chipGratis.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getByRole("button", { name: "Packs" }).getAttribute("aria-pressed")).toBe("true");
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled());
  });

  it("sin filtro muestra todo y no se desplaza", async () => {
    (Element.prototype.scrollIntoView as ReturnType<typeof vi.fn>).mockClear();
    pintar();
    const chip = await screen.findByRole("button", { name: "Todos" });
    expect(chip.getAttribute("aria-pressed")).toBe("true");
    await new Promise((r) => setTimeout(r, 300));
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled();
  });
});
