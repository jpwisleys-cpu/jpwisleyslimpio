import { useState } from "react";
import {
  Check,
  ChevronDown,
  Download,
  Info,
  Monitor,
  Speaker,
  Cable,
  Laptop,
  Disc3,
} from "lucide-react";
import {
  RIDER_CABINA,
  RIDER_COMPUTADOR,
  RIDER_CONTROLADORES,
  RIDER_INTRO,
  RIDER_MENSAJE_WA,
  RIDER_REPRODUCTORES,
  RIDER_VISUALES,
  urlWhatsapp,
} from "@/lib/datos-jp";
import { abrirImpresion, esc } from "@/lib/jp-imprimir";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { BOTON_PRINCIPAL, BOTON_VIDRIO, Logo, Seccion } from "./ui-jp";
import { IconoRed } from "./IconoRed";

export { Tarifas } from "./TarifasBilletes";

export function descargarRider() {
  const lista = (items: string[]) => `<ul>${items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>`;
  const cuerpo =
    `<h1>RIDER TÉCNICO · TEMPORADA 2027</h1><p><strong>JP WISLEYS</strong> · DJ | PRODUCER</p><p>${esc(RIDER_INTRO)}</p>` +
    `<h2>Consolas y controladores compatibles</h2>${lista(RIDER_CONTROLADORES.map((c) => c.nombre))}` +
    `<h2>Reproductores profesionales</h2>${lista(RIDER_REPRODUCTORES.map((c) => c.nombre))}` +
    `<h2>${esc(RIDER_CABINA.titulo)}</h2><p>${esc(RIDER_CABINA.texto)}</p>${lista(RIDER_CABINA.elementos)}` +
    `<h2>${esc(RIDER_COMPUTADOR.titulo)}</h2><p>${esc(RIDER_COMPUTADOR.texto)}</p>${lista(RIDER_COMPUTADOR.software)}<p>${esc(RIDER_COMPUTADOR.nota)}</p>` +
    `<h2>${esc(RIDER_VISUALES.titulo)}</h2><p>${esc(RIDER_VISUALES.texto)}</p>` +
    `<h2>Lista de verificación</h2>${lista(LISTA_SENCILLA)}` +
    `<p>Consulta por WhatsApp: ${esc(RIDER_MENSAJE_WA)}</p>`;
  if (!abrirImpresion("Rider técnico JP WISLEYS 2027", cuerpo)) {
    window.alert("Permite las ventanas emergentes para descargar el rider en PDF.");
  }
}

interface Ampliada {
  titulo: string;
  detalle: string;
  imagen: string;
}

interface FotoEquipo {
  marca: string;
  modelo: string;
  nombre: string;
  imagen: string;
  fuente?: string;
}

