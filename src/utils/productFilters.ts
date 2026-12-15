import type { ShopifyProduct, ShopifyProductVariant } from "../types";
import { getColorHex } from "./color";
import {
  getColorMatchRank,
  getPreferredColorVariant,
  getProductColorMatchRank,
  getVariantColorMatchRank,
} from "./colorMatching";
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

export interface ProductFilterResult {
  product: ShopifyProduct;
  preferredVariant?: ShopifyProductVariant;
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
 * price); within a group any chosen value matches. When a product has color
 * variants, its selected shade must be present on a variant that also meets
 * the size and price constraints.
 */
export function applyProductFilters(
  products: ShopifyProduct[],
  filters: ProductFilterState,
): ShopifyProduct[] {
  return getProductFilterResults(products, filters).map(({ product }) => product);
}

export function getProductFilterResults(
  products: ShopifyProduct[],
  filters: ProductFilterState,
): ProductFilterResult[] {
  const sizes = filters.sizes.map(norm);
  const colors = filters.colors;
  const materials = filters.materials;
  const price = filters.price;

  if (!sizes.length && !colors.length && !materials.length && !price) {
    return products.map((product) => ({ product }));
  }

  const results: Array<
    ProductFilterResult & { colorRank: number; titleColorRank: number }
  > = [];

  for (const p of products) {
    if (materials.length) {
      const m = getProductMaterial(p);
      if (!m || !materials.includes(m)) continue;
    }

    let matchingVariants = p.variants;
    if (sizes.length || colors.length || price) {
      matchingVariants = p.variants.filter((v) => {
        if (sizes.length) {
          if (!v.availableForSale) return false;
          const s = optionValue(v, isSizeOption);
          if (!s || !sizes.includes(norm(s))) return false;
        }
        if (price) {
          const amount = variantPrice(v);
          if (amount < price[0] || amount > price[1]) return false;
        }
        return true;
      });
      if (!matchingVariants.length) continue;
    }

    if (!colors.length) {
      results.push({ product: p, colorRank: 0, titleColorRank: 0 });
      continue;
    }

    const hasColorVariants = p.variants.some((variant) =>
      variant.selectedOptions?.some((option) => isColorOptionName(option.name)),
    );
    const variantRank = matchingVariants.reduce<0 | 1 | null>((best, variant) => {
      const rank = getVariantColorMatchRank(variant, colors);
      if (rank === 0) return 0;
      if (rank === 1) return best === 0 ? 0 : 1;
      return best;
    }, null);
    const colorRank = hasColorVariants
      ? variantRank
      : getProductColorMatchRank(p, colors);

    if (colorRank === null) continue;
    results.push({
      product: p,
      preferredVariant: getPreferredColorVariant(p, colors, matchingVariants),
      colorRank,
      titleColorRank: getColorMatchRank(p.title, colors) === 0 ? 0 : 1,
    });
  }

  return results
    .map((result, index) => ({ ...result, index }))
    .sort(
      (a, b) =>
        a.titleColorRank - b.titleColorRank ||
        a.colorRank - b.colorRank ||
        a.index - b.index,
    )
    .map(({ product, preferredVariant }) => ({ product, preferredVariant }));
}

export function countActiveFilters(filters: ProductFilterState): number {
  return (
    filters.sizes.length +
    filters.materials.length +
    filters.colors.length +
    (filters.price ? 1 : 0)
  );
}
