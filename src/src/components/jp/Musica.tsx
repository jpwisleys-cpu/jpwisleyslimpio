import { useEffect, useState, type CSSProperties } from "react";
import { ExternalLink } from "lucide-react";
import {
  REDES,
  SETS,
  SOUNDCLOUD_PERFIL,
  SOUNDCLOUD_REPRODUCTOR,
  marcaDe,
  type SetMusical,
} from "@/lib/datos-jp";
import { EncabezadoSeccion, Seccion } from "./ui-jp";
import { IconoRed, estiloMarca } from "./IconoRed";
import { TarjetaRegalo } from "./TarjetaRegalo";

const URL_SC = SOUNDCLOUD_PERFIL;
const URL_YT = REDES.find((r) => r.nombre === "YouTube")?.url ?? "https://www.youtube.com";

function hexARgb(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
}

interface PortadaSet {
  src: string | null;
  /** Color dominante "r, g, b" de la caratula (o el de respaldo). */
  color: string;
}

// Carga la caratula real del set desde SoundCloud (oEmbed) y calcula su color dominante.
function usePortadaSet(url: string, portadaLocal: string, colorRespaldo: string): PortadaSet {
  const [estado, setEstado] = useState<{ src: string | null; color: string | null }>({
    src: null,
    color: null,
  });

  useEffect(() => {
    if (!url && !portadaLocal) return;
    let cancelado = false;
    const pagina = url.split("?")[0] ?? url;

    async function cargar() {
      let src = portadaLocal;
      try {
        if (!src) {
          const res = await fetch(
            `https://soundcloud.com/oembed?format=json&url=${encodeURIComponent(pagina)}`,
          );
          if (!res.ok) return;
          const datos = (await res.json()) as { thumbnail_url?: string };
          src = datos.thumbnail_url ?? "";
        }
        if (!src) return;
        // 1) Mostrar la imagen tal cual.
        const visible = new Image();
        visible.src = src;
        await visible.decode();
        if (cancelado) return;
        setEstado({ src, color: null });
      } catch {
        if (!cancelado) setEstado({ src: null, color: null });
        return;
      }
      // 2) Muestrear el color dominante (requiere que la imagen permita CORS).
      try {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = src;
        await img.decode();
        const c = document.createElement("canvas");
        c.width = 16;
        c.height = 16;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, 16, 16);
        const d = ctx.getImageData(0, 0, 16, 16).data;
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) {
          const R = d[i] ?? 0;
          const G = d[i + 1] ?? 0;
          const B = d[i + 2] ?? 0;
          const brillo = (R + G + B) / 3;
          if (brillo > 30 && brillo < 225) {
            r += R;
            g += G;
            b += B;
            n++;
          }
        }
        if (n > 0 && !cancelado) {
          setEstado({
            src,
            color: `${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)}`,
          });
        }
      } catch {
        // Sin CORS no se puede muestrear: queda el color de respaldo.
      }
    }

    void cargar();
    return () => {
      cancelado = true;
    };
  }, [url, portadaLocal]);

  return { src: estado.src, color: estado.color ?? hexARgb(colorRespaldo) };
}