const FOTOS_CONTROLADORES: FotoEquipo[] = [
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-FLX4",
    nombre: "Controlador DJ de 2 canales",
    imagen:
      "https://www.pioneerdj.com/product-images/556/d067d24e-28a0-42d1-ac50-5cf2392f755e/ddj-flx4_1.png",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-400",
    nombre: "Controlador DJ de 2 canales",
    imagen:
      "https://images.microcms-assets.io/assets/3b9e29ce734e49babfedb3f8d1e728e3/279dabc47e6244a590786f090958c70e/D4175A36-155F-46B6-BF15-57CC92322556.png",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-800",
    nombre: "Controlador DJ de 2 canales",
    imagen: "https://muzikussu.com/pioneer-dj-ddj-800-2-kanal-rekordbox-controller-519-17-B.webp",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-1000",
    nombre: "Controlador DJ de 4 canales",
    imagen: "https://digitaldjgear.com/wp-content/uploads/2022/03/1305675.jpg",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-SB",
    nombre: "Controlador DJ compacto",
    imagen:
      "https://www.pioneerdj.com/product-images/737/03cd35dc-6ca2-4462-850a-eb4d4f8bc4c7/ddj-sb_1.png",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-SB2",
    nombre: "Controlador DJ de 2 canales",
    imagen: "https://d1aeri3ty3izns.cloudfront.net/media/14/145921/1200/preview.jpg",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-SB3",
    nombre: "Controlador DJ de 2 canales",
    imagen:
      "https://www.pitbullaudio.com/media/catalog/product/p/i/pio-ddj-sb3-11.jpg?bg-color=255%2C255%2C255&fit=bounds&height=&quality=100&width=",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-RR",
    nombre: "Controlador DJ portátil",
    imagen: "https://vintageking.com/media/catalog/product/p/i/pioneer-ddj-rr-1.jpg",
  },
  {
    marca: "Pioneer DJ",
    modelo: "XDJ-XZ",
    nombre: "Sistema DJ profesional todo en uno",
    imagen:
      "https://vietmusic.vn/cdn/shop/files/dj-controller-pioneer-dj-xdjxz-all-in-one-viet-music-2.jpg?v=1694312057",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-RX",
    nombre: "Controlador DJ de 4 canales",
    imagen:
      "https://www.pioneerdj.com/-/media/pioneerdj/images/products/controller/ddj-rx/black/ddj-rx-front_angle-black.png?h=400&hash=2D920564904904F90755BA58AA4AACF8&w=500",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-XP1",
    nombre: "Controlador de pads de actuación",
    imagen: "https://www.mh-friends.com/cgibin/img/1087083_2.jpg",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-RB",
    nombre: "Controlador DJ compacto",
    imagen:
      "https://x5music.vtexassets.com/arquivos/ids/181459/CONTROLADOR-PIONEER-DDJ-RBREKORDBOX.jpg?v=636942246272100000",
  },
  {
    marca: "Pioneer DJ",
    modelo: "DDJ-RZ",
    nombre: "Controlador DJ profesional",
    imagen:
      "https://images.musicstore.de/images/1280/pioneer-dj-ddj-rz-rekordbox-controlador-dj_1_DJE0005877-000.jpg",
  },
  {
    marca: "AlphaTheta",
    modelo: "XDJ-AZ",
    nombre: "Sistema DJ profesional todo en uno",
    imagen:
      "https://www.perfectcircuit.com/media/catalog/product/cache/03a2eb1bf90f8f063037025367d57dc8/A/l/AlphaTheta_XDJ-AZ_01.jpg",
  },
];

const FOTOS_REPRODUCTORES: FotoEquipo[] = [
  {
    marca: "Pioneer DJ",
    modelo: "CDJ-2000 Nexus",
    nombre: "Reproductor digital profesional",
    imagen:
      "https://i0.wp.com/adamch.com/wp/wp-content/uploads/2017/03/2000-nexus-1024x915.jpg?resize=880%2C786&ssl=1",
  },
  {
    marca: "Pioneer DJ",
    modelo: "CDJ-3000",
    nombre: "Multirreproductor DJ profesional",
    imagen: "https://www.prosoundgear.com/wp-content/uploads/2020/09/CDJ-3000-3.jpg",
  },
];

const FOTOS_CABINA = [
  {
    titulo: "Cabina y mesa DJ",
    imagen:
      "https://sova-audio.co.uk/cdn/shop/files/dj_booth_black_cdj3000_pioneer_v10_sova_audio_2.jpg?v=1694683040",
  },
  {
    titulo: "Monitores de sonido",
    imagen: "https://files.soniccdn.com/files/2021/03/30/pioneer_VM-80_hero3.jpg",
  },
  {
    titulo: "Sistema de refuerzo estéreo",
    imagen:
      "https://images.squarespace-cdn.com/content/v1/674f744559a39063c3fb1741/4d56b123-cf76-424c-9b63-40a1a862bd05/Pakke%2B4%2Bmed%2Bpult.jpg",
  },
  {
    titulo: "Subwoofers o bajos",
    imagen: "https://r2.gear4music.com/media/90/904532/1200/preview.jpg",
  },
];

const FOTO_COMPUTADOR = "https://cdn.rekordbox.com/files/20200311111052/DJing-Intuitivedesign.jpg";
const FOTO_VISUALES =
  "https://media.guitarcenter.com/is/image/MMGS7/L37499000000000-07-600x600.jpg";

const LISTA_SENCILLA = [
  "Un lugar con buen sonido: bafles y bajos.",
  "Una mesa o cabina para el DJ, con monitores.",
  "Un equipo DJ compatible (de la lista de arriba).",
  "Pantallas o visuales funcionando, si los habrá.",
];

