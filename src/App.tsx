import { lazy, Suspense, useEffect, useRef } from "react";
import { Routes, Route, Navigate, useLocation, useParams } from "react-router-dom";

import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import ProductStrip from "./components/ProductStrip";
import DualImageSection from "./components/DualImageSection";
import Section4 from "./components/Section4";
import BrandStorySplitSection from "./components/BrandStorySplitSection";
import Section5Banner from "./components/Section5Banner";
import Footer from "./components/Footer";

import ErrorBoundary from "./components/ErrorBoundary";
import LoadingFallback from "./components/LoadingFallback";
import { CartToast } from "./components/CartToast";
import ChatAssistant from "./components/ChatAssistant";
import ScrollToTop from "./components/ScrollToTop";
import CheckoutAddressSync from "./components/CheckoutAddressSync";
import { saveLoginReturnTo } from "./utils/loginReturnTo";

const CollectionPage = lazy(() => import("./pages/CollectionPage"));
const LaunchingSoonPage = lazy(() => import("./pages/LaunchingSoonPage"));
const FAQPage = lazy(() => import("./pages/FAQPage"));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage"));
const BestSellersPage = lazy(() => import("./pages/BestSellersPage"));
const CollectionsPage = lazy(() => import("./pages/ViewAllPage"));
const WomenLaunchingSoonPage = lazy(() => import("./pages/WomenLaunchingSoonPage"));
const LoginPage = lazy(() => import("./components/LoginPage"));
const WishlistPage = lazy(() => import("./pages/WishlistPage"));
const CartPage = lazy(() => import("./pages/CartPage"));
const NewArrivalsPage = lazy(() => import("./pages/NewArrivalsPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const SearchPage = lazy(() => import("./pages/SearchPage"));
const PurchasesPage = lazy(() => import("./pages/PurchasesPage"));
const ReturnsPage = lazy(() => import("./pages/ReturnsPage"));
const RefundsPage = lazy(() => import("./pages/RefundsPage"));
const PolicyPage = lazy(() => import("./pages/PolicyPage"));
const ContactUsPage = lazy(() => import("./pages/ContactUsPage"));
const AboutPage = lazy(() => import("./pages/AboutPage"));
const ShopifyContentPage = lazy(() => import("./pages/ShopifyContentPage"));
const AccountAuthorizePage = lazy(() => import("./pages/AccountAuthorizePage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

const SITE_NAME = "COGENESIS";

// Browser tab titles. Product and collection pages set their own once loaded.
const PAGE_TITLES: Record<string, string> = {
  "/login": "Sign in",
  "/wishlist": "Wishlist",
  "/account": "My account",
  "/account/authorize": "Signing in",
  "/cart": "Shopping bag",
  "/search": "Search",
  "/purchases": "My purchases",
  "/returns": "Returns",
  "/refunds": "Refunds",
  "/privacy-policy": "Privacy Policy",
  "/refund-policy": "Refund Policy",
  "/shipping-policy": "Shipping Policy",
  "/terms-and-conditions": "Terms & Conditions",
  "/contact": "Contact us",
  "/about": "About us",
  "/fabric-and-care-guide": "Fabric and Care Guide",
  "/new-arrivals": "New Arrivals",
  "/faqs": "FAQs",
  "/launching-soon": "Launching Soon",
  "/men/best-sellers": "Best Sellers",
  "/men/view-all": "Shop Men",
  "/women": "Women",
};

const pageTitleFor = (pathname: string): string | null => {
  if (pathname.startsWith("/products/") || pathname.startsWith("/collections/")) {
    return null;
  }
  if (pathname.startsWith("/women/")) return `Women | ${SITE_NAME}`;
  if (pathname === "/") return SITE_NAME;
  const title = PAGE_TITLES[pathname];
  return `${title ?? "Page not found"} | ${SITE_NAME}`;
};

const CollectionRouteWrapper = () => {
  const { handle } = useParams<{ handle: string }>();
  return <CollectionPage collectionHandle={handle ?? ""} />;
};

const ProductRouteWrapper = () => {
  const { handle } = useParams<{ handle: string }>();
  return <ProductDetailPage productHandle={handle ?? ""} />;
};

function App() {
  const location = useLocation();
  const currentPath = `${location.pathname}${location.search}${location.hash}`;
  const previousPathRef = useRef(currentPath);
  const isLoginPage = location.pathname === "/login";

  useEffect(() => {
    const title = pageTitleFor(location.pathname);
    if (title) document.title = title;
  }, [location.pathname]);

  useEffect(() => {
    if (location.pathname === "/login") {
      saveLoginReturnTo(
        previousPathRef.current === "/login" ? null : previousPathRef.current,
      );
      return;
    }

    if (location.pathname !== "/account/authorize") {
      previousPathRef.current = currentPath;
    }
  }, [currentPath, location.pathname]);

  return (
    <div className="section-content bg-ivory">
      <ScrollToTop />
      <CheckoutAddressSync />
      <Navbar />

      <main
        className={`min-h-[100svh] ${
          location.pathname === "/launching-soon" || location.pathname.startsWith("/women")
            ? ""
            : "pt-[68px] md:pt-16"
        }`}
      >
        <ErrorBoundary>
          <Suspense fallback={<LoadingFallback />}>
            <Routes>
          {/* Home */}
          <Route
            path="/"
            element={
              <>
                <Hero linkToMappedProduct homepageHero />
                <DualImageSection />
                <ProductStrip />
                <Section4 />
                <Section5Banner />
                <BrandStorySplitSection />
              </>
            }
          />

          {/* Login */}
          <Route
            path="/login"
            element={
              <>
                <Hero />
                <LoginPage />
              </>
            }
          />

          {/* Collections — redirect landing to view-all, keep direct handles */}
          <Route
            path="/collections"
            element={<Navigate to="/men/view-all" replace />}
          />
          <Route
            path="/collections/:handle"
            element={<CollectionRouteWrapper />}
          />

          {/* Product Details */}
          <Route
            path="/products/:handle"
            element={<ProductRouteWrapper />}
          />

          {/* Wishlist */}
          <Route path="/wishlist" element={<WishlistPage />} />

          {/* Account */}
          <Route path="/account" element={<AccountPage />} />
          <Route
            path="/account/authorize"
            element={<AccountAuthorizePage />}
          />

          {/* Cart */}
          <Route path="/cart" element={<CartPage />} />

          {/* Search */}
          <Route path="/search" element={<SearchPage />} />

          {/* Purchases */}
          <Route path="/purchases" element={<PurchasesPage />} />

          {/* Returns */}
          <Route path="/returns" element={<ReturnsPage />} />
          <Route path="/refunds" element={<RefundsPage />} />

          {/* Policies */}
          <Route path="/privacy-policy" element={<PolicyPage policyKey="privacyPolicy" />} />
          <Route path="/refund-policy" element={<PolicyPage policyKey="refundPolicy" />} />
          <Route path="/shipping-policy" element={<PolicyPage policyKey="shippingPolicy" />} />
          <Route path="/terms-and-conditions" element={<PolicyPage policyKey="termsOfService" />} />

          {/* Contact */}
          <Route path="/contact" element={<ContactUsPage />} />

          {/* About */}
          <Route path="/about" element={<AboutPage />} />
          <Route path="/about-us" element={<Navigate to="/about" replace />} />

          {/* Shopify CMS pages */}
          <Route
            path="/fabric-and-care-guide"
            element={
              <ShopifyContentPage
                handle="fabric-guide"
                subtitle="Care instructions and fabric details for your Cogenesis garments."
              />
            }
          />

          {/* New Arrivals */}
          <Route path="/new-arrivals" element={<NewArrivalsPage />} />

          {/* FAQ */}
          <Route path="/faqs" element={<FAQPage />} />

          {/* Launching Soon */}
          <Route path="/launching-soon" element={<LaunchingSoonPage />} />

          {/* Men */}
          <Route
            path="/men"
            element={<Navigate to="/men/view-all" replace />}
          />
          <Route path="/men/best-sellers" element={<BestSellersPage />} />
          <Route path="/men/view-all" element={<CollectionsPage />} />
          <Route
            path="/men/:subcategory"
            element={<Navigate to="/launching-soon" replace />}
          />

          {/* Women */}
          <Route path="/women" element={<WomenLaunchingSoonPage />} />
          <Route
            path="/women/:subcategory"
            element={<WomenLaunchingSoonPage />}
          />

          {/* Fabric */}
          <Route
            path="/fabric"
            element={<Navigate to="/launching-soon" replace />}
          />
          <Route
            path="/fabric/:subcategory"
            element={<Navigate to="/launching-soon" replace />}
          />

          {/* 404 */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>

      {!isLoginPage && <Footer />}

      <CartToast />
      <ChatAssistant />
    </div>
  );
}

export default App;