function TarjetaSet({ s }: { s: SetMusical }) {
  const { src, color } = usePortadaSet(s.soundcloud, s.portada, s.colorRespaldo);
  const estilo: CSSProperties = { boxShadow: `0 12px 40px -14px rgba(${color}, 0.55)` };
  return (
    <article
      className="revelar glass relative isolate min-w-0 overflow-hidden rounded-2xl p-3 sm:p-4"
      style={estilo}
    >
      {src ? (
        <div
          className="absolute inset-0 -z-10 bg-cover bg-center"
          style={{ backgroundImage: `url("${src}")` }}
          aria-hidden="true"
        />
      ) : (
        <div
          className="absolute inset-0 -z-10"
          style={{
            background: `linear-gradient(160deg, rgba(${color}, 0.6), rgba(${color}, 0.1) 75%)`,
          }}
          aria-hidden="true"
        />
      )}
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-b from-jp-negro/40 via-jp-negro/75 to-jp-negro/95"
        aria-hidden="true"
      />
      <p className="text-[10px] uppercase tracking-[0.2em] text-jp-champan">{s.etiqueta}</p>
      <h3 className="font-display mt-1 text-lg font-bold uppercase leading-tight tracking-tight text-jp-hielo sm:text-xl">
        {s.nombre}
      </h3>
      <p className="mt-1 text-xs leading-relaxed text-jp-plata">{s.descripcion}</p>
      {s.soundcloud ? (
        <iframe
          title={`Reproductor de SoundCloud: ${s.nombre}`}
          loading="lazy"
          className="mt-3 block h-[166px] w-full rounded-lg"
          allow="encrypted-media"
          src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(s.soundcloud)}&color=%23bda77a&auto_play=false&hide_related=true&show_comments=false&visual=false`}
        />
      ) : (
        <p className="mt-3 text-xs text-jp-humo">Escúchalo en el perfil oficial de SoundCloud.</p>
      )}
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-jp-plata">
        <a
          href={s.soundcloud || URL_SC}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 underline underline-offset-4 hover:text-jp-hielo"
        >
          Abrir en SoundCloud <ExternalLink className="h-3.5 w-3.5" />
        </a>
        {s.youtube ? (
          <a
            href={s.youtube}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-4 hover:text-jp-hielo"
          >
            YouTube
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function Musica() {
  return (
    <Seccion id="musica">
      <EncabezadoSeccion kicker="Sets y sesiones en vivo" titulo="Mis SETS en SoundCloud" />
      <div
        className="glass relative isolate mb-3 max-w-full overflow-hidden rounded-2xl p-3 sm:p-4"
        style={{
          backgroundImage: "url(/subida-7f54e022.webp)",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div className="absolute inset-0 -z-10 bg-jp-negro/75" aria-hidden="true" />
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IconoRed nombre="SoundCloud" />
            <div>
              <h3 className="font-display text-lg font-bold text-jp-hielo">
                Últimas publicaciones
              </h3>
              <p className="text-xs text-jp-plata">Directamente desde @jp-wisleys</p>
            </div>
          </div>
          <a
            href={URL_SC}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 text-xs text-jp-plata underline underline-offset-4"
          >
            Ver perfil oficial <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <iframe
          title="SoundCloud oficial de JP WISLEYS: últimas publicaciones"
          loading="lazy"
          allow="encrypted-media"
          className="block h-[360px] w-full rounded-xl"
          src={`https://w.soundcloud.com/player/?url=${encodeURIComponent(SOUNDCLOUD_REPRODUCTOR)}&color=%23ff5500&auto_play=false&hide_related=true&show_comments=false&visual=false&show_artwork=true`}
        />
        <p className="mt-2 text-xs text-jp-humo">
          Las nuevas publicaciones se muestran desde SoundCloud al volver a cargar la página.
        </p>
      </div>
      <TarjetaRegalo />
      <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.2em] text-jp-plata">
        Sets destacados
      </h3>
      <div className="grid gap-3 sm:grid-cols-2">
        {SETS.map((s) => (
          <TarjetaSet key={s.nombre} s={s} />
        ))}
      </div>
      <div className="revelar mt-3 grid gap-3 sm:grid-cols-2">
        <a
          href={URL_SC}
          target="_blank"
          rel="noopener noreferrer"
          className="banner-social flex items-center gap-4 p-3"
          style={estiloMarca(marcaDe("SoundCloud"))}
        >
          <IconoRed nombre="SoundCloud" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-jp-hielo">
              SoundCloud
            </p>
            <p className="text-xs text-jp-humo">@jp-wisleys</p>
          </div>
        </a>
        <a
          href={URL_YT}
          target="_blank"
          rel="noopener noreferrer"
          className="banner-social flex items-center gap-4 p-3"
          style={estiloMarca(marcaDe("YouTube"))}
        >
          <IconoRed nombre="YouTube" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-jp-hielo">
              YouTube
            </p>
            <p className="text-xs text-jp-humo">@JpWisleys</p>
          </div>
        </a>
      </div>
    </Seccion>
  );
}

export { Redes } from "./RedesCarrusel";