function FotoProducto({
  marca,
  modelo,
  nombre,
  imagen,
  onAbrir,
}: FotoEquipo & { onAbrir: () => void }) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      aria-label={`Ampliar fotografía de ${marca} ${modelo}`}
      className="rider-producto cristal-sub group min-w-0 rounded-2xl p-3 text-left transition-all duration-300 hover:-translate-y-0.5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-jp-plata"
    >
      <span className="rider-producto-foto flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-white/95 p-2">
        <img
          src={imagen}
          alt={`${marca} ${modelo}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="mt-3 block text-[10px] uppercase tracking-[0.18em] text-jp-humo">
        {marca}
      </span>
      <span className="mt-1 block font-display text-sm font-bold text-jp-hielo">{modelo}</span>
      <span className="mt-1 block text-xs leading-snug text-jp-plata">{nombre}</span>
    </button>
  );
}

function FotoApoyo({
  titulo,
  imagen,
  onAbrir,
}: {
  titulo: string;
  imagen: string;
  onAbrir: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onAbrir}
      className="cristal-sub group min-w-0 rounded-2xl p-2.5 text-left transition-all hover:bg-white/10"
    >
      <span className="flex aspect-[16/10] items-center justify-center overflow-hidden rounded-xl bg-white/95 p-2">
        <img
          src={imagen}
          alt={titulo}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-contain"
        />
      </span>
      <span className="mt-2 block text-xs font-semibold text-jp-hielo">{titulo}</span>
    </button>
  );
}

export function Rider() {
  const [abierto, setAbierto] = useState(false);
  const [ampliada, setAmpliada] = useState<Ampliada | null>(null);

  const abrirFoto = (titulo: string, imagen: string, detalle: string) =>
    setAmpliada({ titulo, imagen, detalle });

  return (
    <Seccion id="rider">
      <div className="jp-luz-tarjeta revelar relative isolate overflow-hidden rounded-[2rem] border border-red-500/50 bg-black/45 p-5 shadow-[0_0_28px_-10px_rgb(220_38_38/0.38)] backdrop-blur-xl sm:p-8">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,rgb(127_29_29/0.30),transparent_58%),radial-gradient(ellipse_at_bottom_left,rgb(69_10_10/0.25),transparent_55%)]"
        />
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <Logo className="h-12 shrink-0 sm:h-14" />
          <div className="min-w-0">
            <p className="text-[10px] uppercase tracking-[0.32em] text-jp-champan">
              JP WISLEYS · DJ | PRODUCER
            </p>
            <h2 className="font-display mt-1 text-3xl font-bold uppercase leading-tight tracking-tight text-jp-hielo sm:text-5xl">
              Rider técnico
            </h2>
            <p className="text-xs uppercase tracking-[0.3em] text-jp-humo">TEMPORADA 2027</p>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-jp-plata">
              Para garantizar una presentación musical de calidad, el contratante deberá disponer de
              una cabina DJ profesional, equipos compatibles y condiciones técnicas adecuadas.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-2 sm:grid-cols-3">
          {[
            {
              icon: <Monitor className="h-4 w-4" />,
              texto: "Cabina DJ profesional y mesa de trabajo.",
            },
            {
              icon: <Speaker className="h-4 w-4" />,
              texto: "Sistema de sonido profesional y monitor de retorno.",
            },
            {
              icon: <Cable className="h-4 w-4" />,
              texto: "Equipos compatibles y conexiones técnicas funcionales.",
            },
          ].map((item) => (
            <div
              key={item.texto}
              className="cristal-sub flex min-h-[68px] items-center gap-3 rounded-xl px-3 py-3 text-xs leading-relaxed text-jp-plata sm:text-sm"
            >
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-red-300/20 bg-red-950/40 text-jp-champan">
                {item.icon}
              </span>
              <span>{item.texto}</span>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-xl text-xs leading-relaxed text-jp-humo">
            Consulta aquí las especificaciones técnicas necesarias para la perfecta presentación de
            JP WISLEYS.
          </p>
          <button
            type="button"
            aria-expanded={abierto}
            aria-controls="rider-especificaciones"
            onClick={() => setAbierto((valor) => !valor)}
            className="rider-toggle inline-flex min-h-12 w-full shrink-0 items-center justify-center gap-3 rounded-full border border-white/20 bg-white/[0.08] px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-jp-hielo shadow-[inset_0_1px_0_rgb(255_255_255/0.16),0_8px_28px_rgb(0_0_0/0.25)] backdrop-blur-2xl transition-all duration-300 hover:border-red-300/50 hover:bg-red-950/40 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-300 sm:w-auto"
          >
            {abierto ? "OCULTAR REQUERIMIENTOS" : "VER REQUERIMIENTOS TÉCNICOS"}
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-500 ${abierto ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>

      <div
        id="rider-especificaciones"
        aria-hidden={!abierto}
        className={`rider-expand ${abierto ? "rider-expand-abierto" : "rider-expand-cerrado"}`}
      >
        <div className="rider-expand-inner space-y-3 pt-3">
          <section className="jp-luz-tarjeta rounded-2xl border border-red-500/35 bg-black/35 p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-red-300/20 bg-red-950/40 text-jp-champan">
                <Disc3 className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-jp-hielo">
                  A. Consolas y controladoras compatibles
                </h3>
                <p className="mt-1 text-xs text-jp-humo">
                  Modelos incluidos en el rider actual. Selecciona una fotografía para ampliarla.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {FOTOS_CONTROLADORES.map((equipo) => (
                <FotoProducto
                  key={equipo.modelo}
                  {...equipo}
                  onAbrir={() =>
                    abrirFoto(`${equipo.marca} ${equipo.modelo}`, equipo.imagen, equipo.nombre)
                  }
                />
              ))}
            </div>
          </section>

          <section className="jp-luz-tarjeta rounded-2xl border border-red-500/35 bg-black/35 p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-4 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-red-300/20 bg-red-950/40 text-jp-champan">
                <Disc3 className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-jp-hielo">
                  B. Reproductores profesionales
                </h3>
                <p className="mt-1 text-xs text-jp-humo">
                  Reproductores Pioneer DJ contemplados en el rider.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:max-w-2xl">
              {FOTOS_REPRODUCTORES.map((equipo) => (
                <FotoProducto
                  key={equipo.modelo}
                  {...equipo}
                  onAbrir={() =>
                    abrirFoto(`${equipo.marca} ${equipo.modelo}`, equipo.imagen, equipo.nombre)
                  }
                />
              ))}
            </div>
          </section>

          <section className="jp-luz-tarjeta rounded-2xl border border-red-500/35 bg-black/35 p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-3">
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-jp-hielo">
                C. Cabina de retorno para el DJ
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-jp-plata">{RIDER_CABINA.texto}</p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {FOTOS_CABINA.map((foto) => (
                <FotoApoyo
                  key={foto.titulo}
                  {...foto}
                  onAbrir={() => abrirFoto(foto.titulo, foto.imagen, RIDER_CABINA.texto)}
                />
              ))}
            </div>
            <ul className="mt-4 flex flex-wrap gap-2">
              {RIDER_CABINA.elementos.map((elemento) => (
                <li
                  key={elemento}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-jp-plata"
                >
                  {elemento}
                </li>
              ))}
            </ul>
          </section>

          <section className="jp-luz-tarjeta rounded-2xl border border-red-500/35 bg-black/35 p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-red-300/20 bg-red-950/40 text-jp-champan">
                <Laptop className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-jp-hielo">
                  D. {RIDER_COMPUTADOR.titulo}
                </h3>
                <p className="mt-1 text-xs text-jp-humo">
                  Recurso opcional, únicamente cuando la presentación lo requiera.
                </p>
              </div>
            </div>
            <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <button
                type="button"
                onClick={() =>
                  abrirFoto(
                    "Computador portátil con software DJ",
                    FOTO_COMPUTADOR,
                    RIDER_COMPUTADOR.nota,
                  )
                }
                className="cristal-sub overflow-hidden rounded-xl bg-white/95 p-2"
              >
                <img
                  src={FOTO_COMPUTADOR}
                  alt="Computador portátil con interfaz de rekordbox"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full rounded-lg object-cover"
                />
              </button>
              <div>
                <p className="text-sm leading-relaxed text-jp-plata">{RIDER_COMPUTADOR.texto}</p>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {RIDER_COMPUTADOR.software.map((software) => (
                    <li
                      key={software}
                      className="rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-jp-hielo"
                    >
                      {software}
                    </li>
                  ))}
                </ul>
                <p className="mt-3 flex gap-2 text-xs leading-relaxed text-jp-humo">
                  <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {RIDER_COMPUTADOR.nota}
                </p>
              </div>
            </div>
          </section>

          <section className="jp-luz-tarjeta rounded-2xl border border-red-500/35 bg-black/35 p-4 backdrop-blur-xl sm:p-5">
            <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-jp-hielo">
              E. {RIDER_VISUALES.titulo}
            </h3>
            <div className="mt-3 grid items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
              <button
                type="button"
                onClick={() =>
                  abrirFoto(
                    "Visuales y conexiones audiovisuales",
                    FOTO_VISUALES,
                    RIDER_VISUALES.texto,
                  )
                }
                className="cristal-sub overflow-hidden rounded-xl bg-white/95 p-2"
              >
                <img
                  src={FOTO_VISUALES}
                  alt="Sistema audiovisual e iluminación para escenario DJ"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[16/10] w-full rounded-lg object-contain"
                />
              </button>
              <p className="text-sm leading-relaxed text-jp-plata">{RIDER_VISUALES.texto}</p>
            </div>
          </section>

          <section className="jp-luz-tarjeta rounded-2xl border border-red-500/35 bg-black/35 p-4 backdrop-blur-xl sm:p-5">
            <div className="mb-3 flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl border border-red-300/20 bg-red-950/40 text-jp-champan">
                <Check className="h-4 w-4" />
              </span>
              <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-jp-hielo">
                F. Lista de verificación
              </h3>
            </div>
            <p className="mb-3 text-sm text-jp-plata">
              ¿No sabes de rider técnico? Solo revisa que tu evento tenga:
            </p>
            <ul className="grid gap-2 sm:grid-cols-2">
              {LISTA_SENCILLA.map((texto) => (
                <li
                  key={texto}
                  className="cristal-sub flex items-start gap-3 rounded-xl px-4 py-3 text-sm text-jp-plata"
                >
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-jp-hielo" />
                  {texto}
                </li>
              ))}
            </ul>
            <a
              href={urlWhatsapp(RIDER_MENSAJE_WA)}
              target="_blank"
              rel="noopener noreferrer"
              className="cristal-sub mt-3 flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-jp-hielo transition-colors hover:bg-white/10"
            >
              <IconoRed nombre="WhatsApp" compacto /> Preguntar a JP por WhatsApp
            </a>
          </section>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" onClick={descargarRider} className={BOTON_PRINCIPAL}>
          <Download className="h-4 w-4" /> Descargar rider técnico
        </button>
        <a
          href={urlWhatsapp(RIDER_MENSAJE_WA)}
          target="_blank"
          rel="noopener noreferrer"
          className={BOTON_VIDRIO}
        >
          <IconoRed nombre="WhatsApp" compacto /> Consultar por WhatsApp
        </a>
      </div>

      <Dialog
        open={ampliada !== null}
        onOpenChange={(open) => {
          if (!open) setAmpliada(null);
        }}
      >
        <DialogContent className="max-h-[90dvh] max-w-[92vw] overflow-y-auto rounded-3xl border-white/20 bg-jp-negro/90 text-jp-hielo backdrop-blur-2xl sm:max-w-3xl">
          <DialogTitle className="font-display text-xl uppercase">
            {ampliada?.titulo ?? ""}
          </DialogTitle>
          <DialogDescription className="text-sm text-jp-plata">
            {ampliada?.detalle ?? ""}
          </DialogDescription>
          {ampliada ? (
            <div className="rounded-2xl bg-white/95 p-3">
              <img
                src={ampliada.imagen}
                alt={ampliada.titulo}
                className="mx-auto max-h-[65dvh] w-full object-contain"
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </Seccion>
  );
}
