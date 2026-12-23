import { describe, expect, it } from "vitest";
import { construirAnalitica } from "@/lib/analitica";

const base = {
  dias: 7,
  desdeIso: "2026-12-01T05:00:00.000Z",
  visitas: [
    {
      visitor_id: "visitor-0001",
      session_id: "session-0001",
      path: "/",
      referrer_host: null,
      source: "directo",
      utm_source: null,
      utm_medium: null,
      utm_campaign: null,
      device: "mobile",
      browser: "Chrome",
      os: "Android",
      country: "CO",
      city: "Bogota",
      created_at: "2026-12-02T12:00:00.000Z",
    },
  ],
  eventos: [
    {
      visitor_id: "visitor-0001",
      event: "section_view",
      label: "musica",
      path: "/",
      created_at: "2026-12-02T12:01:00.000Z",
    },
    {
      visitor_id: "visitor-0001",
      event: "soundcloud_play",
      label: "SCARFACE",
      path: "/",
      created_at: "2026-12-02T12:02:00.000Z",
    },
    {
      visitor_id: "visitor-0001",
      event: "click_cta",
      label: "Solicitar fecha",
      path: "/",
      created_at: "2026-12-02T12:03:00.000Z",
    },
    {
      visitor_id: "visitor-0001",
      event: "scroll_depth",
      label: "75%",
      path: "/",
      created_at: "2026-12-02T12:04:00.000Z",
    },
  ],
  mensajes: [],
  propuestas: [],
  fuentePorVisitante: {},
  previo: { visitas: 0, visitantes: 0 },
};

describe("analítica de audiencia", () => {
  it("resume secciones, reproducciones, CTAs y profundidad", () => {
    const resultado = construirAnalitica(base);
    expect(resultado.kpis.seccionesVistas).toBe(1);
    expect(resultado.kpis.reproducciones).toBe(1);
    expect(resultado.kpis.clicsAccion).toBe(1);
    expect(resultado.seccionesVistas[0]?.nombre).toBe("musica");
    expect(resultado.reproducciones[0]?.nombre).toBe("SCARFACE");
    expect(resultado.clics[0]?.nombre).toBe("Solicitar fecha");
    expect(resultado.profundidad[0]?.nombre).toBe("75%");
  });
});
