import type { ShopifyRequestOptions } from "../api/client";
import { getFeaturedProducts } from "./product.service";
import type { ShopifyProduct } from "../types";

export async function getBestSellerProducts(
  options: ShopifyRequestOptions = {},
): Promise<ShopifyProduct[]> {
  const { products } = await getFeaturedProducts(12, options);
  return products;
}
