// Catálogo en memoria. Arranca con los datos incluidos en el código (families.ts y products.ts) y,
// si la API está configurada, se reemplaza por lo que haya en la base de datos (inventario real).
import { useSyncExternalStore } from "react";
import { apiEnabled, fetchCatalog } from "./api";
import { families as staticFamilies } from "./families";
import { localizeImage } from "./media";
import { products as staticProducts } from "./products";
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

// ------------------------------------------------------------------ almacén

interface State {
  families: Family[];
  products: Map<number, Product>;
  live: boolean; // true cuando los datos vienen de la API
  /** true cuando ya se sabe qué catálogo mostrar (la API respondió, falló, o no está configurada). */
  settled: boolean;
  version: number;
}

let state: State = {
  families: staticFamilies,
  products: new Map(staticProducts.map((p) => [p.id, p])),
  live: false,
  settled: !apiEnabled,
  version: 0,
};
const listeners = new Set<() => void>();

const emit = (next: Partial<State>) => {
  state = { ...state, ...next, version: state.version + 1 };
  listeners.forEach((listener) => listener());
};

/** Hace que el componente se vuelva a dibujar cuando cambie el catálogo. */
export function useCatalog() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state.version,
    () => 0, // al generar el HTML en la compilación siempre se usa el catálogo incluido en el código
  );
}

export async function loadCatalog(): Promise<void> {
  if (!apiEnabled) return;
  try {
    const data = await fetchCatalog();
    if (!data.families.length) {
      emit({ settled: true }); // base vacía: se conserva el catálogo local
      return;
    }
    emit({
      families: data.families,
      products: new Map(
        data.products.map((p) => [
          p.id,
          {
            id: p.id,
            name: p.name,
            price: p.price,
            image: localizeImage(p.image),
            images: (p.images ?? []).map(localizeImage),
            cats: [],
            stock: p.stock,
            available: p.available,
          },
        ]),
      ),
      live: true,
      settled: true,
    });
  } catch {
    // Sin conexión con la API: la web sigue funcionando con el catálogo local.
    emit({ settled: true });
  }
}

// ------------------------------------------------------------------ consultas

export const allFamilies = () => state.families;
export const isLive = () => state.live;
export const isSettled = () => state.settled;

export const findProduct = (id: number): Product | undefined => state.products.get(id);

export const byId = (id: number): Product => {
  const product = state.products.get(id);
  if (!product) throw new Error(`Producto ${id} no existe en el catálogo`);
  return product;
};

export const findFamily = (slug: string): Family | undefined => state.families.find((f) => f.slug === slug);

export const inFilter = (key: FilterKey) =>
  state.families.filter((f) => {
    if (key === "religioso") return f.religious;
    if (key === "kids") return f.kids;
    if (key === "regalos") return f.gift;
    return f.section === key;
  });

export const isAvailable = (product: Product | undefined) => !!product && product.available !== false;

export const coverOf = (family: Family) => (state.products.get(family.cover) ?? state.products.get(family.variants[0]?.id))?.image ?? "";

export const minPrice = (family: Family) =>
  Math.min(...family.variants.map((v) => state.products.get(v.id)?.price ?? Infinity));

export const familyAvailable = (family: Family) => family.variants.some((v) => isAvailable(state.products.get(v.id)));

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

// ------------------------------------------------------------------ WhatsApp

/** Línea de WhatsApp de Juvatí (la misma que aparece en su sitio actual). */
export const WHATSAPP_NUMBER = "573018914590";

export const whatsappLink = (text: string) =>
  `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

export const quoteMessage = (family: Family, variantId: number) => {
  const variant = family.variants.find((v) => v.id === variantId);
  const detail = family.variants.length > 1 && variant ? `${family.name}, ${variant.label}` : family.name;
  return `Hola Juvatí, quiero cotizar: ${detail}. ¿Me comparten disponibilidad y precio por mayor?`;
};

/** Mensajes de arranque para la página de mayoristas: un clic y el chat ya trae el contexto. */
export const wholesaleMessages = {
  catalog: "Hola Juvatí, soy un mayorista y quiero surtir mi tienda con productos de tu catálogo. ¿Me compartes el catálogo y los precios por mayor?",
  custom: "Hola Juvatí, soy un mayorista y quiero desarrollar una colección propia con ustedes. ¿Me cuentan cómo es el proceso y los mínimos?",
  general: "Hola Juvatí, soy un mayorista interesado en tus productos. Quisiera más información para hacer un pedido.",
} as const;
