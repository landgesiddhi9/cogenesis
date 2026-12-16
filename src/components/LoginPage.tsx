import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getSession } from "../utils/auth";
import { startShopifyCustomerAuth } from "../utils/shopifyAuth";

// Sign-in drawer. Accounts are Shopify customer accounts only: this panel sends
// the customer to Shopify's hosted sign-in page, which also handles creating an
// account. Shopify redirects back to /account/authorize when they are done.

const primaryBtnCls =
  "w-full h-[48px] md:h-[40px] bg-black text-white uppercase tracking-[0.12em] font-medium text-[12px] transition-opacity duration-200 hover:opacity-90 disabled:cursor-wait disabled:opacity-70";
const errCls = "text-[11px] text-red-500 mt-2";

const LoginPage: React.FC = () => {
  const navigate = useNavigate();

  // Drawer slide-in
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [redirecting, setRedirecting] = useState(false);
  const [error, setError] = useState("");

  // Already signed in → go to the account page; otherwise slide the drawer in.
  useEffect(() => {
    if (getSession()) {
      navigate("/account", { replace: true });
      return;
    }
    const id = window.requestAnimationFrame(() => setDrawerVisible(true));
    return () => window.cancelAnimationFrame(id);
  }, [navigate]);

  // Returning with the Back button from Shopify restores this page from the
  // browser cache; re-enable the button when that happens.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setRedirecting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const handleShopifySignIn = async () => {
    setRedirecting(true);
    setError("");
    try {
      await startShopifyCustomerAuth();
    } catch (err) {
      // Technical detail (e.g. missing client ID) goes to the console, not the customer.
      console.error("[login] Shopify sign-in could not start:", err);
      setError("Sign-in is unavailable right now. Please try again in a moment.");
      setRedirecting(false);
    }
  };

  return (
    <div
      className={`fixed inset-0 md:left-auto w-full md:w-[clamp(420px,35vw,520px)] h-[100dvh] bg-ivory z-[120] font-sans md:border-l border-[#EAEAEA] transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        drawerVisible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
      }`}
    >
      <div className="relative h-full overflow-y-auto">
        <div className="min-h-full flex flex-col justify-center px-6 md:px-8 py-16">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center text-[28px] leading-none text-[#111] transition-opacity duration-200 hover:opacity-70 z-10"
            aria-label="Close login panel"
          >
            ×
          </button>

          <h1 className="text-[24px] md:text-[22px] font-light leading-[1.15] tracking-[-0.02em] text-[#111] text-center mb-6">
            Sign in
          </h1>

          <p className="text-[14px] text-[#666] leading-[1.6] text-center mb-8">
            You&apos;ll continue to our secure Shopify sign-in page. New customers
            can create an account there.
          </p>

          <button
            type="button"
            onClick={handleShopifySignIn}
            disabled={redirecting}
            className={primaryBtnCls}
          >
            {redirecting ? "Redirecting…" : "Continue to sign in"}
          </button>
          {error && (
            <p className={errCls} role="alert">
              {error}
            </p>
          )}

          <p className="text-[12px] md:text-[13px] text-[#666] leading-[1.4] text-center mt-6">
            By signing in, I agree to the{" "}
            <Link to="/privacy-policy" className="underline">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
