// Medición de visitas y eventos. Funciona de dos maneras, según la variable que se defina al compilar:
//   VITE_GTM_ID  (GTM-XXXXXXX)  Google Tag Manager: se carga el contenedor y los eventos se envían al dataLayer.
//   VITE_GA_ID   (G-XXXXXXXXXX) Google Analytics 4 directo (gtag.js), sin Tag Manager.
// Si están las dos se usa solo Tag Manager, para no contar todo dos veces. Sin ninguna, no hace nada:
// no carga scripts ni guarda cookies.
const GTM_ID = (import.meta.env.VITE_GTM_ID as string | undefined)?.trim();
const GA_ID = (import.meta.env.VITE_GA_ID as string | undefined)?.trim();

declare global {
  interface Window {
    dataLayer: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let started = false;

const inAdmin = () => location.pathname.startsWith("/admin");

// Los eventos se envían con gtag(): la etiqueta de Google (con o sin Tag Manager) los entrega a Analytics
// sin tener que crear etiquetas ni activadores en Tag Manager.
function send(name: string, params: Record<string, unknown>) {
  window.gtag?.("event", name, params);
}

/** Evento personalizado. Es seguro llamarlo siempre: si la medición no está activa, no hace nada. */
export function track(name: string, params: Record<string, unknown> = {}) {
  if (!started || inAdmin()) return;
  send(name, params);
}

/**
 * Vista de página al cambiar de ruta (solo con VITE_GA_ID). Con Tag Manager no hace falta: la medición
 * mejorada de Analytics ya detecta los cambios de página por el historial del navegador.
 */
export function pageView(path: string) {
  if (!started || GTM_ID || path.startsWith("/admin")) return;
  send("page_view", { page_path: path, page_location: location.href, page_title: document.title });
}

/** Mide cada clic a WhatsApp (botón del encabezado, flotante, fichas, carrito) sin tocar cada enlace. */
function onClick(event: MouseEvent) {
  const link = (event.target as Element | null)?.closest?.("a[href*='wa.me']");
  if (!link) return;
  track("whatsapp_click", {
    link_text: (link.textContent ?? "").trim().slice(0, 80),
    page_path: location.pathname,
  });
}

export function initAnalytics() {
  if ((!GTM_ID && !GA_ID) || started || typeof window === "undefined") return;
  started = true;
  window.dataLayer = window.dataLayer || [];
  document.addEventListener("click", onClick, true);
  // GA4 exige que se envíe el objeto `arguments`, no un arreglo.
  window.gtag ??= function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer.push(arguments);
  };
  // Normalmente la etiqueta ya viene escrita en el HTML (scripts/prerender.mjs). Solo se inserta aquí si falta.
  if (document.querySelector("script[src*='googletagmanager.com']")) return;
  const script = document.createElement("script");
  script.async = true;
  if (GTM_ID) {
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  } else if (GA_ID) {
    window.gtag("js", new Date());
    // Las vistas de página de cada ruta se envían a mano (ver pageView).
    window.gtag("config", GA_ID, { send_page_view: false });
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  }
  document.head.appendChild(script);
}
