import type { CSSProperties } from "react";
import { siFacebook, siInstagram, siSoundcloud, siWhatsapp, siYoutube } from "simple-icons";
import { marcaDe } from "@/lib/datos-jp";

const ICONOS = {
  Instagram: siInstagram,
  Facebook: siFacebook,
  SoundCloud: siSoundcloud,
  YouTube: siYoutube,
  WhatsApp: siWhatsapp,
};

/** Pasa el color de marca a los estilos de vidrio (variable --marca). */
export function estiloMarca(color: string): CSSProperties {
  return { "--marca": color } as CSSProperties;
}

export function IconoRed({ nombre, compacto = false }: { nombre: string; compacto?: boolean }) {
  const icono = ICONOS[nombre as keyof typeof ICONOS];
  if (!icono) return null;
  const color = nombre === "WhatsApp" ? `#${icono.hex}` : marcaDe(nombre);
  return (
    <span
      className={`social-cristal ${compacto ? "social-cristal-compacto" : ""}`}
      style={estiloMarca(color)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" className={compacto ? "h-4 w-4" : "h-6 w-6"} fill="currentColor">
        <path d={icono.path} />
      </svg>
    </span>
  );
}
