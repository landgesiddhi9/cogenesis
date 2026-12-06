import type { ShopifyProduct, ShopifyProductVariant } from "../types";
import { getColorHex } from "./color";
import { isColorOptionName } from "./variant";

/**
 * Storefront filters, applied in the browser from the product data we already
 * load. Shopify's own collection filters only support availability and price on
 * this store, so size, colour and material filters sent to the API are ignored.
 */
export interface ProductFilterState {
  sizes: string[];
  materials: string[];
  colors: string[];
  /** null means "any price". */
  price: [number, number] | null;
}

export const EMPTY_FILTERS: ProductFilterState = {
  sizes: [],
  materials: [],
  colors: [],
  price: null,
};

export interface FilterOptions {
  sizes: string[];
  materials: string[];
  colors: { name: string; hex: string }[];
  priceBounds: [number, number];
}

const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "2XL", "3XL"];
const MATERIAL_ORDER = ["Linen", "Linen Blend", "Cotton"];

const norm = (s: string) => s.trim().toLowerCase();

const toTitle = (s: string) =>
  s.trim().toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase());

function optionValue(variant: ShopifyProductVariant, match: (name: string) => boolean) {
  return variant.selectedOptions?.find((o) => match(o.name))?.value;
}

const isSizeOption = (name: string) => norm(name) === "size";

/** Material read from the product title/handle; matches the store's Linen and Linen Blend collections. */
export function getProductMaterial(product: ShopifyProduct): string | null {
  const text = `${product.title} ${product.handle}`;
  if (/linen[\s-]*blend/i.test(text)) return "Linen Blend";
  if (/cotton/i.test(text)) return "Cotton";
  if (/linen/i.test(text)) return "Linen";
  return null;
}

function variantPrice(v: ShopifyProductVariant) {
  return parseFloat(v.price.amount);
}

function productPriceRange(p: ShopifyProduct): [number, number] {
  return [
    parseFloat(p.priceRange.minVariantPrice.amount),
    parseFloat(p.priceRange.maxVariantPrice.amount),
  ];
}

/** Options shown in the filter panel, built from the products on the page. */
export function getFilterOptions(products: ShopifyProduct[]): FilterOptions {
  const sizes = new Set<string>();
  const materials = new Set<string>();
  const colors = new Map<string, string>();
  let min = Infinity;
  let max = 0;

  for (const p of products) {
    for (const v of p.variants) {
      const size = optionValue(v, isSizeOption);
      if (size) sizes.add(size.trim().toUpperCase());
      const color = optionValue(v, isColorOptionName);
      if (color && !colors.has(norm(color))) colors.set(norm(color), toTitle(color));
    }
    const material = getProductMaterial(p);
    if (material) materials.add(material);
    const [lo, hi] = productPriceRange(p);
    min = Math.min(min, lo);
    max = Math.max(max, hi);
  }

  const rank = (order: string[], x: string) => {
    const i = order.indexOf(x);
    return i === -1 ? order.length : i;
  };

  return {
    sizes: [...sizes].sort((a, b) => rank(SIZE_ORDER, a) - rank(SIZE_ORDER, b) || a.localeCompare(b)),
    materials: [...materials].sort((a, b) => rank(MATERIAL_ORDER, a) - rank(MATERIAL_ORDER, b)),
    colors: [...colors.values()]
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ name, hex: getColorHex(name) })),
    priceBounds: Number.isFinite(min)
      ? [Math.floor(min / 100) * 100, Math.ceil(max / 100) * 100]
      : [0, 0],
  };
}

/**
 * Keeps products matching every chosen group (size AND colour AND material AND
 * price); within a group any chosen value matches. Size and colour must be on
 * the same in-stock variant, so "M + Black" only shows shirts you can buy in M Black.
 */
export function applyProductFilters(
  products: ShopifyProduct[],
  filters: ProductFilterState,
): ShopifyProduct[] {
  const sizes = filters.sizes.map(norm);
  const colors = filters.colors.map(norm);
  const materials = filters.materials;
  const price = filters.price;

  if (!sizes.length && !colors.length && !materials.length && !price) return products;

  return products.filter((p) => {
    if (materials.length) {
      const m = getProductMaterial(p);
      if (!m || !materials.includes(m)) return false;
    }

    if (sizes.length || colors.length || price) {
      const match = p.variants.some((v) => {
        if (sizes.length) {
          if (!v.availableForSale) return false;
          const s = optionValue(v, isSizeOption);
          if (!s || !sizes.includes(norm(s))) return false;
        }
        if (colors.length) {
          const c = optionValue(v, isColorOptionName);
          if (!c || !colors.includes(norm(c))) return false;
        }
        if (price) {
          const amount = variantPrice(v);
          if (amount < price[0] || amount > price[1]) return false;
        }
        return true;
      });
      if (!match) return false;
    }

    return true;
  });
}

export function countActiveFilters(filters: ProductFilterState): number {
  return (
    filters.sizes.length +
    filters.materials.length +
    filters.colors.length +
    (filters.price ? 1 : 0)
  );
}
