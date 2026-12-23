// Datos oficiales de JP WISLEYS. Edita aqui tarifas, redes, sets y fotos.

export const WHATSAPP_NUMERO = "573502250669";
export const WHATSAPP_VISIBLE = "+57 350 225 0669";
export const SOUNDCLOUD_PERFIL = "https://soundcloud.com/jp-wisleys";
// Public user URL returned by SoundCloud's official oEmbed for this profile.
/** Pack musical gratis publicado en SoundCloud. */
export const PACK_GRATIS_SOUNDCLOUD = "https://soundcloud.com/jp-wisleys/packfreescarface";
export const SOUNDCLOUD_REPRODUCTOR = "https://soundcloud.com/jp-wisleys/sets/mejores-sets";

/** Foto oficial para la portada y la biografia (ruta en /public, ej. "/jp-hero.webp"). Vacio = fondo cinematografico sin foto. */
export const FOTO_HERO = "/jp-hero-dj.jpeg";
export const FOTO_BIO = "/jp-bio-sticker.webp";
export const FOTO_BIO_ANCHO = 583;
export const FOTO_BIO_ALTO = 1161;

/** Firma oficial de JP WISLEYS (PNG sin fondo, plateada). Se reutiliza en varios lugares con <FirmaJP />. Original sin comprimir: /originales/jp-firma.png */
export const FIRMA_JP = "/jp-firma.webp";
export const FIRMA_JP_ANCHO = 1200;
export const FIRMA_JP_ALTO = 347;

export const SECCIONES = [
  { id: "inicio", etiqueta: "Inicio" },
  { id: "bio", etiqueta: "Sobre mí" },
  { id: "musica", etiqueta: "Música" },
  { id: "servicios", etiqueta: "Servicios" },
  { id: "solicitud", etiqueta: "Contrataciones" },
  { id: "rider", etiqueta: "Rider" },
  { id: "contacto", etiqueta: "Contacto" },
] as const;

export interface Tarifa {
  nombre: string;
  precio: string;
  nota: string;
  /** Valor numerico en COP para calcular el presupuesto (null = se cotiza con JP). */
  valor: number | null;
}

export const TARIFAS: Tarifa[] = [
  {
    nombre: "Eventos privados",
    precio: "$150.000 COP",
    nota: "Tarifa base por presentación de hasta 2 horas.",
    valor: 150000,
  },
  {
    nombre: "Discotecas y bares",
    precio: "$200.000 COP",
    nota: "Bogotá, por presentación.",
    valor: 200000,
  },
  {
    nombre: "Eventos empresariales y comunitarios",
    precio: "$300.000 COP",
    nota: "Presentaciones corporativas, comunitarias y especiales.",
    valor: 300000,
  },
  {
    nombre: "Cundinamarca",
    precio: "$450.000 COP",
    nota: "Más viáticos cuando corresponda.",
    valor: 450000,
  },
  {
    nombre: "Eventos nacionales",
    precio: "$600.000 COP",
    nota: "Más transporte, alojamiento y viáticos.",
    valor: 600000,
  },

  {
    nombre: "Festivales y eventos masivos",
    precio: "Por propuesta",
    nota: "Según producción, duración y condiciones.",
    valor: null,
  },
  {
    nombre: "Hora adicional",
    precio: "50%",
    nota: "del valor de la contratación inicial solo para la primera hora adicional; las siguientes se cobran a precio normal o se negocian con el artista y grupo de trabajo",
    valor: null,
  },
];

export const CONDICIONES = [
  "Tarifa base de 1 a 2 horas.",
  "Anticipo del 50%.",
  "Saldo restante durante la presentación o al finalizar el tiempo contratado.",
  "Viáticos según ubicación y necesidades del desplazamiento.",
  "Equipo y cabina a cargo del contratante, salvo acuerdo previo.",
];

export interface RedOficial {
  nombre: string;
  usuario: string;
  url: string;
  /** Color oficial de la marca (se usa como tinte del vidrio). */
  marca: string;
}

