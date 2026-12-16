import { useState, useEffect, useCallback, useRef } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useWishlist } from "../hooks/useWishlist";
import { useCart } from "../hooks/useCart";
import { getProductByHandle, getFeaturedProducts } from "../services/product.service";
import {
  resolveProductVariant,
  getProductSizes,
  getProductColors,
  resolveSiblingHandleForColor,
  getFabricComposition,
} from "../utils/variant";
import { createCart } from "../services/cart.service";
import { markCheckoutAddressSyncPending } from "../utils/checkoutAddressSync";
import {
  clearPendingDirectCheckout,
  readPendingDirectCheckout,
  savePendingDirectCheckout,
} from "../utils/directCheckout";
import { getSession, getShopifyAccessToken } from "../utils/auth";
import {
  syncShopifyCustomerAddresses,
  type ShopifyCustomerAddress,
} from "../utils/shopifyAuth";
import ImageGallery from "../components/ProductDetail/ImageGallery";
import ProductInfo from "../components/ProductDetail/ProductInfo";
import ProductAccordion from "../components/ProductDetail/ProductAccordion";
import RelatedProducts from "../components/ProductDetail/RelatedProducts";
import RecentlyViewed from "../components/ProductDetail/RecentlyViewed";
import type { ShopifyProduct, ShopifyProductVariant } from "../types";

type AddressLabel = "Home" | "Work" | "Other";

interface CheckoutAddressOption extends ShopifyCustomerAddress {
  addressType: AddressLabel;
  otherLabel: string;
  isDefault: boolean;
}

interface CheckoutContactDetails {
  firstName: string;
  lastName: string;
  phoneNumber: string;
}

interface CachedCheckoutProfile {
  name: string;
  phoneNumber: string;
}

interface CachedCheckoutAddressMetadata extends ShopifyCustomerAddress {
  id: string;
  addressType: AddressLabel;
  otherLabel: string;
  isDefault: boolean;
}

const addressStorageKey = (email: string) =>
  `cogenesis_customer_addresses:${email.trim().toLowerCase()}`;
const profileDetailsStorageKey = (email: string) =>
  `cogenesis_customer_profile_details:${email.trim().toLowerCase()}`;

const readCachedCheckoutProfile = (email: string): CachedCheckoutProfile => {
  const saved = localStorage.getItem(profileDetailsStorageKey(email));
  if (!saved) return { name: "", phoneNumber: "" };
  const parsed: unknown = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved profile details are invalid.");
  }
  const details = parsed as Record<string, unknown>;
  return {
    name: typeof details.name === "string" ? details.name.trim() : "",
    phoneNumber:
      typeof details.phoneNumber === "string"
        ? details.phoneNumber.trim()
        : "",
  };
};

const readCachedCheckoutAddresses = (
  email: string,
): CachedCheckoutAddressMetadata[] => {
  const saved = localStorage.getItem(addressStorageKey(email));
  if (!saved) return [];
  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed)) {
    throw new Error("Saved address labels are invalid.");
  }
  return parsed
    .filter(
      (entry): entry is Record<string, unknown> & { id: string } =>
        Boolean(entry) &&
        typeof entry === "object" &&
        !Array.isArray(entry) &&
        typeof entry.id === "string",
    )
    .map((entry) => ({
      id: entry.id,
      firstName: typeof entry.firstName === "string" ? entry.firstName : null,
      lastName: typeof entry.lastName === "string" ? entry.lastName : null,
      address1: typeof entry.address1 === "string" ? entry.address1 : null,
      address2: typeof entry.address2 === "string" ? entry.address2 : null,
      city: typeof entry.city === "string" ? entry.city : null,
      zoneCode: typeof entry.zoneCode === "string" ? entry.zoneCode : null,
      province: typeof entry.province === "string" ? entry.province : null,
      provinceCode:
        typeof entry.provinceCode === "string" ? entry.provinceCode : null,
      country: typeof entry.country === "string" ? entry.country : null,
      countryCode:
        typeof entry.countryCode === "string" ? entry.countryCode : null,
      zip: typeof entry.zip === "string" ? entry.zip : null,
      phoneNumber:
        typeof entry.phoneNumber === "string" ? entry.phoneNumber : null,
      addressType:
        entry.addressType === "Work" || entry.addressType === "Other"
          ? entry.addressType
          : "Home",
      otherLabel: typeof entry.otherLabel === "string" ? entry.otherLabel : "",
      isDefault: entry.isDefault === true,
    }));
};

