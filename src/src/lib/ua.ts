// Lectura mínima del user-agent: dispositivo, navegador y sistema (sin guardar el user-agent completo).
export function leerUA(ua: string) {
  const bot =
    /bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|pingdom|uptime/i.test(
      ua,
    );
  const device = /ipad|tablet/i.test(ua)
    ? "tablet"
    : /mobi|android|iphone|ipod/i.test(ua)
      ? "mobile"
      : "desktop";
  const browser = /Instagram/i.test(ua)
    ? "Instagram (in-app)"
    : /FBAN|FBAV/i.test(ua)
      ? "Facebook (in-app)"
      : /TikTok|musical_ly|Bytedance/i.test(ua)
        ? "TikTok (in-app)"
        : /Edg\//.test(ua)
          ? "Edge"
          : /OPR\/|Opera/.test(ua)
            ? "Opera"
            : /SamsungBrowser/.test(ua)
              ? "Samsung Internet"
              : /Firefox|FxiOS/.test(ua)
                ? "Firefox"
                : /Chrome|CriOS/.test(ua)
                  ? "Chrome"
                  : /Safari/.test(ua)
                    ? "Safari"
                    : "Otro";
  const os = /Windows/i.test(ua)
    ? "Windows"
    : /Android/i.test(ua)
      ? "Android"
      : /iPhone|iPad|iPod/i.test(ua)
        ? "iOS"
        : /Mac OS X|Macintosh/i.test(ua)
          ? "macOS"
          : /Linux/i.test(ua)
            ? "Linux"
            : "Otro";
  return { bot, device, browser, os };
}
