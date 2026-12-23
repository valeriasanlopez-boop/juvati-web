// Datos estructurados (schema.org) que Google y los asistentes de IA leen para entender el negocio y los productos.
import { byId, isAvailable, sectionLabel } from "./catalog";
import { contact } from "./content";
import { absoluteUrl, SITE_NAME, SITE_URL } from "./seo";
import type { Family } from "./types";

const ORGANIZATION_ID = `${SITE_URL}/#organizacion`;

/** Ficha del negocio. Sin calle publicada: solo el municipio, que es lo que importa para búsquedas locales. */
export const organizationLd = () => ({
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "@id": ORGANIZATION_ID,
  name: SITE_NAME,
  description:
    "Velas, accesorios, marmolinas y piezas decorativas hechas a mano en Itagüí-Medellín. Venta al por mayor y colecciones exclusivas para tiendas.",
  url: SITE_URL,
  image: absoluteUrl("/media/valeria.webp"),
  telephone: contact.phone,
  email: contact.email,
  address: {
    "@type": "PostalAddress",
    addressLocality: "Itagüí",
    addressRegion: "Antioquia",
    addressCountry: "CO",
  },
  areaServed: [
    { "@type": "City", name: "Medellín" },
    { "@type": "AdministrativeArea", name: "Antioquia" },
    { "@type": "Country", name: "Colombia" },
  ],
  sameAs: [contact.instagram, contact.facebook, contact.tiktok],
});

export const websiteLd = () => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
  inLanguage: "es-CO",
  publisher: { "@id": ORGANIZATION_ID },
});

export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: absoluteUrl(item.path),
  })),
});

/** Texto de la ficha: la descripción de la colección o, si no hay, una frase armada con sus modelos. */
export const familyDescription = (family: Family) => {
  if (family.description) return family.description;
  const labels = family.variants.map((v) => v.label).filter(Boolean);
  const models = labels.length > 1 ? ` Disponible en ${labels.length} modelos: ${labels.join("; ")}.` : "";
  return `${family.name} hechas a mano en Itagüí-Medellín.${models} Pedidos mayoristas desde 24 unidades, con descuento por volumen y envíos a todo Colombia.`;
};

/** Descripción corta para buscadores (unos 155 caracteres, sin cortar palabras ni listar todos los modelos). */
export const familySnippet = (family: Family) => {
  const text = family.description || `${family.name} hechas a mano en Itagüí-Medellín. Pedidos mayoristas desde 24 unidades, con descuento por volumen y envíos a todo Colombia.`;
  if (text.length <= 160) return text;
  return `${text.slice(0, 157).replace(/\s+\S*$/, "")}…`;
};

export const productLd = (family: Family) => {
  const items = family.variants.map((v) => byId(v.id));
  const prices = items.map((item) => item.price);
  const images = items.flatMap((item) => [item.image, ...(item.images ?? [])]).filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: family.name,
    description: familyDescription(family),
    category: sectionLabel[family.section],
    image: [...new Set(images)].slice(0, 6).map(absoluteUrl),
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "COP",
      lowPrice: Math.min(...prices),
      highPrice: Math.max(...prices),
      offerCount: items.length,
      availability: items.some((item) => isAvailable(item)) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      seller: { "@id": ORGANIZATION_ID },
    },
  };
};
