/** Solo dígitos del número. */
export const soloDigitos = (t: string): string => t.replace(/\D/g, "");

/**
 * Número listo para wa.me: solo dígitos y con indicativo.
 * Un celular colombiano de 10 dígitos (3XXXXXXXXX) recibe el 57 por delante.
 */
export const numeroWhatsapp = (t: string): string => {
  const d = soloDigitos(t).replace(/^00/, "");
  return d.length === 10 && d.startsWith("3") ? `57${d}` : d;
};

export const enlaceWhatsapp = (telefono: string, texto?: string): string =>
  `https://wa.me/${numeroWhatsapp(telefono)}${texto ? `?text=${encodeURIComponent(texto)}` : ""}`;
