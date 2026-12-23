import { createFileRoute } from "@tanstack/react-router";
import { Cabecera } from "@/components/jp/Cabecera";
import { Artista, Portada } from "@/components/jp/Portada";
import { Musica, Redes } from "@/components/jp/Musica";
import { Generos } from "@/components/jp/PropuestaMusical";
import { Rider, Tarifas } from "@/components/jp/Comercial";
import { Contratacion } from "@/components/jp/Contratacion";
import { Contacto, Pie } from "@/components/jp/ContactoPie";
import { AnimacionesJP } from "@/components/jp/AnimacionesJP";
import { ChispasClick } from "@/components/jp/ChispasClick";
import { MarquesinaGeneros } from "@/components/jp/Marquesinas";

const TITULO = "JP WISLEYS | DJ y productor en Bogotá, Colombia";
const DESCRIPCION =
  "DJ y productor colombiano en Bogotá. Groove con carácter urbano: house, afro house, tech house, guaracha, hip hop y perreo. Contratación, tarifas 2027 y rider técnico.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITULO },
      { name: "description", content: DESCRIPCION },
      { property: "og:title", content: TITULO },
      { property: "og:description", content: DESCRIPCION },
      { property: "og:type", content: "website" },
      { name: "twitter:title", content: TITULO },
      { name: "twitter:description", content: DESCRIPCION },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <AnimacionesJP>
      <ChispasClick />
      <Cabecera />
      <main className="jp-pagina">
        <Portada />
        <MarquesinaGeneros />
        <Artista />
        <Musica />
        <Generos />
        <Tarifas />
        <Contratacion />
        <Rider />
        <Contacto />
        <Redes />
      </main>
      <Pie />
    </AnimacionesJP>
  );
}
