import { useState, useEffect, useRef, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useInView } from "../hooks/useInView";
import { useWishlist } from "../hooks/useWishlist";
import { getCollectionByHandle, getProductsByCollection } from "../services/collection.service";
import { logProductImageFailure } from "../lib/shopifyImageDiagnostics";
import SortDropdown from "../components/SortDropdown";
import FilterPanel from "../components/FilterPanel";
import SalePrice from "../components/SalePrice";
import ProductImageCarousel from "../components/ProductImageCarousel";
import { getBestCompareAtPrice } from "../utils/price";
import {
  getColorMatchRank,
  getPreferredColorImage,
} from "../utils/colorMatching";
import { toTitleCase } from "../utils/text";
import type {
  ShopifyProduct,
  ShopifyProductVariant,
  ShopifyCollection,
} from "../types";
import type { ShopifyProductSortKeys } from "../graphql/queries/getProductsByCollection";
import {
  EMPTY_FILTERS,
  countActiveFilters,
  getProductFilterResults,
  getFilterOptions,
  type ProductFilterState,
} from "../utils/productFilters";

const SORT_CONFIG: Record<string, { sortKey: ShopifyProductSortKeys; reverse: boolean } | null> = {
  featured: null,
  newest: { sortKey: "CREATED", reverse: true },
  "best-selling": { sortKey: "BEST_SELLING", reverse: false },
  "price-low": { sortKey: "PRICE", reverse: false },
  "price-high": { sortKey: "PRICE", reverse: true },
  "a-z": { sortKey: "TITLE", reverse: false },
  "z-a": { sortKey: "TITLE", reverse: true },
};

interface CollectionPageProps {
  collectionHandle: string;
}

// Get color swatches based on product tags
const getColorSwatches = (tags: string[]) => {
  const colorMap: Record<string, { name: string; hex: string }> = {
    white: { name: "White", hex: "#FFFFFF" },
    beige: { name: "Beige", hex: "#F5E6D3" },
    navy: { name: "Navy", hex: "#0F2847" },
    blue: { name: "Blue", hex: "#4A90E2" },
    olive: { name: "Olive", hex: "#6B7043" },
    black: { name: "Black", hex: "#1A1512" },
    cream: { name: "Cream", hex: "#FFFAED" },
    stone: { name: "Stone", hex: "#D4C5B0" },
    green: { name: "Green", hex: "#8BA68C" },
  };

  return tags
    .filter((tag) => tag in colorMap)
    .map((tag) => colorMap[tag])
    .slice(0, 3); // Show max 3 swatches
};


