import { families } from "./families";
import { products } from "./products";
import type { Family, Product } from "./types";

export type FilterKey = "velas" | "yesos" | "accesorios" | "religioso" | "kids" | "regalos";

export const filters: { key: FilterKey; label: string; cover: string }[] = [
  { key: "velas", label: "Velas artesanales", cover: "velas-cristal" },
  { key: "yesos", label: "Yesos y marmolinas", cover: "budas" },
  { key: "accesorios", label: "Accesorios", cover: "camandulas" },
  { key: "religioso", label: "Religioso", cover: "figuras-religiosas" },
  { key: "kids", label: "Para los pequeños", cover: "osito-con-vela" },
  { key: "regalos", label: "Regalos y sets", cover: "sets-de-regalo" },
];

export const isFilterKey = (value: string | null): value is FilterKey =>
  filters.some((f) => f.key === value);

export const byId = (id: number): Product => {
  const product = products.find((p) => p.id === id);
  if (!product) throw new Error(`Producto ${id} no existe en el catálogo`);
  return product;
};

export const familyBySlug = (slug: string): Family => {
  const family = families.find((f) => f.slug === slug);
  if (!family) throw new Error(`Familia ${slug} no existe`);
  return family;
};

export const inFilter = (key: FilterKey) =>
  families.filter((f) => {
    if (key === "religioso") return f.religious;
    if (key === "kids") return f.kids;
    if (key === "regalos") return f.gift;
    return f.section === key;
  });

export const coverOf = (family: Family) => byId(family.cover).image;

export const minPrice = (family: Family) =>
  Math.min(...family.variants.map((v) => byId(v.id).price));

export const sectionLabel: Record<Family["section"], string> = {
  velas: "Velas",
  yesos: "Yesos y marmolinas",
  accesorios: "Accesorios",
};

export const priceBands = [
  { key: "hasta-20", label: "Hasta $20.000", test: (price: number) => price <= 20000 },
  { key: "20-50", label: "$20.000 a $50.000", test: (price: number) => price > 20000 && price <= 50000 },
  { key: "desde-50", label: "Más de $50.000", test: (price: number) => price > 50000 },
] as const;

export const sortOptions = [
  { key: "destacados", label: "Destacados" },
  { key: "precio-asc", label: "Precio: menor a mayor" },
  { key: "precio-desc", label: "Precio: mayor a menor" },
  { key: "nombre", label: "Nombre: A a Z" },
] as const;

export type SortKey = (typeof sortOptions)[number]["key"];

export const sortFamilies = (list: Family[], key: SortKey) => {
  const copy = [...list];
  if (key === "precio-asc") copy.sort((a, b) => minPrice(a) - minPrice(b));
  if (key === "precio-desc") copy.sort((a, b) => minPrice(b) - minPrice(a));
  if (key === "nombre") copy.sort((a, b) => a.name.localeCompare(b.name, "es"));
  return copy;
};

export const formatCOP = (value: number) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(value);

/** Línea de WhatsApp de Juvatí (la misma que aparece en su sitio actual). */
export const WHATSAPP_NUMBER = "573018914590";

export const whatsappLink = (text: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

export const quoteMessage = (family: Family, variantId: number) => {
  const variant = family.variants.find((v) => v.id === variantId);
  const detail = family.variants.length > 1 && variant ? `${family.name}, ${variant.label}` : family.name;
  return `Hola Juvatí, quiero cotizar: ${detail}. ¿Me comparten disponibilidad y precio por mayor?`;
};
