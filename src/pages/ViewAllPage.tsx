import { useState, useEffect, useCallback, useMemo } from "react";
import { getBestSellerProducts } from "../services/men.service";
import { getProductsByCollection, getAllCollections, getAllProducts } from "../services/collection.service";
import CollectionNav, { type CollectionTab } from "../components/CollectionNav";
import SortDropdown from "../components/SortDropdown";
import FilterPanel from "../components/FilterPanel";
import LayoutSwitcher from "../components/LayoutSwitcher";
import LayoutSwitcherDesktop from "../components/LayoutSwitcherDesktop";
import ProductCard from "../components/ProductCard";
import type { ShopifyProduct, ShopifyCollection } from "../types";
import type { ShopifyProductSortKeys } from "../graphql/queries/getProductsByCollection";
import {
  EMPTY_FILTERS,
  countActiveFilters,
  getProductFilterResults,
  getFilterOptions,
  type ProductFilterState,
} from "../utils/productFilters";

const SPECIAL_TABS: Omit<CollectionTab, "key">[] = [
  { label: "ALL" },
];

const SUFFIX_TABS: Omit<CollectionTab, "key">[] = [
  { label: "NEW ARRIVALS" },
  { label: "BEST SELLERS" },
];

const SORT_CONFIG: Record<string, { sortKey: ShopifyProductSortKeys; reverse: boolean } | null> = {
  featured: null,
  newest: { sortKey: "CREATED", reverse: true },
  "best-selling": { sortKey: "BEST_SELLING", reverse: false },
  "price-low": { sortKey: "PRICE", reverse: false },
  "price-high": { sortKey: "PRICE", reverse: true },
  "a-z": { sortKey: "TITLE", reverse: false },
  "z-a": { sortKey: "TITLE", reverse: true },
};

const sortOptions = [
  { id: "featured", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "best-selling", label: "Best Selling" },
  { id: "price-low", label: "Price: Low to High" },
  { id: "price-high", label: "Price: High to Low" },
  { id: "a-z", label: "Alphabetically A–Z" },
  { id: "z-a", label: "Alphabetically Z–A" },
];

function buildCollectionTabs(collections: ShopifyCollection[]): CollectionTab[] {
  const specials: CollectionTab[] = SPECIAL_TABS.map((t) => ({
    ...t,
    key: t.label.toLowerCase().replace(/\s+/g, "-"),
  }));

  const collectionTabs: CollectionTab[] = collections
    .filter((c) => c.title.trim().toUpperCase() !== "HOME PAGE")
    .map((c) => ({
      key: c.handle,
      label: c.title.toUpperCase(),
    }));

  const suffixes: CollectionTab[] = SUFFIX_TABS.map((t) => ({
    ...t,
    key: t.label.toLowerCase().replace(/\s+/g, "-"),
  }));

  return [...specials, ...collectionTabs, ...suffixes];
}

function getSortedFilteredProducts(
  baseProducts: ShopifyProduct[],
  sortBy: string,
): ShopifyProduct[] {
  const sorted = [...baseProducts];

  const sortConfig = SORT_CONFIG[sortBy];
  if (sortConfig) {
    sorted.sort((a, b) => {
      let comparison = 0;
      if (sortConfig.sortKey === "PRICE") {
        const aPrice = parseFloat(a.priceRange.minVariantPrice.amount);
        const bPrice = parseFloat(b.priceRange.minVariantPrice.amount);
        comparison = aPrice - bPrice;
      } else if (sortConfig.sortKey === "TITLE") {
        comparison = a.title.localeCompare(b.title);
      } else if (sortConfig.sortKey === "CREATED") {
        comparison = a.id.localeCompare(b.id);
      }
      return sortConfig.reverse ? -comparison : comparison;
    });
  }

  return sorted;
}

