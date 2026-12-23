import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { MusicManager } from "@/components/admin/MusicManager";

vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <a href="/store">{children}</a>,
}));
vi.mock("@/lib/store-admin.functions", () => ({
  adminStoreListar: async () => ({
    disponible: true,
    sesionesConfiguradas: true,
    productos: [],
    solicitudes: [],
    claves: [],
    metricas: { descargas: 0, descargas30: 0, pendientes: 0, clavesActivas: 0 },
  }),
}));
vi.mock("@/lib/store-gestion.functions", () => ({
  adminStoreGestion: async () => ({ descargas: [], descargasExternas: [], archivos: [], clavesSolicitud: [] }),
  adminStoreExtra: async () => ({
    disponible: false,
    borrador: {},
    publicado: {},
    fichas: {},
    registro: [],
    activaciones: [],
  }),
}));

describe("Music Manager", () => {
  it("abre las 18 secciones sin errores", async () => {
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MusicManager />
      </QueryClientProvider>,
    );
    const nav = await screen.findByRole("navigation", { name: /secciones/i });
    const botones = [...nav.querySelectorAll("button")];
    expect(botones).toHaveLength(18);
    for (const b of botones) {
      fireEvent.click(b);
      expect(b.textContent).toBeTruthy();
    }
    fireEvent.click(screen.getByRole("button", { name: "Contenido de la tienda" }));
    expect(await screen.findByText(/ampliación de la base de datos/i)).toBeTruthy();
  });
});