// Enlaces oficiales de cada red y su color de marca.
export const REDES: RedOficial[] = [
  {
    nombre: "Instagram",
    usuario: "@jpwisleys.dj",
    url: "https://www.instagram.com/jpwisleys.dj",
    marca: "#E1306C",
  },
  {
    nombre: "Facebook",
    usuario: "@djjpwisleys777",
    url: "https://www.facebook.com/djjpwisleys777",
    marca: "#1877F2",
  },
  { nombre: "SoundCloud", usuario: "@jp-wisleys", url: SOUNDCLOUD_PERFIL, marca: "#FF5500" },
  {
    nombre: "YouTube",
    usuario: "@JpWisleys",
    url: "https://www.youtube.com/@JpWisleys",
    marca: "#FF0000",
  },
];

/** Color oficial de una red (por nombre). */
export function marcaDe(nombre: string): string {
  return REDES.find((r) => r.nombre === nombre)?.marca ?? "#FFFFFF";
}

export interface SetMusical {
  nombre: string;
  etiqueta: string;
  descripcion: string;
  /** URL publica de la pista o playlist de SoundCloud (ej. https://soundcloud.com/usuario/pista). Vacio = sin reproductor. */
  soundcloud: string;
  /** URL de YouTube del set (opcional). */
  youtube: string;
  /** Portada local (ruta en /public). Vacio = se toma la caratula real del set desde SoundCloud (oEmbed). */
  portada: string;
  /** Color de respaldo (hex) si la caratula no carga. */
  colorRespaldo: string;
}

export const SETS: SetMusical[] = [
  {
    nombre: "MI RAZÓN DE NO PARAR | PARA MI MADRE",
    etiqueta: "Set especial",
    descripcion: "Un set dedicado a mi madre, mi razón de no parar.",
    soundcloud: "https://soundcloud.com/jpwisleys/milenacamargo?in=jpwisleys/sets/jp-wisleys-sets",
    youtube: "",
    portada: "",
    colorRespaldo: "#bda77a",
  },
  {
    nombre: "SCARFACE SESSION | 001",
    etiqueta: "Live session",
    descripcion: "Sesión en vivo: electrónica, house y sonidos urbanos.",
    soundcloud:
      "https://soundcloud.com/jpwisleys/carface-el-mundo-es-tuyo-1?in=jpwisleys/sets/jp-wisleys-sets",
    youtube: "",
    portada: "",
    colorRespaldo: "#bda77a",
  },
  {
    nombre: "SCARFACE SESSION | 002",
    etiqueta: "Live session",
    descripcion: "Sesión en vivo: electrónica, house y sonidos urbanos.",
    soundcloud: "https://soundcloud.com/jp-wisleys/scarface-lavadero-49-vip-3",
    youtube: "",
    portada: "",
    colorRespaldo: "#bda77a",
  },
  {
    nombre: "SCARFACE SESSION | 003",
    etiqueta: "Live session",
    descripcion: "Sesión en vivo: electrónica, house y sonidos urbanos.",
    soundcloud:
      "https://soundcloud.com/jpwisleys/scarface-777-jp-wisleys?in=jpwisleys/sets/jp-wisleys-sets",
    youtube: "",
    portada: "",
    colorRespaldo: "#bda77a",
  },
];

export const GENEROS_CLUB = ["HOUSE", "AFRO GROOVE ", "Afro House", "Tech House", "Guaracha"];
export const GENEROS_OPEN = ["Hip Hop", "URBANO", "BANDA", "POPULAR"];

// Paletas de cada tarjeta de genero (azul, blanco, plata / rojo, blanco, verde). Las ondas y el brillo usan estos colores.
export const PALETA_GENEROS_CLUB = ["#3b82f6", "#e2e8f0", "#94a3b8"];
export const PALETA_GENEROS_OPEN = ["#ef4444", "#f8fafc", "#22c55e"];

