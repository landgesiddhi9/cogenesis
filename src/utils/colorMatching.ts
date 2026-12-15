import type { ShopifyImage, ShopifyProduct, ShopifyProductVariant } from "../types";
import { COLOR_PALETTE } from "./color";
import { getProductColors, isColorOptionName } from "./variant";

const COLOR_FAMILIES = {
  blue: [
    "blue", "navy", "midnight", "royal", "sky", "powder", "baby", "indigo",
    "cobalt", "slate", "denim", "teal", "cyan", "turquoise", "aqua", "petrol",
    "ocean",
  ],
  green: [
    "green", "olive", "sage", "forest", "moss", "pine", "emerald", "army",
    "mint", "eucalyptus", "pistachio", "jade",
  ],
  red: [
    "red", "burgundy", "maroon", "wine", "bordeaux", "merlot", "crimson",
    "brick", "scarlet", "rose", "berry",
  ],
  orange: [
    "orange", "mandarin", "tangerine", "amber", "copper", "bronze", "ochre",
    "rust", "terracotta", "clay", "coral", "peach", "salmon",
  ],
  purple: ["purple", "violet", "lavender", "lilac", "plum", "mauve"],
  yellow: ["yellow", "mustard", "gold", "wheat", "butter", "champagne"],
  brown: [
    "brown", "chocolate", "coffee", "mocha", "espresso", "walnut", "chestnut",
    "sepia", "tan", "camel", "beige", "sand", "taupe", "oatmeal", "biscuit",
    "khaki",
  ],
  neutral: [
    "white", "ivory", "cream", "bone", "black", "charcoal", "grey", "gray",
    "silver", "ash", "smoke", "graphite", "stone", "driftwood",
  ],
} as const;

const normalize = (value: string) =>
  value.trim().toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

function containsPhrase(value: string, phrase: string): boolean {
  const normalizedValue = ` ${normalize(value)} `;
  const normalizedPhrase = ` ${normalize(phrase)} `;
  return normalizedPhrase !== "  " && normalizedValue.includes(normalizedPhrase);
}

function getColorFamily(color: string): string | null {
  for (const [family, aliases] of Object.entries(COLOR_FAMILIES)) {
    if (aliases.some((alias) => containsPhrase(color, alias))) return family;
  }
  return null;
}

const COLOR_TERMS = [...new Set([
  ...Object.keys(COLOR_PALETTE),
  ...Object.values(COLOR_FAMILIES).flat(),
])]
  .map(normalize)
  .sort((a, b) => b.length - a.length);

export function getColorQueryTerm(query: string): string | null {
  return COLOR_TERMS.find((term) => containsPhrase(query, term)) ?? null;
}

export function getColorMatchRank(
  color: string,
  selectedColors: string[],
): 0 | 1 | null {
  if (selectedColors.some((selected) => containsPhrase(color, selected))) return 0;

  const colorFamily = getColorFamily(color);
  if (
    colorFamily &&
    selectedColors.some((selected) => getColorFamily(selected) === colorFamily)
  ) {
    return 1;
  }

  return null;
}

function getProductColorLabels(product: ShopifyProduct): string[] {
  return [
    ...getProductColors(product),
    product.title,
    product.handle.replace(/[-_]+/g, " "),
    ...product.tags,
  ];
}

export function getProductColorMatchRank(
  product: ShopifyProduct,
  selectedColors: string[],
): 0 | 1 | null {
  let bestRank: 0 | 1 | null = null;

  for (const label of getProductColorLabels(product)) {
    const rank = getColorMatchRank(label, selectedColors);
    if (rank === 0) return 0;
    if (rank === 1) bestRank = 1;
  }

  return bestRank;
}

export function getVariantColorMatchRank(
  variant: ShopifyProductVariant,
  selectedColors: string[],
): 0 | 1 | null {
  const color = variant.selectedOptions?.find((option) =>
    isColorOptionName(option.name),
  )?.value;
  return color ? getColorMatchRank(color, selectedColors) : null;
}

export function getPreferredColorVariant(
  product: ShopifyProduct,
  selectedColors: string[],
  variants: ShopifyProductVariant[] = product.variants,
): ShopifyProductVariant | undefined {
  return variants
    .map((variant, index) => ({
      variant,
      index,
      rank: getVariantColorMatchRank(variant, selectedColors),
    }))
    .filter(
      (entry): entry is typeof entry & { rank: 0 | 1 } => entry.rank !== null,
    )
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        Number(b.variant.availableForSale) - Number(a.variant.availableForSale) ||
        a.index - b.index,
    )[0]?.variant;
}

export function getPreferredColorImage(
  product: ShopifyProduct,
  selectedColors: string[],
  variant?: ShopifyProductVariant,
): ShopifyImage | undefined {
  if (variant?.image) return variant.image;

  return product.images
    .map((image, index) => ({
      image,
      index,
      rank: getColorMatchRank(image.altText ?? "", selectedColors),
    }))
    .filter((entry): entry is typeof entry & { rank: 0 | 1 } => entry.rank !== null)
    .sort((a, b) => a.rank - b.rank || a.index - b.index)[0]?.image;
}

export function prioritizeProductsByColorQuery(
  products: ShopifyProduct[],
  query: string,
): ShopifyProduct[] {
  const colorTerm = getColorQueryTerm(query);
  if (!colorTerm) return products;

  return products
    .map((product, index) => ({
      product,
      index,
      rank: getSearchColorRank(product, colorTerm),
    }))
    .sort((a, b) => a.rank - b.rank || a.index - b.index)
    .map(({ product }) => product);
}

function getSearchColorRank(product: ShopifyProduct, colorTerm: string): 0 | 1 | 2 | 3 {
  const selectedColors = [colorTerm];
  const titleRank = getColorMatchRank(product.title, selectedColors);
  const productRank = getProductColorMatchRank(product, selectedColors);
  const variantRank = product.variants.reduce<0 | 1 | null>((best, variant) => {
    const rank = getVariantColorMatchRank(variant, selectedColors);
    if (rank === 0) return 0;
    if (rank === 1 && best === null) return 1;
    return best;
  }, null);

  if (titleRank === 0) return 0;
  if (productRank === 0 || variantRank === 0) return 1;
  if (titleRank === 1 || productRank === 1 || variantRank === 1) return 2;
  return 3;
}
