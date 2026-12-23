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
let firstRoute = true;

const inAdmin = () => location.pathname.startsWith("/admin");

function send(name: string, params: Record<string, unknown>) {
  if (GTM_ID) window.dataLayer.push({ event: name, ...params });
  else window.gtag?.("event", name, params);
}

/** Evento personalizado. Es seguro llamarlo siempre: si la medición no está activa, no hace nada. */
export function track(name: string, params: Record<string, unknown> = {}) {
  if (!started || inAdmin()) return;
  send(name, params);
}

/**
 * Vista de página al cambiar de ruta dentro de la web (la primera carga la mide la propia etiqueta).
 * Con Tag Manager llega como el evento `spa_page_view`.
 */
export function pageView(path: string) {
  // Con Tag Manager la primera página ya la mide el propio contenedor al cargar.
  const skip = GTM_ID && firstRoute;
  firstRoute = false;
  if (!started || skip || path.startsWith("/admin")) return;
  send(GTM_ID ? "spa_page_view" : "page_view", { page_path: path, page_location: location.href, page_title: document.title });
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
  // Normalmente la etiqueta ya viene escrita en el HTML (scripts/prerender.mjs). Solo se inserta aquí si falta.
  if (document.querySelector("script[src*='googletagmanager.com']")) {
    window.gtag ??= function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    return;
  }
  const script = document.createElement("script");
  script.async = true;
  if (GTM_ID) {
    window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
    script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(GTM_ID)}`;
  } else if (GA_ID) {
    window.gtag = function gtag() {
      // GA4 exige que se envíe el objeto `arguments`, no un arreglo.
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
    window.gtag("js", new Date());
    // Las vistas de página de cada ruta se envían a mano (ver pageView).
    window.gtag("config", GA_ID, { send_page_view: false });
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  }
  document.head.appendChild(script);
}
