import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { Rider } from "@/components/jp/Comercial";

it("presenta el resumen y mantiene el rider completo cerrado inicialmente", () => {
  const html = renderToStaticMarkup(<Rider />);
  expect(html).toContain("Rider técnico");
  expect(html).toContain("TEMPORADA 2027");
  expect(html).toContain("VER REQUERIMIENTOS TÉCNICOS");
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('id="rider-especificaciones"');
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain("Cabina DJ profesional y mesa de trabajo.");
  expect(html).toContain("Sistema de sonido profesional y monitor de retorno.");
});

it("conserva los modelos y las secciones técnicas dentro del acordeón", () => {
  const html = renderToStaticMarkup(<Rider />);
  for (const modelo of [
    "DDJ-FLX4",
    "DDJ-400",
    "DDJ-800",
    "DDJ-1000",
    "DDJ-SB",
    "DDJ-SB2",
    "DDJ-SB3",
    "DDJ-RR",
    "XDJ-XZ",
    "DDJ-RX",
    "DDJ-XP1",
    "DDJ-RB",
    "DDJ-RZ",
    "XDJ-AZ",
    "CDJ-2000 Nexus",
    "CDJ-3000",
  ])
    expect(html).toContain(modelo);
  for (const seccion of [
    "A. Consolas y controladoras compatibles",
    "B. Reproductores profesionales",
    "C. Cabina de retorno para el DJ",
    "D. COMPUTADOR (SOLO SI ES NECESARIO)",
    "E. VISUALES Y CONEXIONES",
    "F. Lista de verificación",
  ])
    expect(html).toContain(seccion);
  expect(html).toContain("Preguntar a JP por WhatsApp");
  expect(html).toContain("Descargar rider técnico");
});
