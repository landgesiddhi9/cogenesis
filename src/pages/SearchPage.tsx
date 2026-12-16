import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { searchProducts } from '../services/search.service';
import { getFeaturedProducts } from '../services/product.service';
import type { ShopifyProduct } from '../types';
import ProductCard from '../components/ProductCard';
import {
  getColorQueryTerm,
  getPreferredColorVariant,
  prioritizeProductsByColorQuery,
} from '../utils/colorMatching';

const hiddenScrollbarStyle: CSSProperties = { scrollbarWidth: 'none' };

// Same height as the product rail (3:4 image plus title and price), so the
// page does not jump when results replace the loading or empty message.
const railPlaceholderClass =
  'flex items-center justify-center min-h-[calc((100vw-40px)*4/3+75px)] md:min-h-[calc(clamp(255px,16vw,345px)*4/3+121px)]';

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  // Start from ?q= so a search can be linked to or reloaded.
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const queryRef = useRef(query);
  const featuredRef = useRef<ShopifyProduct[]>([]);
  const [results, setResults] = useState<ShopifyProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searched, setSearched] = useState(false);

  const railRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const navigate = useNavigate();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const featuredRequestIdRef = useRef(0);
  const searchRequestIdRef = useRef(0);

  const isAbortError = (error: unknown) =>
    error instanceof DOMException && error.name === 'AbortError';

  // Load featured products on mount as default "May interest you"
  useEffect(() => {
    const requestId = ++featuredRequestIdRef.current;
    const controller = new AbortController();

    getFeaturedProducts(7, { signal: controller.signal })
      .then(({ products }) => {
        if (requestId !== featuredRequestIdRef.current) return;
        featuredRef.current = products;
        // A search typed (or read from ?q=) before this arrived wins.
        if (queryRef.current.trim()) return;
        setResults(products);
      })
      .catch((err) => {
        if (isAbortError(err) || requestId !== featuredRequestIdRef.current) return;
        // silently fail - show empty state
      })
      .finally(() => {
        if (requestId !== featuredRequestIdRef.current) return;
        setInitialLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, []);

  useEffect(() => {
    queryRef.current = query;
  }, [query]);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Debounced search
  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      searchRequestIdRef.current += 1;
      return;
    }

    const requestId = ++searchRequestIdRef.current;
    const controller = new AbortController();

    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }

    debounceRef.current = setTimeout(() => {
      setSearched(true);
      setLoading(true);
      setError(null);

      searchProducts(trimmed, 20, { signal: controller.signal })
        .then(({ products }) => {
          if (requestId !== searchRequestIdRef.current) return;
          setResults(products);
        })
        .catch((err) => {
          if (isAbortError(err) || requestId !== searchRequestIdRef.current) return;
          setError(err instanceof Error ? err.message : String(err));
          setResults([]);
        })
        .finally(() => {
          if (requestId !== searchRequestIdRef.current) return;
          setLoading(false);
        });
    }, 300);

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
      controller.abort();
    };
  }, [query]);

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const value = event.target.value;
    if (value.trim() === '') {
      // Back to the suggestions; drop any search still in flight.
      setSearched(false);
      setLoading(false);
      setError(null);
      setResults(featuredRef.current);
    }
    setQuery(value);
    setSearchParams(value.trim() ? { q: value } : {}, { replace: true });
  };

  // Enter closes the on-screen keyboard; results already update as you type.
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    inputRef.current?.blur();
  };

  const hasText = query.trim().length > 0;
  const orderedResults = useMemo(
    () => prioritizeProductsByColorQuery(results, query),
    [results, query],
  );
  const colorQuery = getColorQueryTerm(query);

  const onRailWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!railRef.current) return;
    if (Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      railRef.current.scrollBy({ left: e.deltaY, behavior: 'smooth' });
    }
  };

  const showInitial = !hasText && !searched;
  const showNoResults = hasText && !loading && results.length === 0 && !error;
  const showError = hasText && error;

  return (
    <div className="bg-ivory min-h-0 md:min-h-[100svh] pt-20 md:pt-24 pb-4 md:pb-16">
      <div className="max-w-[1400px] mx-auto px-6 md:px-10 flex flex-col font-serif">
        {/* Search bar */}
        <div className="flex items-center justify-between pt-[0.3cm]">
          <form className="w-[25vw] min-w-[240px]" role="search" onSubmit={handleSubmit}>
            <label className="relative block pb-1 text-stone/70">
              <input
                ref={inputRef}
                className="w-full bg-transparent text-[22px] md:text-[25px] leading-none font-serif font-normal text-black placeholder:text-black outline-none pr-8 pb-1"
                placeholder="Search"
                aria-label="Search"
                value={query}
                onChange={handleInputChange}
              />
              <button
                type="button"
                onClick={() => inputRef.current?.focus()}
                className={`absolute right-0 top-1/2 -translate-y-1/2 h-8 w-8 flex items-center justify-center ${
                  hasText ? 'text-black' : 'text-current'
                } hover:text-black`}
                aria-label="Focus search"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.3"
                  className="h-5 w-5"
                >
                  <circle cx="11" cy="11" r="8" />
                  <path d="M21 21l-4.35-4.35" />
                </svg>
              </button>
              <span
                className={`absolute bottom-0 left-0 h-[1.5px] w-full transition-colors duration-150 ${
                  hasText ? 'bg-black' : 'bg-stone/60'
                }`}
              />
            </label>
          </form>
          <button
            onClick={() => navigate('/')}
            className="ml-auto px-2 py-2 text-stone/60 hover:text-stone transition-colors duration-200"
            aria-label="Close search"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
              className="h-6 w-6"
            >
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Heading */}
        <div className="mt-6">
          <h2 className="font-serif text-[13px] uppercase tracking-[0.3em] font-semibold text-stone">
            {showNoResults ? 'No results found' : showError ? 'Search error' : loading ? 'Searching...' : showInitial ? 'May interest you' : `Results (${orderedResults.length})`}
          </h2>
        </div>

        {/* Product rail or empty/error state */}
        <div className="mt-6">
          {initialLoading || loading ? (
            <div className={railPlaceholderClass}>
              <p className="text-stone/60 text-sm tracking-wide">Loading...</p>
            </div>
          ) : showNoResults ? (
            <div className={railPlaceholderClass}>
              <p className="text-stone/60 text-sm tracking-wide">No products match your search. Try a different term.</p>
            </div>
          ) : showError ? (
            <div className={railPlaceholderClass}>
              <p className="text-stone/60 text-sm tracking-wide">Something went wrong. Please try again.</p>
            </div>
          ) : (
            <>
              <div
              ref={railRef}
              className="flex gap-0 overflow-x-auto overflow-y-hidden md:pb-4 scroll-smooth -mx-6 md:-mx-10 pl-6 search-rail snap-x snap-mandatory md:snap-none scroll-pl-6"
              onWheel={onRailWheel}
              style={hiddenScrollbarStyle}
            >
              <style>{`
                .search-rail::-webkit-scrollbar{display:none}
                @media (max-width: 767px) {
                  .search-rail > .product-card-wrapper {
                    width: calc(100vw - 40px) !important;
                  }
                }
              `}</style>
              {orderedResults.map((p: ShopifyProduct) => (
                <div
                  key={p.id}
                  className="flex-shrink-0 product-card-wrapper snap-start"
                  style={{ width: 'clamp(255px, 16vw, 345px)' }}
                >
                  <ProductCard
                    product={p}
                    preferredVariant={
                      colorQuery ? getPreferredColorVariant(p, [colorQuery]) : undefined
                    }
                    preferredColors={colorQuery ? [colorQuery] : undefined}
                    showImageControls={false}
                  />
                </div>
              ))}
            </div>
            </>
          )}
          </div>

        {/* CTA */}
        <div className="flex justify-center mt-0 md:mt-3">
          <button
            type="button"
            onClick={() => navigate("/men/view-all")}
            className="px-6 py-2.5 border border-charcoal bg-transparent text-charcoal text-[11px] font-semibold uppercase tracking-[0.12em] hover:bg-charcoal hover:text-white transition-colors duration-200"
          >
            View All Products
          </button>
        </div>
      </div>
    </div>
  );
};

export default SearchPage;