// Product card for collection grid
const CollectionProductCard = ({
  product,
  index,
  rawProduct,
  preferredVariant,
  preferredColors,
}: {
  product: ShopifyProduct;
  index: number;
  rawProduct: unknown;
  preferredVariant?: ShopifyProductVariant;
  preferredColors: string[];
}) => {
  const navigate = useNavigate();
  const { ref, isInView } = useInView({ threshold: 0.1 });
  const { isWishlisted, toggleWishlist } = useWishlist();
  const [isHovered, setIsHovered] = useState(false);
  const wishlisted = isWishlisted(product.id);
  const [selectedColorIndex, setSelectedColorIndex] = useState(0);

  const handleProductClick = () => {
    navigate(`/products/${product.handle}`);
  };

  const handleWishlistToggle = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
  };

  // Extract fabric from description or tags
  const fabric = product.tags
    .find((tag) => ["cotton", "linen", "linen-blend"].includes(tag))
    ?.toUpperCase();

  // Get color swatches
  const colors = getColorSwatches(product.tags);
  const selectedFilterSwatch = preferredColors.length
    ? colors
        .map((color, index) => ({
          index,
          rank: getColorMatchRank(color.name, preferredColors),
        }))
        .filter(
          (entry): entry is { index: number; rank: 0 | 1 } =>
            entry.rank !== null,
        )
        .sort((a, b) => a.rank - b.rank)[0]?.index
    : undefined;
  const displayedColorIndex = selectedFilterSwatch ?? selectedColorIndex;
  const preferredColor = preferredVariant?.selectedOptions?.find((option) =>
    option.name.toLowerCase() === "color" ||
    option.name.toLowerCase() === "colour" ||
    option.name.toLowerCase() === "shade",
  )?.value;
  const preferredImage = getPreferredColorImage(product, preferredColors, preferredVariant);
  const cardImages = preferredImage ? [preferredImage, ...product.images] : product.images;


  return (
    <div
      ref={ref}
      className={`group relative overflow-hidden transition-all duration-700 cursor-pointer ${isInView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
        }`}
      style={{ transitionDelay: `${index * 50}ms` }}
      onClick={handleProductClick}
    >
      {/* Image container with hover effect */}
      <div
        className="aspect-3/4 overflow-hidden bg-stone/5 relative group/image product-gallery-frame"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Base image */}
        <ProductImageCarousel
          key={preferredVariant?.id ?? product.id}
          images={cardImages}
          fallbackImage={product.featuredImage}
          fallbackAlt={product.title}
          imageClassName="object-cover object-center"
          onImageError={(imageUrl) => {
            logProductImageFailure(
              `collection-card:${product.handle}`,
              rawProduct,
              product,
              imageUrl,
            );
          }}
        />

        {/* Wishlist button */}
        <button
          onClick={handleWishlistToggle}
          className={`absolute top-2 right-2 md:top-5 md:right-5 z-20 p-0 bg-transparent border-none cursor-pointer transition-opacity duration-300 ${isHovered
            ? "opacity-100"
            : "opacity-0 group-hover/image:opacity-100"
            }`}
          aria-label="Add to wishlist"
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

      </div>

      {/* Price */}
      <SalePrice
        price={preferredVariant?.price.amount ?? product.priceRange.minVariantPrice.amount}
        compareAtPrice={
          preferredVariant
            ? preferredVariant.compareAtPrice?.amount
            : getBestCompareAtPrice(product)
        }
        className="text-left md:text-center mt-3"
      />

      {/* Product info */}
      <div className="pt-1 pb-3 md:pt-3 md:pb-4 px-0">
        {/* Product name */}
        <h3 className="text-left md:text-center font-medium text-[11px] md:text-[12px] tracking-wide text-charcoal/50 md:text-charcoal mb-[3px] font-sans">
          {product.title}
        </h3>

        {preferredColor && (
          <p className="text-left md:text-center text-[10px] md:text-[12px] text-charcoal/60 mb-[3px] font-sans">
            {preferredColor}
          </p>
        )}

        {/* Fabric */}
        {fabric && (
          <p className="text-left md:text-center text-[9px] md:text-[12px] tracking-wide text-charcoal/50 md:text-warm-brown/70 mb-[3px] font-sans">
            {fabric}
          </p>
        )}

        {/* Color swatches */}
        {colors.length > 0 && (
          <div className="flex items-center justify-center gap-2 flex-wrap">
            {colors.slice(0, 5).map((color, idx) => (
              <button
                key={color.name}
                className={`w-4 h-4 rounded-full border transition-all duration-200 hover:scale-110 ${displayedColorIndex === idx
                  ? "border-charcoal/60 ring-1 ring-charcoal/30"
                  : "border-stone/30 hover:border-charcoal/40"
                  }`}
                style={{ backgroundColor: color.hex }}
                onClick={() => setSelectedColorIndex(idx)}
                title={color.name}
                aria-label={`${color.name} option`}
              />
            ))}
            {colors.length > 5 && (
              <span className="text-[11px] text-charcoal/50 font-light tracking-wide ml-1">
                +{colors.length - 5}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

const CollectionPage = ({ collectionHandle }: CollectionPageProps) => {
  const [collection, setCollection] = useState<ShopifyCollection | null>(null);

  useEffect(() => {
    if (collection) document.title = `${collection.title} | COGENESIS`;
  }, [collection]);
  const [rawProductsByHandle, setRawProductsByHandle] = useState<
    Record<string, unknown>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState("featured");
  const [activeFilters, setActiveFilters] = useState<ProductFilterState>(EMPTY_FILTERS);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [productsLoading, setProductsLoading] = useState(false);

  const lastFetchRef = useRef(0);
  const initializedHandle = useRef<string | null>(null);
  const [prevHandle, setPrevHandle] = useState(collectionHandle);

  if (collectionHandle !== prevHandle) {
    setPrevHandle(collectionHandle);
    setLoading(true);
    setError(null);
    setCollection(null);
    setRawProductsByHandle({});
    setSortBy("featured");
    setActiveFilters(EMPTY_FILTERS);
  }

  // Initial load: collection metadata + products
  useEffect(() => {
    let active = true;

    getCollectionByHandle(collectionHandle)
      .then(({ collection: data, raw }) => {
        if (!active) return;

        if (raw?.products?.edges) {
          const rawMap: Record<string, unknown> = {};
          raw.products.edges.forEach(({ node }) => {
            rawMap[node.handle] = node;
          });
          setRawProductsByHandle(rawMap);
        }

        setCollection(data);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [collectionHandle]);

  // Re-fetch products when the sort changes (filters are applied on the page)
  useEffect(() => {
    if (loading) return;

    if (initializedHandle.current !== collectionHandle) {
      initializedHandle.current = collectionHandle;
      return;
    }

    const sortConfig = SORT_CONFIG[sortBy];
    const fetchId = ++lastFetchRef.current;
    setProductsLoading(true);

    getProductsByCollection({
      handle: collectionHandle,
      sortKey: sortConfig?.sortKey ?? null,
      reverse: sortConfig?.reverse ?? null,
    })
      .then(({ products, raw }) => {
        if (fetchId !== lastFetchRef.current) return;
        const rawMap: Record<string, unknown> = {};
        raw.forEach((node) => {
          rawMap[node.handle] = node;
        });
        setRawProductsByHandle(rawMap);
        setCollection((prev) =>
          prev ? { ...prev, products } : null,
        );
      })
      .catch((err) => {
        if (fetchId !== lastFetchRef.current) return;
        setError(err instanceof Error ? err.message : String(err));
      })
      .finally(() => {
        if (fetchId === lastFetchRef.current) {
          setProductsLoading(false);
        }
      });
  }, [sortBy, collectionHandle, loading]);

  // Sort options
  const sortOptions = [
    { id: "featured", label: "Featured" },
    { id: "newest", label: "Newest" },
    { id: "best-selling", label: "Best Selling" },
    { id: "price-low", label: "Price: Low to High" },
    { id: "price-high", label: "Price: High to Low" },
    { id: "a-z", label: "Alphabetically A–Z" },
    { id: "z-a", label: "Alphabetically Z–A" },
  ];

  const allProducts = useMemo(() => collection?.products ?? [], [collection]);
  const filterOptions = useMemo(() => getFilterOptions(allProducts), [allProducts]);
  const visibleProducts = useMemo(
    () => getProductFilterResults(allProducts, activeFilters),
    [allProducts, activeFilters],
  );
  const activeFilterCount = countActiveFilters(activeFilters);

  if (loading) {
    return (
      <div className="bg-ivory min-h-[100svh]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-20 flex items-center justify-center">
          <p className="text-center text-lg text-charcoal font-sans">
            Loading collection...
          </p>
        </div>
      </div>
    );
  }

  if (error || !collection || !collection.products.length) {
    return (
      <div className="bg-ivory min-h-[100svh]">
        <div className="max-w-7xl mx-auto px-4 md:px-8 py-20">
          <h1 className="text-center text-2xl text-charcoal font-sans">
            {error ? "Error loading collection" : "Collection not found"}
          </h1>
          {error && (
            <p className="text-center text-sm text-charcoal/60 mt-2 font-sans">
              {error}
            </p>
          )}
        </div>
      </div>
    );
  }

  const collectionTitle = collection.title;

  return (
    <div className="bg-ivory">
      {/* Collection header - refined */}
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 md:py-24">
        {/* Title with serif typography */}
        <div className="text-left md:text-center mb-6">
          <h1
            className="text-4xl md:text-5xl font-light tracking-wide text-charcoal mb-6"
            style={{
              fontFamily: "'Cormorant Garamond', 'Canela', serif",
              letterSpacing: "0.05em",
              fontWeight: 400,
            }}
          >
            {toTitleCase(collectionTitle)}
          </h1>
        </div>

        {/* Filter bar */}
        <div className="border-t border-stone/10 py-4 mb-2 md:mb-12 flex items-center justify-between">
          <div className="text-sm text-charcoal/70 tracking-wide font-sans">
            Products ({visibleProducts.length})
            {productsLoading && (
              <span className="ml-2 text-warm-brown/60">Loading...</span>
            )}
          </div>

          <div className="flex items-center gap-6 md:gap-8">
            <button
              onClick={() => setIsFilterOpen(true)}
              className="py-2 -my-2 text-sm text-charcoal/70 hover:text-charcoal transition-colors tracking-wide font-sans"
            >
              Filters{activeFilterCount > 0 && ` (${activeFilterCount})`}
            </button>

            <div className="flex items-center gap-2">
              <label className="text-sm text-charcoal/70 tracking-wide font-sans">
                Sort
              </label>
              <SortDropdown
                options={sortOptions}
                selectedId={sortBy}
                onSelect={setSortBy}
              />
            </div>
          </div>
        </div>

        {/* Product grid */}
        {visibleProducts.length === 0 ? (
          <div className="text-center py-20 font-sans">
            <p className="text-lg text-charcoal mb-4">No products match these filters.</p>
            <button
              onClick={() => setActiveFilters(EMPTY_FILTERS)}
              className="text-sm text-warm-brown underline underline-offset-4 hover:text-charcoal transition-colors"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-8">
            {visibleProducts.map(({ product, preferredVariant }, index) => (
              <CollectionProductCard
                key={product.id}
                product={product}
                index={index}
                rawProduct={rawProductsByHandle[product.handle] ?? null}
                preferredVariant={preferredVariant}
                preferredColors={activeFilters.colors}
              />
            ))}
          </div>
        )}
      </div>

      {/* Filter Panel */}
      <FilterPanel
        key={collectionHandle}
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        options={filterOptions}
        applied={activeFilters}
        onApply={setActiveFilters}
      />
    </div>
  );
};

export default CollectionPage;
