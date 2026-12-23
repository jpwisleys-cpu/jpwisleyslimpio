import { useEffect } from "react";
import { useLocation } from "@tanstack/react-router";
import { iniciarRastreo } from "@/lib/rastreo";
import { canTrack, onConsentChange } from "@/lib/consent";
import { disableGoogleAnalytics, initializeGoogleAnalytics } from "@/lib/google-analytics";

/** Activa medición por ruta y por sección visible en la web pública. */
export function Rastreo() {
  const pathname = useLocation({ select: (location) => location.pathname });
  useEffect(() => {
    let disposed = false;
    let generation = 0;
    let stop = () => {};
    const update = async () => {
      const current = ++generation;
      stop();
      stop = () => {};
      disableGoogleAnalytics();
      if (pathname.startsWith("/admin") || navigator.doNotTrack === "1") return;
      if (!(await canTrack("analytics")) || disposed || current !== generation) return;
      await initializeGoogleAnalytics();
      if (!disposed && current === generation) stop = iniciarRastreo(pathname);
    };
    void update();
    const unsubscribe = onConsentChange(() => { void update(); });
    return () => { disposed = true; ++generation; unsubscribe(); stop(); disableGoogleAnalytics(); };
  }, [pathname]);
  return null;
}
