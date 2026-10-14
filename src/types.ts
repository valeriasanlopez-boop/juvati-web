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
  /** Id del producto cuya foto representa la familia. */
  cover: number;
  variants: Variant[];
}

export interface VideoAsset {
  src: string;
  poster: string;
}
