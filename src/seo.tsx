// SEO: título, descripción, canónica, vista previa al compartir y datos estructurados por página.
//
// En el navegador, <Seo> reemplaza las etiquetas del <head> al cambiar de página. Al compilar
// (scripts/prerender.mjs) el mismo componente entrega sus etiquetas a un recolector y se escriben en el
// HTML de cada página, para que Google y los asistentes de IA las vean sin ejecutar JavaScript.
import { createContext, useContext, useEffect } from "react";

/**
 * Dirección pública de la web, sin barra final. Cuando se cambie de dominio (por ejemplo a juvati.com),
 * basta con definir VITE_SITE_URL en Vercel y volver a desplegar.
 */
export const SITE_URL = ((import.meta.env.VITE_SITE_URL as string | undefined) || "https://juvati.echavarrias.com").replace(
  /\/$/,
  "",
);
export const SITE_NAME = "Juvatí";

/** Imagen que se muestra al compartir un enlace cuando la página no trae una propia. */
export const DEFAULT_SHARE_IMAGE = "/media/productos/8.webp";

export const absoluteUrl = (path: string) => (/^https?:\/\//.test(path) ? path : `${SITE_URL}${path}`);

export interface SeoProps {
  title: string;
  description: string;
  /** Ruta de la página, sin consulta (?cat=...). Es la dirección canónica. */
  path: string;
  image?: string;
  noindex?: boolean;
  type?: "website" | "product";
  jsonLd?: object | object[];
}

export interface HeadTag {
  tag: "title" | "meta" | "link" | "script";
  attrs: Record<string, string>;
  text?: string;
}

export function buildTags({ title, description, path, image, noindex, type = "website", jsonLd }: SeoProps): HeadTag[] {
  const url = absoluteUrl(path);
  const picture = absoluteUrl(image || DEFAULT_SHARE_IMAGE);
  const meta = (key: "name" | "property", name: string, content: string): HeadTag => ({
    tag: "meta",
    attrs: { [key]: name, content },
  });
  const tags: HeadTag[] = [
    { tag: "title", attrs: {}, text: title },
    meta("name", "description", description),
    meta("name", "robots", noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large"),
    { tag: "link", attrs: { rel: "canonical", href: url } },
    meta("property", "og:type", type === "product" ? "product" : "website"),
    meta("property", "og:site_name", SITE_NAME),
    meta("property", "og:locale", "es_CO"),
    meta("property", "og:title", title),
    meta("property", "og:description", description),
    meta("property", "og:url", url),
    meta("property", "og:image", picture),
    meta("name", "twitter:card", "summary_large_image"),
    meta("name", "twitter:title", title),
    meta("name", "twitter:description", description),
    meta("name", "twitter:image", picture),
  ];
  const blocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];
  for (const block of blocks) {
    // "<" se escapa para que el contenido nunca pueda cerrar la etiqueta <script>.
    tags.push({ tag: "script", attrs: { type: "application/ld+json" }, text: JSON.stringify(block).replace(/</g, "\\u003c") });
  }
  return tags;
}

const escapeHtml = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Etiquetas como HTML, para escribirlas en el <head> al compilar. Cada una lleva data-seo. */
export function headToHtml(tags: HeadTag[]): string {
  return tags
    .map(({ tag, attrs, text }) => {
      const attributes = Object.entries(attrs)
        .map(([key, value]) => ` ${key}="${escapeHtml(value)}"`)
        .join("");
      if (tag === "meta" || tag === "link") return `<${tag} data-seo${attributes} />`;
      const body = tag === "title" ? escapeHtml(text ?? "") : (text ?? "");
      return `<${tag} data-seo${attributes}>${body}</${tag}>`;
    })
    .join("\n    ");
}

export interface HeadBag {
  tags: HeadTag[];
}

/** Solo lo usa la compilación: recoge las etiquetas de la página que se está generando. */
export const HeadContext = createContext<HeadBag | null>(null);

function applyToDocument(tags: HeadTag[]) {
  const head = document.head;
  // Se quitan las etiquetas anteriores: las de la página previa y las del HTML generado al compilar.
  head.querySelectorAll("[data-seo], title, meta[name='description']").forEach((node) => node.remove());
  for (const { tag, attrs, text } of tags) {
    const node = document.createElement(tag);
    node.setAttribute("data-seo", "");
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    if (text !== undefined) node.textContent = text;
    head.appendChild(node);
  }
}

export function Seo(props: SeoProps) {
  const bag = useContext(HeadContext);
  const tags = buildTags(props);
  const signature = JSON.stringify(tags);
  if (bag) bag.tags = tags;
  useEffect(() => {
    if (!bag) applyToDocument(JSON.parse(signature) as HeadTag[]);
  }, [bag, signature]);
  return null;
}
