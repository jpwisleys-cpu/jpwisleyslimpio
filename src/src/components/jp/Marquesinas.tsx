import { GENEROS_CLUB, GENEROS_OPEN, REDES } from "@/lib/datos-jp";
import { IconoRed } from "./IconoRed";

const GENEROS = ["JP WISLEYS", ...GENEROS_CLUB, ...GENEROS_OPEN].map((g) => g.trim());

/** Marquesina bajo el encabezado: nombre y géneros, desplazándose hacia la derecha. */
export function MarquesinaGeneros() {
  const mitad = [0, 1, 2].flatMap((v) =>
    GENEROS.map((g, i) => (
      <span key={`${v}-${i}`} className="jp-marq-item">
        {g}
        <span className="jp-marq-sep" aria-hidden="true">
          ✦
        </span>
      </span>
    )),
  );
  return (
    <div className="jp-marq" role="marquee" aria-label={GENEROS.join(", ")}>
      <div aria-hidden="true">
        <div className="jp-marq-mitad">{mitad}</div>
        <div className="jp-marq-mitad">{mitad}</div>
      </div>
    </div>
  );
}

/** Marquesina del pie: cada usuario con el logo de su red, enlazado al perfil. */
export function MarquesinaRedes() {
  const mitad = (copia: boolean) =>
    [0, 1, 2].flatMap((v) =>
      REDES.map((r) => (
        <a
          key={`${v}-${r.nombre}`}
          href={r.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${r.nombre} ${r.usuario}`}
          tabIndex={copia || v > 0 ? -1 : 0}
          className="jp-marq-item"
        >
          <IconoRed nombre={r.nombre} />
          {r.usuario}
        </a>
      )),
    );
  return (
    <div className="jp-marq jp-marq-redes">
      <div>
        <div className="jp-marq-mitad">{mitad(false)}</div>
        <div className="jp-marq-mitad" aria-hidden="true">
          {mitad(true)}
        </div>
      </div>
    </div>
  );
}
