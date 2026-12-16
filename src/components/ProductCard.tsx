import { useNavigate } from "react-router-dom";
import { useInView } from "../hooks/useInView";
import { useWishlist } from "../hooks/useWishlist";
import SalePrice from "./SalePrice";
import ProductImageCarousel from "./ProductImageCarousel";
import { getBestCompareAtPrice } from "../utils/price";
import { getPreferredColorImage } from "../utils/colorMatching";
import type { ShopifyProduct, ShopifyProductVariant } from "../types";
import { isColorOptionName } from "../utils/variant";

interface ProductCardProps {
  product: ShopifyProduct;
  index?: number;
  animate?: boolean;
  showFabric?: boolean;
  /** Controlled wishlist mode — pass both to override the internal useWishlist hook */
  wishlisted?: boolean;
  onWishlistToggle?: (id: string) => void;
  /** Rendered below the price */
  children?: React.ReactNode;
  /** Rendered inside the image container, after the wishlist button */
  imageChildren?: React.ReactNode;
  aspectRatio?: string;
  imageBg?: string;
  hoverScale?: string;
  showImageControls?: boolean;
  preferredVariant?: ShopifyProductVariant;
  preferredColors?: string[];
}

const ProductCard = ({
  product,
  index = 0,
  animate = false,
  showFabric = false,
  wishlisted: controlledWishlisted,
  onWishlistToggle: controlledToggle,
  children,
  imageChildren,
  aspectRatio = "aspect-[3/4]",
  imageBg = "bg-stone/5",
  hoverScale = "",
  showImageControls = true,
  preferredVariant,
  preferredColors = [],
}: ProductCardProps) => {
  const navigate = useNavigate();
  const { ref, isInView } = useInView({ threshold: 0.1 });
  const { isWishlisted: hookIsWishlisted, toggleWishlist: hookToggle } = useWishlist();

  const isControlled = controlledWishlisted !== undefined;
  const wishlisted = isControlled ? controlledWishlisted! : hookIsWishlisted(product.id);

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (controlledToggle) {
      controlledToggle(product.id);
    } else {
      hookToggle(product.id);
    }
  };

  const fabric = showFabric
    ? product.tags
        .find((tag) => ["cotton", "linen", "linen-blend"].includes(tag))
        ?.toUpperCase()
    : undefined;
  const preferredColor = preferredVariant?.selectedOptions?.find((option) =>
    isColorOptionName(option.name),
  )?.value;
  const preferredImage = getPreferredColorImage(product, preferredColors, preferredVariant);
  const cardImages = preferredImage ? [preferredImage, ...product.images] : product.images;

  return (
    <div
      ref={animate ? ref : undefined}
      className={`group relative cursor-pointer${
        animate
          ? ` overflow-hidden transition-all duration-700 ${
              isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
            }`
          : ""
      }`}
      style={animate ? { transitionDelay: `${index * 50}ms` } : undefined}
      onClick={() => navigate(`/products/${product.handle}`)}
    >
      <div className={`${aspectRatio} overflow-hidden ${imageBg} relative group/image product-gallery-frame`}>
        <ProductImageCarousel
          key={preferredVariant?.id ?? product.id}
          images={cardImages}
          fallbackImage={product.featuredImage}
          fallbackAlt={product.title}
          imageClassName="object-cover object-top"
          hoverScale={hoverScale}
          showControls={showImageControls}
        />

        <button
          type="button"
          onClick={handleWishlistToggle}
          className={`absolute top-3 right-3 z-20 p-2 bg-transparent border-none cursor-pointer transition-opacity duration-300 ${
            wishlisted ? "opacity-100" : "opacity-0 group-hover/image:opacity-100 [@media(hover:none)]:opacity-100"
          }`}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill={wishlisted ? "#431c1c" : "none"}
            stroke={wishlisted ? "#431c1c" : "#431c1c"}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-all duration-300"
          >
            <path d="M6 2h12v16l-6-4l-6 4V2z" />
          </svg>
        </button>

        {imageChildren}
      </div>

      <div className="pt-5 pb-4 px-0">
        <h3 className="text-left md:text-center font-medium text-[11px] md:text-[14px] tracking-wide text-charcoal/50 md:text-charcoal mb-[3px] font-sans">
          {product.title}
        </h3>

        {preferredColor && (
          <p className="text-left md:text-center text-[10px] md:text-[12px] text-charcoal/60 mb-[3px] font-sans">
            {preferredColor}
          </p>
        )}

        {fabric && (
          <p className="text-left md:text-center text-[9px] md:text-[13px] tracking-wide text-charcoal/50 md:text-warm-brown/70 mb-[3px] font-sans">
            {fabric}
          </p>
        )}

        <SalePrice
          price={preferredVariant?.price.amount ?? product.priceRange.minVariantPrice.amount}
          compareAtPrice={
            preferredVariant
              ? preferredVariant.compareAtPrice?.amount
              : getBestCompareAtPrice(product)
          }
          className="text-left md:text-center"
        />

        {children}
      </div>
    </div>
  );
};

export default ProductCard;
