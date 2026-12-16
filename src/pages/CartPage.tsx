import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "../hooks/useCart";
import { useWishlist } from "../hooks/useWishlist";
import { getFeaturedProducts } from "../services/product.service";
import { shopifyImageUrl } from "../utils/shopifyImage";
import { resolveProductVariant, getProductSizes } from "../utils/variant";
import type { ShopifyCartLine, ShopifyProduct } from "../types";
import ProductCard from "../components/ProductCard";
import { markCheckoutAddressSyncPending } from "../utils/checkoutAddressSync";

// ── Size selector panel for "May Interest You" strip ───────────────────────────
const SizeSelector = ({ product }: { product: ShopifyProduct }) => {
  const [addedSize, setAddedSize] = useState<string | null>(null);
  const [addingSize, setAddingSize] = useState<string | null>(null);
  const { addToCart } = useCart();
  const sizes = getProductSizes(product);

  const handleAdd = async (size: string) => {
    if (addingSize) return;
    setAddingSize(size);

    try {
      const variant = resolveProductVariant(product, size);
      if (variant) {
        await addToCart(variant.id, 1);
        setAddedSize(size);
        setTimeout(() => setAddedSize(null), 1800);
      }
    } catch {
      window.dispatchEvent(
        new CustomEvent("cart-toast", {
          detail: { message: "Failed to add item to bag", type: "error" },
        }),
      );
    } finally {
      setAddingSize(null);
    }
  };

  return (
    <div className="absolute bottom-0 left-0 right-0 transition-transform duration-300 ease-out translate-y-full group-hover:translate-y-0">
      <div className="bg-[#f5f2ed]/96 backdrop-blur-sm px-4 pt-3 pb-3">
        {addedSize ? (
          <p className="text-center font-sans text-[10px] uppercase tracking-[0.18em] text-[#555] py-1">
            Added — {addedSize} ✓
          </p>
        ) : (
          <div className="flex flex-wrap justify-center gap-x-1 gap-y-1.5">
            {sizes.map((s) => (
              <button
                key={s}
                type="button"
                disabled={addingSize === s}
                onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleAdd(s); }}
                className="font-sans text-[10px] uppercase tracking-[0.1em] text-[#444] hover:text-[#111] hover:font-semibold transition-all duration-100 min-w-6 min-h-6 px-1 disabled:opacity-50"
              >
                {addingSize === s ? "..." : s}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ── Scroll arrow ─────────────────────────────────────────────────────────────
const StripArrow = ({
  dir,
  onClick,
}: {
  dir: "left" | "right";
  onClick: () => void;
}) => (
  <button
    type="button"
    onClick={onClick}
    className="p-2 -m-2 text-[#111] hover:opacity-35 transition-opacity duration-150"
    aria-label={dir === "left" ? "Previous" : "Next"}
  >
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {dir === "left" ? (
        <path d="M15 18l-6-6 6-6" />
      ) : (
        <path d="M9 18l6-6-6-6" />
      )}
    </svg>
  </button>
);

// ── Helpers ───────────────────────────────────────────────────────────────────
const formatPrice = (amount: string, currency: string) => {
  const locale = currency === "INR" ? "en-IN" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(Number(amount));
};

// ── Cart page ─────────────────────────────────────────────────────────────────
// Checkout: redirects to Shopify hosted checkout via cart.checkoutUrl.
// Shopify Basic does not support custom Thank You page redirects.
// See docs/shopify-checkout.md for details on future custom order success page.
const CartPage = () => {
  const navigate = useNavigate();
  const { cart, loading, error, updateCartLine, removeCartLine } = useCart();
  const { addToWishlist, isWishlisted, toggleWishlist } = useWishlist();
  const [processingLines, setProcessingLines] = useState<Set<string>>(new Set());
  const [pendingRemovalLineId, setPendingRemovalLineId] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);

  // Coming back from Shopify checkout with the Back button restores this page
  // from the browser cache; re-enable the Checkout button when that happens.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setCheckoutLoading(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  // "May Interest You" strip state
  const stripRef = useRef<HTMLDivElement>(null);
  const [stripProducts, setStripProducts] = useState<ShopifyProduct[]>([]);
  const scrollStrip = (dir: "left" | "right") => {
    const el = stripRef.current;
    if (!el) return;
    const card = el.firstElementChild?.firstElementChild as HTMLElement | null;
    el.scrollBy({
      left:
        dir === "right"
          ? (card?.offsetWidth ?? 280) + 1
          : -((card?.offsetWidth ?? 280) + 1),
      behavior: "smooth",
    });
  };

  // Fetch live products for "May Interest You" strip
  useEffect(() => {
    let active = true;

    getFeaturedProducts(12)
      .then(({ products }) => {
        if (active) {
          setStripProducts(products);
        }
      })
      .catch(() => {
        if (active) {
          setStripProducts([]);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const isProcessing = (lineId: string) => processingLines.has(lineId);

  const handleIncrement = async (lineId: string, currentQty: number) => {
    setProcessingLines((prev) => new Set(prev).add(lineId));
    try {
      await updateCartLine(lineId, currentQty + 1);
    } catch {
      window.dispatchEvent(
        new CustomEvent("cart-toast", {
          detail: { message: "Couldn't update cart", type: "error" },
        }),
      );
    } finally {
      setProcessingLines((prev) => {
        const next = new Set(prev);
        next.delete(lineId);
        return next;
      });
    }
  };

  const handleRemove = async (lineId: string, showSuccessToast = true) => {
    setPendingRemovalLineId(null);
    setProcessingLines((prev) => new Set(prev).add(lineId));
    try {
      await removeCartLine(lineId);
      if (showSuccessToast) {
        window.dispatchEvent(
          new CustomEvent("cart-toast", {
            detail: { message: "Product removed from cart", type: "success" },
          }),
        );
      }
      return true;
    } catch {
      window.dispatchEvent(
        new CustomEvent("cart-toast", {
          detail: { message: "Couldn't remove product", type: "error" },
        }),
      );
      return false;
    } finally {
      setProcessingLines((prev) => {
        const next = new Set(prev);
        next.delete(lineId);
        return next;
      });
    }
  };

  const handleSaveForLater = async (line: ShopifyCartLine) => {
    const productId = line.merchandise.product.id;
    if (!productId) {
      window.dispatchEvent(
        new CustomEvent("cart-toast", {
          detail: { message: "Couldn't save product to wishlist", type: "error" },
        }),
      );
      return;
    }

    const alreadyWishlisted = isWishlisted(productId);
    if (!(await handleRemove(line.id, false))) return;

    if (alreadyWishlisted) {
      window.dispatchEvent(
        new CustomEvent("wishlist-toast", {
          detail: { message: "Product is already in your wishlist", type: "success" },
        }),
      );
    } else {
      addToWishlist(productId);
    }
  };

  const handleDecrement = async (lineId: string, currentQty: number) => {
    setProcessingLines((prev) => new Set(prev).add(lineId));
    try {
      if (currentQty <= 1) {
        await removeCartLine(lineId);
      } else {
        await updateCartLine(lineId, currentQty - 1);
      }
    } catch {
      window.dispatchEvent(
        new CustomEvent("cart-toast", {
          detail: { message: "Couldn't update cart", type: "error" },
        }),
      );
    } finally {
      setProcessingLines((prev) => {
        const next = new Set(prev);
        next.delete(lineId);
        return next;
      });
    }
  };

  if (loading) {
    return (
      <div className="bg-ivory min-h-[100svh] pb-24 flex flex-col items-center justify-center">
        <p className="font-sans text-[13px] text-[#888] tracking-[0.02em]">Loading shopping bag...</p>
      </div>
    );
  }

  if (error && (!cart || cart.lines.length === 0)) {
    return (
      <div className="bg-ivory min-h-[100svh] pb-24 flex flex-col items-center justify-center px-6 text-center">
        <p className="font-sans text-[13px] text-[#888] tracking-[0.02em] mb-4">{error}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="font-sans text-[11px] uppercase tracking-[0.2em] text-[#111] border-b border-[#111] pb-0.5 hover:opacity-70 transition-opacity"
        >
          Try Again
        </button>
      </div>
    );
  }

  const hasItems = cart && cart.lines.length > 0;

  return (
    <div className="bg-ivory min-h-[100svh] pb-24 flex flex-col">
      <div className="h-14 md:h-16" />

      {hasItems ? (
        <>
          {/* ── Filled cart ─────────────────────────────────────────────── */}
          <div className="px-10 md:px-16 py-8">
            <h1 className="font-serif text-[15px] font-bold uppercase tracking-[0.22em] text-[#111] mb-8">
              Shopping Bag ({cart.totalQuantity})
            </h1>

            <div className="flex flex-col lg:flex-row gap-12">
              {/* Line items */}
              <div className="flex-1 space-y-6">
                {cart.lines.map((line) => (
                  <div
                    key={line.id}
                    className="flex gap-5 pb-6 border-b border-[#e0ddd8]"
                  >
                    <div className="w-24 h-28 flex-shrink-0 bg-[#f0ede8] overflow-hidden">
                      <img
                        src={shopifyImageUrl(line.merchandise.product.featuredImage?.url ?? "", 200)}
                        alt={line.merchandise.product.featuredImage?.altText ?? ""}
                        className="w-full h-full object-cover object-top"
                      />
                    </div>
                    <div className="flex-1 min-w-0 relative">
                      <button
                        type="button"
                        disabled={isProcessing(line.id)}
                        onClick={() =>
                          setPendingRemovalLineId((current) =>
                            current === line.id ? null : line.id,
                          )
                        }
                        className="absolute top-0 right-0 leading-none text-[#888] text-[28px] font-semibold hover:opacity-70 transition-opacity duration-150 disabled:opacity-40 disabled:cursor-not-allowed z-10"
                        aria-label="Choose what to do with item"
                      >
                        ×
                      </button>
                      {pendingRemovalLineId === line.id && (
                        <div
                          role="group"
                          aria-label="Cart item options"
                          className="mt-8 w-full bg-ivory border border-[#e0ddd8] p-3"
                        >
                          <button
                            type="button"
                            disabled={isProcessing(line.id)}
                            onClick={() => handleRemove(line.id)}
                            className="w-full text-left font-sans text-[11px] text-[#555] hover:text-[#111] py-1 transition-colors disabled:opacity-50"
                          >
                            Remove from Cart
                          </button>
                          <button
                            type="button"
                            disabled={isProcessing(line.id)}
                            onClick={() => handleSaveForLater(line)}
                            className="w-full text-left font-sans text-[11px] text-[#555] hover:text-[#111] py-1 transition-colors disabled:opacity-50"
                          >
                            Save for Later (Move to Wishlist)
                          </button>
                        </div>
                      )}
                      <p className="font-sans text-[12px] tracking-[0.03em] text-[#111] truncate pr-6">
                        {line.merchandise.product.title}
                      </p>
                      <p className="font-sans text-[11px] text-[#888] mt-1">
                        {line.merchandise.title}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isProcessing(line.id)}
                            onClick={() => handleDecrement(line.id, line.quantity)}
                            className="w-7 h-7 flex items-center justify-center border border-[#d0ccc6] rounded text-[#111] font-sans text-[13px] disabled:opacity-40 transition-opacity duration-150 hover:border-[#111]"
                            aria-label="Decrease quantity"
                          >
                            –
                          </button>
                          <span className="font-sans text-[12px] text-[#111] w-5 text-center tabular-nums">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={isProcessing(line.id)}
                            onClick={() => handleIncrement(line.id, line.quantity)}
                            className="w-7 h-7 flex items-center justify-center border border-[#d0ccc6] rounded text-[#111] font-sans text-[13px] disabled:opacity-40 transition-opacity duration-150 hover:border-[#111]"
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                        <p className="font-sans text-[12px] text-[#111] tabular-nums whitespace-nowrap">
                          {formatPrice(
                            (Number(line.merchandise.price.amount) * line.quantity).toString(),
                            line.merchandise.price.currencyCode,
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Order summary */}
              <div className="w-full lg:w-80">
                <div className="bg-ivory p-6">
                  <h2 className="font-serif text-[12px] font-semibold uppercase tracking-[0.15em] text-[#111] mb-5">
                    Order Summary
                  </h2>
                  <div className="space-y-3">
                    <div className="flex justify-between font-sans text-[12px] text-[#555]">
                      <span>Subtotal</span>
                      <span className="text-[#111] tabular-nums">
                        {formatPrice(
                          cart.cost.subtotalAmount.amount,
                          cart.cost.subtotalAmount.currencyCode,
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 font-sans text-[12px] text-[#555]">
                      <span className="shrink-0">Shipping</span>
                      <span className="text-right text-[#888]">Free shipping on orders above ₹2,099</span>
                    </div>
                    <div className="border-t border-[#e0ddd8] pt-3 flex justify-between font-sans text-[13px] font-semibold text-[#111]">
                      <span>Total</span>
                      <span className="tabular-nums">
                        {formatPrice(
                          cart.cost.totalAmount.amount,
                          cart.cost.totalAmount.currencyCode,
                        )}
                      </span>
                    </div>

                    <button
                      type="button"
                      disabled={!cart?.checkoutUrl || checkoutLoading}
                      onClick={() => {
                        if (!cart?.checkoutUrl) return;
                        setCheckoutLoading(true);
                        markCheckoutAddressSyncPending();
                        window.location.href = cart.checkoutUrl;
                      }}
                      className="w-full h-[52px] bg-[#111] text-white font-sans text-[12px] font-semibold uppercase tracking-[0.2em] hover:bg-[#2a2a2a] transition-colors duration-200 mt-6 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {checkoutLoading ? "Redirecting..." : "Checkout"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* ── Hero empty-state message ────────────────────────────────── */}
          <div className="flex flex-col items-center text-center px-6 py-16 md:py-28">
            <div className="max-w-md">
              <h1 className="font-serif text-[15px] font-bold uppercase tracking-[0.22em] text-[#111] mb-8">
                Your Shopping Bag Is Empty
              </h1>
              <p className="font-sans text-[14px] text-[#777] tracking-[0.02em] mb-12 max-w-sm mx-auto">
                Get inspiration for your new wardrobe from the latest looks
              </p>
              <button
                type="button"
                onClick={() => navigate("/new-arrivals")}
                className="w-full max-w-[460px] h-[52px] bg-[#111] text-white font-sans
                           text-[12px] font-semibold uppercase tracking-[0.2em]
                           hover:bg-[#2a2a2a] transition-colors duration-200"
              >
                See What's New
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── May Interest You strip ──────────────────────────────────────────── */}
      <section className="px-10 md:px-16">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-serif text-[13px] font-semibold uppercase text-[#111]">
            May Interest You
          </h2>
          <div className="flex items-center gap-5">
            <StripArrow dir="left" onClick={() => scrollStrip("left")} />
            <StripArrow dir="right" onClick={() => scrollStrip("right")} />
          </div>
        </div>

        <div
          ref={stripRef}
          className="overflow-x-auto"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          <div className="flex gap-[1px]">
            {stripProducts.map((p) => (
              <div
                key={p.id}
                className="flex-none
                           w-[calc(50vw-2.8rem)]
                           sm:w-[calc(33.333vw-2.2rem)]
                           lg:w-[calc(20vw-1.7rem)]"
              >
                <ProductCard
                  product={p}
                  wishlisted={isWishlisted(p.id)}
                  onWishlistToggle={toggleWishlist}
                  imageChildren={<SizeSelector product={p} />}
                  showImageControls={false}
                />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default CartPage;
