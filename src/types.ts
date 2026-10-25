export type CategorySlug =
  | "velas"
  | "yesos"
  | "accesorios"
  | "decoracion"
  | "kits"
  | "experiencias"
  | "ocasiones"
  | "kids"
  | "religioso"
  | "espiritual"
  | "masculino";

export interface Product {
  id: number;
  name: string;
  /** Precio en pesos colombianos. */
  price: number;
  cats: CategorySlug[];
  image: string;
  /** Fotos adicionales de la ficha, después de `image`. */
  images?: string[];
  /** null o ausente = sin control de inventario (siempre disponible). */
  stock?: number | null;
  /** false cuando está agotado u oculto. Solo lo informa la API. */
  available?: boolean;
}

export type Section = "velas" | "yesos" | "accesorios";

export interface Variant {
  /** Id del producto en el catálogo. */
  id: number;
  label: string;
}

/** Ficha del catálogo: un grupo de productos parecidos que solo cambian en modelo o tamaño. */
export interface Family {
  slug: string;
  name: string;
  section: Section;
  religious?: boolean;
  kids?: boolean;
  gift?: boolean;
  /** Texto opcional que el cliente ve bajo el nombre de la ficha. */
  description?: string;
  /** Id del producto cuya foto representa la familia. */
  cover: number;
  variants: Variant[];
}

export interface VideoAsset {
  src: string;
  poster: string;
}