export const RIDER = [
  {
    n: "01",
    titulo: "Equipos de DJ",
    items: [
      "El establecimiento deberá proporcionar:",
      "2 reproductores DJ profesionales o 1 controlador DJ profesional.",
      "1 mezclador DJ de mínimo 2 canales.",
      "Equipos compatibles con reproducción desde memorias USB.",
      "Equipos Pioneer DJ o marcas equivalentes (Denon DJ, AlphaTheta, etc.).",
      "Equipos de referencia: CDJ, XDJ, DJM o equivalentes.",
    ],
  },
  {
    n: "02",
    titulo: "Monitoreo y sonido",
    items: [
      "1 monitor de cabina profesional.",
      "Sistema de sonido principal acorde con la capacidad del evento.",
      "Buena calidad de audio, sin distorsiones ni interferencias.",
      "Control independiente del volumen del monitor de cabina.",
    ],
  },
  {
    n: "03",
    titulo: "Conexiones y electricidad",
    items: [
      "Tomas eléctricas de 110 V con conexión a tierra.",
      "Conexiones de audio disponibles (RCA, XLR o TRS).",
      "Cableado en buen estado y correctamente instalado.",
      "Protección contra variaciones eléctricas.",
    ],
  },
  {
    n: "04",
    titulo: "Espacio de cabina",
    items: [
      "Cabina estable, limpia y con espacio suficiente para trabajar.",
      "Altura adecuada para trabajar de pie.",
      "Buena ventilación e iluminación.",
      "Acceso seguro a la cabina durante la presentación.",
    ],
  },
  {
    n: "05",
    titulo: "Consideraciones generales",
    items: [
      "Los equipos deberán estar instalados, conectados y probados antes de la presentación.",
      "Cualquier cambio en los equipos solicitados deberá ser informado previamente.",
      "No se permitirá la manipulación de los equipos durante la presentación por personal no autorizado.",
      "El establecimiento será responsable del correcto funcionamiento del sistema de sonido y de los equipos suministrados.",
    ],
  },
];

// ---- Rider técnico 2027 (textos y equipos oficiales) ----
export const RIDER_INTRO =
  "Para garantizar una presentación musical de calidad, el contratante deberá disponer de los siguientes equipos y condiciones técnicas.";

export const RIDER_CONTROLADORES = [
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
].map((m) => {
  const marca = m === "XDJ-AZ" ? "AlphaTheta" : "Pioneer DJ";
  return { marca, modelo: m, nombre: `${marca} ${m}` };
});

export const RIDER_REPRODUCTORES = ["CDJ-2000 Nexus", "CDJ-3000"].map((m) => ({
  marca: "Pioneer DJ",
  modelo: m,
  nombre: `Pioneer ${m}`,
}));

export const RIDER_CABINA = {
  titulo: "CABINA DE RETORNO PARA EL DJ",
  texto:
    "Contar con sonido profesional y adecuadamente instalado, refuerzos estéreo de cabinas (mínimo 2) y asimismo su sistema de bajos para la perfecta presentación musical.",
  elementos: [
    "Cabina o mesa DJ",
    "Monitores de sonido",
    "Sistema de refuerzo estéreo",
    "Subwoofers o bajos",
  ],
};

export const RIDER_COMPUTADOR = {
  titulo: "COMPUTADOR (SOLO SI ES NECESARIO)",
  texto: "Con los programas de controladores ya sea VIRTUAL DJ o REKORDBOX.",
  nota: "El computador solo será necesario cuando las condiciones de la presentación lo requieran.",
  software: ["Rekordbox", "VirtualDJ"],
};

export const RIDER_VISUALES = {
  titulo: "VISUALES Y CONEXIONES",
  texto: "Debidamente habilitados y funcionales.",
};

export const RIDER_VERIFICACION = [
  "Consolas y controladores compatibles",
  "Reproductores profesionales",
  "Cabina de retorno y sonido",
  "Computador y software (si es necesario)",
  "Visuales y conexiones",
];

export const RIDER_MENSAJE_WA =
  "Hola JP, estoy organizando un evento y quisiera consultar algunos detalles sobre tu rider técnico.";

export function urlWhatsapp(texto: string): string {
  return `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`;
}
