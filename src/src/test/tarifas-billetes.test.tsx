import { renderToStaticMarkup } from "react-dom/server";
import { it, expect } from "vitest";
import { Tarifas } from "@/components/jp/TarifasBilletes";

it("renderiza las siete tarifas oficiales sobre la lámina de diseño de los billetes", () => {
  const html = renderToStaticMarkup(<Tarifas />);
  for (const text of [
    "$150.000",
    "$200.000",
    "$300.000",
    "$450.000",
    "$600.000",
    "Por propuesta",
    "50%",
    "Eventos privados",
    "Discotecas y bares",
    "Eventos empresariales y comunitarios",
    "Cundinamarca",
    "Eventos nacionales",
    "Festivales y eventos masivos",
    "Hora adicional",
    "Condiciones de contratación",
    "Contratar",
    "THE DAILY NEWS",
    "ENEMIGO PÚBLICO",
    "VALOR ARTÍSTICO",
    "NO ES DINERO DE CURSO LEGAL",
  ])
    expect(html).toContain(text);
  expect((html.match(/class="bj-billete tm-billete"/g) ?? []).length).toBe(7);
  expect(html).not.toContain("PABLO ESCOBAR");
  expect(html).not.toContain("BLACK GOLD");
});

it("usa la plantilla aprobada, serial individual, cinta JP animada y firma oficial", () => {
  const html = renderToStaticMarkup(<Tarifas />);
  expect(html).toContain("/billete-plantilla-2027.webp");
  expect(html).toContain("/billete-plantilla-sin-cop-2027.webp");
  expect(html).toContain("Cinta de seguridad holográfica con monograma JP");
  expect((html.match(/class="tm-haz"/g) ?? []).length).toBe(7);
  expect(html).toContain('<span class="tm-serie-num">001</span>');
  expect(html).toContain('<span class="tm-serie-num">007</span>');
  expect(html).toContain("Firma de JP WISLEYS");
  expect(html).not.toContain("PABLO");
});