const formatCheckoutAddress = (address: CheckoutAddressOption) =>
  [
    [address.firstName, address.lastName].filter(Boolean).join(" "),
    address.address1,
    address.address2,
    [
      address.city,
      address.zoneCode || address.province || address.provinceCode,
      address.zip,
    ]
      .filter(Boolean)
      .join(", "),
    address.country || address.countryCode,
    address.phoneNumber || address.phone,
  ]
    .filter(Boolean)
    .join(", ");

interface ProductDetailPageProps {
  productHandle?: string;
}

const ProductDetailPage = ({ productHandle }: ProductDetailPageProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { handle: routeHandle } = useParams<{ handle: string }>();
  const activeHandle = productHandle || routeHandle || "";

  const [product, setProduct] = useState<ShopifyProduct | null>(null);

  useEffect(() => {
    if (product) document.title = `${product.title} | COGENESIS`;
  }, [product]);
  const [catalog, setCatalog] = useState<ShopifyProduct[]>([]);
  const [activeVariant, setActiveVariant] = useState<ShopifyProductVariant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedColor, setSelectedColor] = useState<string>("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { addToCart: addToCartService } = useCart();
  const [addingToCart, setAddingToCart] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [checkoutAddressOpen, setCheckoutAddressOpen] = useState(false);
  const [checkoutProceeding, setCheckoutProceeding] = useState(false);
  const [checkoutAddresses, setCheckoutAddresses] = useState<
    CheckoutAddressOption[]
  >([]);
  const [selectedCheckoutAddressId, setSelectedCheckoutAddressId] =
    useState("");
  const [checkoutAddressNotice, setCheckoutAddressNotice] = useState<
    string | null
  >(null);
  const [checkoutContact, setCheckoutContact] =
    useState<CheckoutContactDetails>({
      firstName: "",
      lastName: "",
      phoneNumber: "",
    });
  const [checkoutEmail, setCheckoutEmail] = useState("");
  const [pendingBuyNow, setPendingBuyNow] = useState<{
    variantId: string;
    quantity: number;
  } | null>(null);
  const resumedCheckoutHandled = useRef(false);

  // Coming back from Shopify checkout with Back restores this page from the
  // browser cache; re-enable Buy Now when that happens.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        setBuyingNow(false);
        setCheckoutProceeding(false);
      }
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);
  const [prevHandle, setPrevHandle] = useState(activeHandle);

  // Pre-load full catalog to identify sibling color products
  useEffect(() => {
    let active = true;
    getFeaturedProducts(50)
      .then(({ products }) => {
        if (active) setCatalog(products);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (activeHandle !== prevHandle) {
    setPrevHandle(activeHandle);
    setLoading(true);
    setError(null);
    setProduct(null);
    setActiveVariant(null);
  }

  useEffect(() => {
    let active = true;

    const fetchProduct = async () => {
      try {
        let foundProduct: ShopifyProduct | null = null;

        if (activeHandle) {
          const res = await getProductByHandle(activeHandle);
          foundProduct = res.product;
        } else {
          // If no handle provided (e.g. test route), fetch the first available product
          const res = await getFeaturedProducts(1);
          foundProduct = res.products[0] || null;
        }

        if (!active) return;

        if (foundProduct) {
          setProduct(foundProduct);
          setError(null);

          // Detect active color from this product's title or handle if separate products exist
          const dynamicColors = getProductColors(foundProduct);
          const currentProductColor =
            dynamicColors.find((c) => {
              const clean = c.trim().toLowerCase();
              const slug = clean.replace(/\s+/g, "-");
              return (
                foundProduct.title.toLowerCase().includes(clean) ||
                foundProduct.handle.toLowerCase().includes(slug)
              );
            }) || (dynamicColors.length > 0 ? dynamicColors[0] : "");

          setSelectedColor(currentProductColor);
          setSelectedSize("");

          // Initialize active variant to the matching variant
          const initialVariant = resolveProductVariant(
            foundProduct,
            "",
            currentProductColor,
          );
          setActiveVariant(initialVariant);

          const recentlyViewedData = sessionStorage.getItem("recentlyViewed");
          const recentlyViewed: ShopifyProduct[] = recentlyViewedData
            ? JSON.parse(recentlyViewedData)
            : [];
          if (!recentlyViewed.find((p) => p.id === foundProduct.id)) {
            recentlyViewed.unshift(foundProduct);
            if (recentlyViewed.length > 10) recentlyViewed.pop();
            sessionStorage.setItem(
              "recentlyViewed",
              JSON.stringify(recentlyViewed),
            );
          }
        } else {
          setProduct(null);
          setActiveVariant(null);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load product details.");
        setProduct(null);
        setActiveVariant(null);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchProduct();

    return () => {
      active = false;
    };
  }, [activeHandle]);

  // Color selection:
  // 1. If separate products exist for each color in Shopify, navigate to that product's URL handle!
  // 2. If variants belong to one single product, update state in-place.
  const handleColorChange = useCallback(
    (colorName: string, directVariant?: ShopifyProductVariant | null) => {
      if (!product) return;

      const cleanTarget = colorName.trim().toLowerCase();
      if (selectedColor.trim().toLowerCase() === cleanTarget) {
        return;
      }

      // 1. Check if a separate sibling product exists for this color in the store
      const targetHandle = resolveSiblingHandleForColor(product, colorName, catalog);
      if (targetHandle && targetHandle.toLowerCase() !== product.handle.toLowerCase()) {
        navigate(`/products/${targetHandle}`);
        return;
      }

      // 2. Single product setup: update state in-place
      setSelectedColor(colorName);
      const resolved =
        resolveProductVariant(product, selectedSize, colorName) ||
        directVariant ||
        null;
      setActiveVariant(resolved);
    },
    [product, selectedColor, selectedSize, catalog, navigate],
  );

  // Size selection: updates active variant matching both size and color
  const handleSizeChange = useCallback(
    (size: string) => {
      setSelectedSize(size);
      if (product) {
        const resolved = resolveProductVariant(product, size, selectedColor);
        setActiveVariant(resolved);
      }
    },
    [product, selectedColor],
  );

  const handleWishlistToggle = () => {
    if (!product) return;
    toggleWishlist(product.id);
  };

  const showToast = useCallback((message: string, type: "success" | "error" = "error") => {
    window.dispatchEvent(new CustomEvent("cart-toast", { detail: { message, type } }));
  }, []);

  const handleAddToCart = async () => {
    if (!product) {
      showToast("Product not found");
      return;
    }

    const availableSizes = getProductSizes(product);
    if (availableSizes.length > 0 && !selectedSize) {
      showToast("Please select a size");
      return;
    }

    const variant = activeVariant || resolveProductVariant(product, selectedSize, selectedColor);
    if (!variant) {
      showToast("Selected option is not available");
      return;
    }

    if (!variant.availableForSale) {
      showToast("Selected item is currently out of stock");
      return;
    }

    if (addingToCart) return;

    setAddingToCart(true);

    try {
      await addToCartService(variant.id, quantity);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to add to cart. Please try again.";
      showToast(msg);
    } finally {
      setAddingToCart(false);
    }
  };

  const beginDirectCheckout = useCallback(
    async (variant: ShopifyProductVariant, buyQuantity: number) => {
      const session = getSession();
      const accessToken = getShopifyAccessToken();
      if (!session || !accessToken) {
        try {
          savePendingDirectCheckout({
            productHandle: activeHandle,
            variantId: variant.id,
            quantity: buyQuantity,
          });
          navigate("/login");
        } catch (error) {
          showToast(
            error instanceof Error
              ? error.message
              : "Unable to preserve your checkout. Please try again.",
          );
        }
        return;
      }

      if (buyingNow) return;
      setBuyingNow(true);
      setCheckoutAddressNotice(null);

      let cachedProfile: CachedCheckoutProfile = {
        name: session.name,
        phoneNumber: "",
      };
      let cachedAddresses: CachedCheckoutAddressMetadata[] = [];
      let notice: string | null = null;
      try {
        cachedProfile = {
          ...cachedProfile,
          ...readCachedCheckoutProfile(session.email),
        };
      } catch (error) {
        console.error("Unable to read saved checkout profile details.", error);
        notice = "Some saved profile details could not be loaded.";
      }
      try {
        cachedAddresses = readCachedCheckoutAddresses(session.email);
      } catch (error) {
        console.error("Unable to read saved checkout address labels.", error);
        notice = "Saved address labels could not be loaded.";
      }

      let addressRecords: ShopifyCustomerAddress[] = cachedAddresses;
      let defaultAddressId =
        cachedAddresses.find((address) => address.isDefault)?.id ?? null;
      try {
        const synced = await syncShopifyCustomerAddresses(accessToken);
        addressRecords = synced.addresses;
        defaultAddressId = synced.defaultAddressId;
        if (synced.errors.length > 0) {
          notice = "Some saved addresses could not be refreshed.";
        }
      } catch (error) {
        console.error("Unable to refresh checkout addresses.", error);
        notice = "Saved addresses could not be refreshed; using this device's saved list.";
      }

      const metadataById = new Map(
        cachedAddresses.map((address) => [address.id, address]),
      );
      const addressesById = new Map<string, ShopifyCustomerAddress>();
      for (const address of cachedAddresses) {
        addressesById.set(address.id, address);
      }
      for (const address of addressRecords) {
        if (typeof address.id === "string" && address.id.length > 0) {
          addressesById.set(address.id, address);
        }
      }
      const options: CheckoutAddressOption[] = [...addressesById.values()]
        .map((address) => {
          const id = address.id;
          if (!id) return null;
          const cached = metadataById.get(id);
          return {
            ...address,
            addressType: cached?.addressType ?? "Home",
            otherLabel: cached?.otherLabel ?? "",
            isDefault:
              id === defaultAddressId ||
              (!defaultAddressId && cached?.isDefault === true),
          };
        })
        .filter((address): address is CheckoutAddressOption => address !== null);

      const [firstName = "", ...lastNameParts] = (
        cachedProfile.name || session.name
      )
        .trim()
        .split(/\s+/);
      setCheckoutContact({
        firstName,
        lastName: lastNameParts.join(" "),
        phoneNumber: cachedProfile.phoneNumber,
      });
      setCheckoutEmail(session.email);
      setCheckoutAddresses(options);
      setSelectedCheckoutAddressId(
        options.find((address) => address.isDefault)?.id ??
          options[0]?.id ??
          "",
      );
      setCheckoutAddressNotice(notice);
      setPendingBuyNow({ variantId: variant.id, quantity: buyQuantity });
      setCheckoutAddressOpen(true);
      setBuyingNow(false);
    },
    [activeHandle, buyingNow, navigate, showToast],
  );

  const handleBuyNow = useCallback(async () => {
    if (!product) {
      showToast("Product not found");
      return;
    }

    const availableSizes = getProductSizes(product);
    if (availableSizes.length > 0 && !selectedSize) {
      showToast("Please select a size");
      return;
    }

    const variant =
      activeVariant ||
      resolveProductVariant(product, selectedSize, selectedColor);
    if (!variant) {
      showToast("Selected option is not available");
      return;
    }

    if (!variant.availableForSale) {
      showToast("Selected item is currently out of stock");
      return;
    }

    await beginDirectCheckout(variant, quantity);
  }, [
    activeVariant,
    beginDirectCheckout,
    product,
    quantity,
    selectedColor,
    selectedSize,
    showToast,
  ]);

  const handleProceedToCheckout = async () => {
    if (!pendingBuyNow) return;
    const session = getSession();
    if (!session) {
      const variant = product?.variants.find(
        (candidate) => candidate.id === pendingBuyNow.variantId,
      );
      if (variant && product) {
        try {
          savePendingDirectCheckout({
            productHandle: product.handle,
            variantId: variant.id,
            quantity: pendingBuyNow.quantity,
          });
          navigate("/login");
        } catch (error) {
          showToast(
            error instanceof Error
              ? error.message
              : "Unable to preserve your checkout. Please try again.",
          );
        }
      }
      return;
    }

    const selectedAddress = checkoutAddresses.find(
      (address) => address.id === selectedCheckoutAddressId,
    );
    setCheckoutProceeding(true);
    try {
      const deliveryAddress = {
        firstName: selectedAddress?.firstName || checkoutContact.firstName,
        lastName: selectedAddress?.lastName || checkoutContact.lastName,
        address1: selectedAddress?.address1 || undefined,
        address2: selectedAddress?.address2 || undefined,
        city: selectedAddress?.city || undefined,
        province:
          selectedAddress?.zoneCode ||
          selectedAddress?.province ||
          selectedAddress?.provinceCode ||
          undefined,
        country:
          selectedAddress?.country ||
          (selectedAddress?.countryCode === "IN"
            ? "India"
            : selectedAddress?.countryCode) ||
          "India",
        zip: selectedAddress?.zip || undefined,
        phone:
          selectedAddress?.phoneNumber ||
          selectedAddress?.phone ||
          checkoutContact.phoneNumber ||
          undefined,
      };
      const buyNowCart = await createCart({
        lines: [
          {
            merchandiseId: pendingBuyNow.variantId,
            quantity: pendingBuyNow.quantity,
          },
        ],
        buyerIdentity: {
          email: checkoutEmail || session.email,
          phone: deliveryAddress.phone,
          countryCode: selectedAddress?.countryCode || "IN",
          deliveryAddressPreferences: [
            {
              deliveryAddress,
              oneTimeUse: false,
            },
          ],
        },
      });

      if (!buyNowCart.checkoutUrl) {
        throw new Error("Checkout is unavailable right now. Please try again.");
      }
      clearPendingDirectCheckout();
      markCheckoutAddressSyncPending();
      window.location.href = buyNowCart.checkoutUrl;
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Failed to proceed to checkout. Please try again.",
      );
      setCheckoutProceeding(false);
    }
  };

  useEffect(() => {
    resumedCheckoutHandled.current = false;
  }, [activeHandle]);

  useEffect(() => {
    if (
      loading ||
      !product ||
      new URLSearchParams(location.search).get("resumeCheckout") !== "1" ||
      resumedCheckoutHandled.current
    ) {
      return;
    }

    const pending = readPendingDirectCheckout();
    resumedCheckoutHandled.current = true;
    navigate(`/products/${encodeURIComponent(product.handle)}`, {
      replace: true,
    });
    clearPendingDirectCheckout();

    if (!pending || pending.productHandle !== product.handle) {
      showToast("Your saved checkout could not be resumed. Please try again.");
      return;
    }
    const variant = product.variants.find(
      (candidate) => candidate.id === pending.variantId,
    );
    if (!variant?.availableForSale) {
      showToast("That selected option is no longer available.");
      return;
    }

    const timer = window.setTimeout(
      () => void beginDirectCheckout(variant, pending.quantity),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [activeHandle, beginDirectCheckout, location.search, loading, navigate, product, showToast]);

  if (loading) {
    return (
      <div className="w-full min-h-[100svh] flex items-center justify-center bg-ivory">
        <p className="text-charcoal text-lg font-sans">Loading...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="w-full min-h-[100svh] flex flex-col items-center justify-center bg-ivory px-6 text-center">
        <p className="text-charcoal text-lg font-sans mb-4">
          {error || "Product not found"}
        </p>
        <button
          onClick={() => navigate("/men/view-all")}
          className="text-xs uppercase tracking-[0.2em] font-sans text-charcoal border-b border-charcoal pb-0.5 hover:opacity-70 transition-opacity"
        >
          Return to Collection
        </button>
      </div>
    );
  }

  const productDescription =
    product.description ||
    `Crafted with meticulous attention to detail, this ${product.title.toLowerCase()} exemplifies the pinnacle of luxury craftsmanship. Made from premium ${
      product.tags?.find((t: string) =>
        ["cotton", "linen", "blend"].includes(t.toLowerCase()),
      ) || "fabric"
    }, this piece combines timeless elegance with contemporary design. Perfect for the discerning gentleman who appreciates quality, durability, and understated sophistication.`;
  const fabricComposition = getFabricComposition(product);

  const productDescriptionLines = productDescription
    .split(".")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `${line}.`)
    .join("\n");

  return (
    <div className="bg-ivory min-h-[100svh]">
      {/* Main Product Section with Sticky Info Panel (scoped strictly to this section) */}
      <section className="pdp-section max-w-[1600px] mx-auto px-6 md:px-12 lg:px-16 pt-8 pb-14 md:pt-12 md:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)] gap-10 lg:gap-12 xl:gap-16 items-start">
          {/* Left Side - Image Gallery */}
          <div className="min-w-0 w-full">
            <ImageGallery
              product={product}
              selectedColor={selectedColor}
              activeVariant={activeVariant}
            />
          </div>

          {/* Right Side - Sticky Product Info Panel */}
          <div className="min-w-0 w-full lg:sticky lg:top-24 lg:self-start">
            <ProductInfo
              product={product}
              selectedColor={selectedColor}
              setSelectedColor={handleColorChange}
              selectedSize={selectedSize}
              setSelectedSize={handleSizeChange}
              activeVariant={activeVariant}
              onColorChange={handleColorChange}
              quantity={quantity}
              setQuantity={setQuantity}
              isWishlisted={isWishlisted(product.id)}
              toggleWishlist={handleWishlistToggle}
              addToCart={handleAddToCart}
              buyNow={handleBuyNow}
              buyingNow={buyingNow}
              catalog={catalog}
            />

            {/* Success notification */}
            <div
              className={`font-sans text-[12px] text-[#111] transition-all duration-300 overflow-hidden ${
                showSuccess ? "max-h-10 mb-4 opacity-100" : "max-h-0 opacity-0"
              }`}
            >
              Added to bag ✓
            </div>

            {/* Accordions in the sticky panel */}
            <div className="mt-12 space-y-0">
              <ProductAccordion
                title="Product Details"
                content={productDescriptionLines}
              />
              <ProductAccordion
                title="Fabric & Composition"
                content={fabricComposition}
              />
              <ProductAccordion
                title="Care Instructions"
                content={"Turn inside out\nMachine wash on cool cycle\nWash with like colors\nOnly non chlorine (bleach)\nLine dry\nDo not wring\nTumble dry low heat\nLow iron heat"}
              />
              <ProductAccordion
                title="Shipping Information"
                content="Free shipping on orders above ₹2,099. Standard delivery: 5-7 business days. Express delivery available for select locations."
              />
              <ProductAccordion
                title="Return & Exchange"
                content="Easy 10-day returns on unworn items with original tags. Free exchanges for different sizes. Full refund within 14 days."
              />
              <ProductAccordion
                title="Payment & Security"
                content="All transactions are encrypted and secured. We accept all major payment methods including credit cards, digital wallets, and bank transfers."
              />
            </div>
          </div>
        </div>
      </section>

      {/* Related Products */}
      <section className="max-w-[1600px] mx-auto px-6 md:px-12 lg:px-16 py-12 md:py-16 border-t border-[#e7e1d8]">
        <RelatedProducts currentProduct={product} />
      </section>

      {/* Recently Viewed (renders its own section wrapper only when non-empty) */}
      <RecentlyViewed currentProductId={product.id} />

      {checkoutAddressOpen && (
        <div className="fixed inset-0 z-[140] flex items-end justify-center bg-black/45 p-0 sm:items-center sm:p-5">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="checkout-address-title"
            className="max-h-[90svh] w-full max-w-[560px] overflow-y-auto bg-ivory px-5 pb-6 pt-5 sm:px-7 sm:pb-7"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="checkout-address-title"
                  className="font-serif text-[22px] text-[#111]"
                >
                  Choose a delivery address
                </h2>
                <p className="mt-1 text-[13px] leading-5 text-[#777]">
                  Your saved details will be prefilled at secure checkout.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close address selection"
                onClick={() => {
                  setCheckoutAddressOpen(false);
                  setPendingBuyNow(null);
                  setCheckoutProceeding(false);
                }}
                className="shrink-0 text-[26px] leading-none text-[#555]"
              >
                ×
              </button>
            </div>

            {checkoutAddressNotice && (
              <p
                role="status"
                className="mb-4 border border-[#e4d7bf] bg-[#f7f1e7] p-3 text-[12px] leading-5 text-[#6b5632]"
              >
                {checkoutAddressNotice}
              </p>
            )}

            {checkoutAddresses.length === 0 && (
              <p className="mb-4 text-[13px] leading-5 text-[#777]">
                No saved addresses yet. You can enter a new address at checkout.
              </p>
            )}

            <div className="space-y-3">
              {checkoutAddresses.map((address) => (
                <label
                  key={address.id}
                  className={`flex cursor-pointer gap-3 border p-4 ${
                    selectedCheckoutAddressId === address.id
                      ? "border-[#111]"
                      : "border-[#dedbd5]"
                  }`}
                >
                  <input
                    type="radio"
                    name="direct-checkout-address"
                    value={address.id}
                    checked={selectedCheckoutAddressId === address.id}
                    onChange={() =>
                      setSelectedCheckoutAddressId(address.id ?? "")
                    }
                    className="mt-1 accent-[#111]"
                  />
                  <span className="min-w-0">
                    <span className="flex flex-wrap items-center gap-2 text-[12px] font-medium uppercase tracking-[0.08em] text-[#111]">
                      {address.addressType === "Other"
                        ? address.otherLabel || "Other"
                        : address.addressType}
                      {address.isDefault && (
                        <span className="text-[10px] font-normal text-[#777]">
                          Default
                        </span>
                      )}
                    </span>
                    <span className="mt-1 block text-[13px] leading-5 text-[#666]">
                      {formatCheckoutAddress(address)}
                    </span>
                  </span>
                </label>
              ))}

              <label
                className={`flex cursor-pointer gap-3 border p-4 ${
                  selectedCheckoutAddressId === ""
                    ? "border-[#111]"
                    : "border-[#dedbd5]"
                }`}
              >
                <input
                  type="radio"
                  name="direct-checkout-address"
                  value=""
                  checked={selectedCheckoutAddressId === ""}
                  onChange={() => setSelectedCheckoutAddressId("")}
                  className="mt-1 accent-[#111]"
                />
                <span>
                  <span className="block text-[12px] font-medium uppercase tracking-[0.08em] text-[#111]">
                    Enter another address
                  </span>
                  <span className="mt-1 block text-[13px] leading-5 text-[#666]">
                    Add a different delivery address securely at checkout.
                  </span>
                </span>
              </label>
            </div>

            <button
              type="button"
              onClick={() => void handleProceedToCheckout()}
              disabled={checkoutProceeding}
              className="mt-5 h-[50px] w-full bg-[#111] font-sans text-[12px] font-medium uppercase tracking-[0.14em] text-white disabled:cursor-wait disabled:opacity-60"
            >
              {checkoutProceeding ? "Preparing checkout..." : "Continue to checkout"}
            </button>
          </section>
        </div>
      )}
    </div>
  );
};

export default ProductDetailPage;