const CollectionsPage = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mobileColumns, setMobileColumns] = useState(2);
  const [desktopColumns, setDesktopColumns] = useState(4);
  const [sortBy, setSortBy] = useState("featured");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [otherFilters, setOtherFilters] = useState<ProductFilterState>(EMPTY_FILTERS);
  const [baseProducts, setBaseProducts] = useState<ShopifyProduct[]>([]);

  const [collections, setCollections] = useState<ShopifyCollection[]>([]);
  const [activeTab, setActiveTab] = useState("all");
  const [prevTab, setPrevTab] = useState(activeTab);

  if (activeTab !== prevTab) {
    setPrevTab(activeTab);
    setLoading(true);
    setError(null);
  }

  const tabs = buildCollectionTabs(collections);

  useEffect(() => {
    getAllCollections().then(setCollections).catch(() => setCollections([]));
  }, []);

  const fetchProductsForTab = useCallback(async (tabKey: string) => {
    switch (tabKey) {
      case "all":
        return getAllProducts().then((r) => r.products);
      case "new-arrivals": {
        const all = await getAllProducts();
        return [...all.products].sort((a, b) => b.id.localeCompare(a.id));
      }
      case "best-sellers":
        return getBestSellerProducts();
      default:
        return getProductsByCollection({ handle: tabKey }).then((r) => r.products);
    }
  }, []);

  useEffect(() => {
    let active = true;

    fetchProductsForTab(activeTab)
      .then((result) => {
        if (!active) return;
        setBaseProducts(result);
        setError(null);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load products");
          setBaseProducts([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [activeTab, fetchProductsForTab]);

  const products = useMemo(
    () => getProductFilterResults(getSortedFilteredProducts(baseProducts, sortBy), otherFilters),
    [baseProducts, sortBy, otherFilters],
  );
  const filterOptions = useMemo(() => getFilterOptions(baseProducts), [baseProducts]);
  const activeFilterCount = countActiveFilters(otherFilters);

  const mobileGridCols = mobileColumns === 1 ? "grid-cols-1" : "grid-cols-2";
  const desktopGridColsMap: Record<number, string> = {
    2: "md:grid-cols-2",
    4: "md:grid-cols-3 lg:grid-cols-4",
    12: "md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-12",
  };
  const gridCols = `${mobileGridCols} ${desktopGridColsMap[desktopColumns]}`;
  const gapClass = desktopColumns === 12 ? "gap-6 md:gap-2" : "gap-6 md:gap-8";


  return (
    <div className="bg-ivory min-h-[100svh]">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-16 md:py-24">
        <div className="text-center mb-0 md:mb-12">
          <div className="mb-3 md:mb-10">
            <CollectionNav tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab} />
          </div>


        </div>

        <div className="border-t border-b border-stone/10 py-4 mb-2 md:mb-12 flex items-center justify-between">
          <div className="flex items-center gap-4 md:gap-6">
            {loading && <span className="text-sm text-warm-brown/60 tracking-wide font-sans">Loading...</span>}

            <button
              onClick={() => setIsFilterOpen(true)}
              className="py-2 -my-2 text-sm text-charcoal/70 hover:text-charcoal transition-colors tracking-wide font-sans"
            >
              Filter{activeFilterCount > 0 && ` (${activeFilterCount})`}
            </button>

            <div className="flex items-center gap-2">
              <label className="text-sm text-charcoal/70 tracking-wide font-sans">Sort:</label>
              <SortDropdown options={sortOptions} selectedId={sortBy} onSelect={setSortBy} />
            </div>
          </div>

          <div className="md:hidden">
            <LayoutSwitcher columns={mobileColumns} onChange={setMobileColumns} />
          </div>
          <div className="hidden md:flex">
            <LayoutSwitcherDesktop columns={desktopColumns} onChange={setDesktopColumns} />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <p className="text-center text-lg text-charcoal font-sans">Loading...</p>
          </div>
        ) : error ? (
          <div className="text-center py-20">
            <p className="text-center text-lg text-charcoal font-sans mb-4">{error}</p>
          </div>
        ) : products.length === 0 ? (
          <div className="text-center py-20 font-sans">
            {activeFilterCount > 0 ? (
              <>
                <p className="text-lg text-charcoal mb-4">No products match these filters.</p>
                <button
                  onClick={() => setOtherFilters(EMPTY_FILTERS)}
                  className="text-sm text-warm-brown underline underline-offset-4 hover:text-charcoal transition-colors"
                >
                  Clear filters
                </button>
              </>
            ) : (
              <p className="text-lg text-charcoal">No products found.</p>
            )}
          </div>
        ) : (
          <div className={`grid ${gridCols} ${gapClass}`}>
            {products.map(({ product, preferredVariant }, index) => (
              <ProductCard
                animate
                key={product.id}
                product={product}
                preferredVariant={preferredVariant}
                preferredColors={otherFilters.colors}
                index={index}
              />
            ))}
          </div>
        )}
      </div>

      <FilterPanel
        key={activeTab}
        isOpen={isFilterOpen}
        onClose={() => setIsFilterOpen(false)}
        options={filterOptions}
        applied={otherFilters}
        onApply={setOtherFilters}
      />
    </div>
  );
};

export default CollectionsPage;
