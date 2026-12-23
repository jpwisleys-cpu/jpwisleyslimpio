import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { needsAnswer, onConsentChange, readChoice, saveChoices } from "@/lib/consent";

const BUTTON = "flex-1 rounded-xl border border-jp-plata/30 bg-jp-grafito px-4 py-3 text-sm font-semibold text-jp-hielo focus-visible:outline-2 focus-visible:outline-jp-champan";

export function ConsentimientoCookies() {
  const pathname = useLocation({ select: (location) => location.pathname });
  const policy = pathname === "/politica-datos";
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [privacySignal, setPrivacySignal] = useState(false);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let disposed = false;
    const check = () => {
      setAnalytics(readChoice("analytics") === "granted");
      setPrivacySignal((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true);
      void needsAnswer(["analytics"]).then((needed) => { if (!disposed) setOpen(needed); });
    };
    check();
    const unsubscribe = onConsentChange(check);
    return () => { disposed = true; unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const content = document.getElementById("jp-app-content");
    if (policy) {
      const resize = () => { if (content) content.style.paddingBottom = `${(panel.current?.offsetHeight ?? 0) + 24}px`; };
      resize();
      const observer = new ResizeObserver(resize);
      if (panel.current) observer.observe(panel.current);
      return () => { observer.disconnect(); if (content) content.style.paddingBottom = ""; };
    }
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    if (content) content.inert = true;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    const trap = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); return; }
      if (event.key !== "Tab") return;
      const controls = panel.current?.querySelectorAll<HTMLElement>("button, a[href], input");
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
        event.preventDefault(); last?.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === panel.current)) {
        event.preventDefault(); first?.focus();
      }
    };
    document.addEventListener("keydown", trap);
    return () => {
      if (content) content.inert = false;
      document.body.style.overflow = overflow;
      document.removeEventListener("keydown", trap);
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [open, policy, settings]);

  const save = (granted: boolean) => {
    saveChoices({ analytics: granted ? "granted" : "denied" });
    setOpen(false);
    setSettings(false);
  };

  return <>
    {open && <div className={policy ? "fixed inset-x-0 bottom-0 z-[100] px-3 pb-3" : "fixed inset-0 z-[100] flex items-center justify-center bg-jp-negro/80 p-4 backdrop-blur-sm"}>
      <div ref={panel} tabIndex={-1} role="dialog" aria-modal={policy ? undefined : true} aria-labelledby="jp-consent-title" className="glass mx-auto max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl border border-jp-plata/20 bg-jp-negro/95 p-5 text-jp-hielo shadow-2xl sm:p-7">
        <p className="text-xs uppercase tracking-[0.25em] text-jp-champan">JP WISLEYS · PRIVACIDAD</p>
        <h2 id="jp-consent-title" className="mt-2 font-display text-2xl font-bold">{settings ? "Configuración de cookies" : "Tu privacidad importa"}</h2>
        <p className="mt-3 text-sm leading-relaxed text-jp-plata">Contamos las visitas sin identificarte. Si aceptas, también medimos clics, acciones y navegación con cookies de análisis. Esto nos ayuda a mejorar la página.</p>
        <Link to="/politica-datos" className="mt-3 inline-block text-sm text-jp-champan underline underline-offset-4">Política de tratamiento de datos</Link>
        {settings ? <div className="mt-5 space-y-4">
          <div className="flex justify-between gap-3 text-sm"><span>Necesarias</span><span className="text-jp-plata">Siempre activas</span></div>
          <label className="flex items-center justify-between gap-4 text-sm"><span>Análisis, proporcionado por Lovable y Google Analytics</span><input type="checkbox" role="switch" aria-label="Permitir análisis" checked={analytics && !privacySignal} disabled={privacySignal} onChange={(event) => setAnalytics(event.target.checked)} className="size-5 shrink-0 accent-jp-champan" /></label>
          {privacySignal && <p className="text-sm text-jp-plata">Se aplica la señal de privacidad de tu navegador; el análisis opcional permanece desactivado.</p>}
          <button type="button" className={`${BUTTON} w-full`} onClick={() => save(analytics)}>Guardar preferencias</button>
        </div> : <>
          <div className="mt-5 flex gap-3"><button type="button" className={BUTTON} onClick={() => save(false)}>Rechazar todo</button><button type="button" className={BUTTON} onClick={() => save(true)}>Aceptar todo</button></div>
          <button type="button" onClick={() => setSettings(true)} className="mt-4 w-full text-sm text-jp-plata underline underline-offset-4">Configuración de cookies</button>
        </>}
      </div>
    </div>}
  </>;
}