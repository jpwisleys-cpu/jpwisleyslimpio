import { canTrack, readChoice } from "./consent";

type AnalyticsWindow = Window & {
  gtag?: (...args: unknown[]) => void;
  dataLayer?: unknown[];
};
let configuredId: string | undefined;
const SECTIONS = new Set(["inicio", "bio", "musica", "tarifas", "rider", "rider-especificaciones", "solicitud", "proceso", "contacto"]);
const SOCIALS = new Set(["instagram", "facebook", "soundcloud", "youtube", "tiktok", "whatsapp", "x"]);
const EVENTS = new Set(["section_view", "scroll_depth", "click_whatsapp", "click_contratar", "click_red", "click_cta", "soundcloud_play", "click_correo", "click_telefono", "outbound_click"]);

function measurementId() {
  const id: unknown = import.meta.env['VITE_LOVABLE_CONNECTOR_GOOGLE_ANALYTICS_API_KEY'];
  return typeof id === "string" && /^G-[A-Z0-9]+$/.test(id.trim()) ? id.trim() : undefined;
}

function blocked() {
  return window.location.pathname.startsWith("/admin") || navigator.doNotTrack === "1" || readChoice("analytics") === "denied";
}

/** Only explicit, non-personal labels reach Google; never form values, URLs or button text. */
export function safeAnalyticsEvent(event: string, label?: string): Record<string, string> | null {
  if (!EVENTS.has(event)) return null;
  if (event === "section_view") return label && SECTIONS.has(label) ? { section_name: label } : {};
  if (event === "click_red") return label && SOCIALS.has(label) ? { platform: label } : {};
  if (event === "scroll_depth") return label && /^(25|50|75|90)%$/.test(label) ? { percent_scrolled: label.slice(0, -1) } : {};
  return {};
}

export function disableGoogleAnalytics() {
  const id = measurementId();
  if (id) (window as unknown as Record<string, unknown>)[`ga-disable-${id}`] = true;
}

/** Initialise once. GA4 enhanced measurement owns History API page views. */
export async function initializeGoogleAnalytics(): Promise<boolean> {
  const id = measurementId();
  if (!id || blocked() || !(await canTrack("analytics")) || blocked()) {
    disableGoogleAnalytics();
    return false;
  }
  (window as unknown as Record<string, unknown>)[`ga-disable-${id}`] = false;
  if (configuredId === id) return true;
  const analytics = window as AnalyticsWindow;
  analytics.dataLayer ??= [];
  analytics.gtag ??= function (..._args: unknown[]) {
    // Google's tag expects the arguments object, rather than an array.
    analytics.dataLayer?.push(arguments);
  };
  analytics.gtag("set", "developer_id.dZjgwMW", true);
  analytics.gtag("js", new Date());
  analytics.gtag("config", id, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: `${location.origin}${location.pathname}`,
    page_referrer: cleanReferrer(document.referrer),
  });
  configuredId = id;
  if (!document.getElementById("jp-google-analytics")) {
    const script = document.createElement("script");
    script.id = "jp-google-analytics";
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
    document.head.appendChild(script);
  }
  return true;
}

function cleanReferrer(value: string): string {
  try {
    const url = new URL(value);
    return `${url.origin}${url.pathname}`;
  } catch { return ""; }
}

export async function trackGoogleEvent(event: string, label?: string): Promise<void> {
  const parameters = safeAnalyticsEvent(event, label);
  if (!parameters || !configuredId || blocked() || !(await canTrack("analytics")) || blocked()) return;
  (window as AnalyticsWindow).gtag?.("event", event, parameters);
}

export async function trackSavedLead(form: "contacto" | "contratacion", ok: boolean): Promise<void> {
  if (!ok || !configuredId || blocked() || !(await canTrack("analytics")) || blocked()) return;
  (window as AnalyticsWindow).gtag?.("event", "generate_lead", { form_name: form });
}