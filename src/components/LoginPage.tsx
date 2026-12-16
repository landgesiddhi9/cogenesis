import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import { getSession } from "../utils/auth";
import {
  clearPendingProfile,
  savePendingProfile,
  startShopifyCustomerAuth,
} from "../utils/shopifyAuth";

// Sign-in drawer. Accounts are Shopify customer accounts: there are no
// passwords. The customer types their email here, and Shopify's secure page
// (opened next, with the email filled in) sends a 6-digit code to verify it.
// A first sign-in creates the account. "Continue with Google" opens the same
// Shopify page, where they pick Google.

type Mode = "signin" | "create";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const inputCls =
  "w-full h-[40px] bg-transparent border-0 border-b border-[#222] text-[15px] text-[#111] outline-none placeholder:text-[#999] aria-[invalid=true]:border-red-500";
const labelCls = "block text-[10px] uppercase tracking-[0.12em] text-[#666] mb-1";
const primaryBtnCls =
  "w-full h-[48px] md:h-[44px] bg-black text-white uppercase tracking-[0.12em] font-medium text-[12px] transition-opacity duration-200 hover:opacity-90 disabled:cursor-wait disabled:opacity-70";
const googleBtnCls =
  "w-full h-[48px] md:h-[44px] flex items-center justify-center gap-3 border border-[#111] bg-white text-[#111] uppercase tracking-[0.08em] text-[12px] font-medium transition-colors duration-150 hover:bg-[#F4F4F4] disabled:cursor-wait disabled:opacity-70";
const errCls = "text-[11px] text-red-600 mt-1.5";

const OrDivider = () => (
  <div className="flex items-center gap-4 my-5" aria-hidden="true">
    <div className="flex-1 h-px bg-[#ccc]" />
    <span className="text-[11px] uppercase tracking-[0.35em] text-[#666]">or</span>
    <div className="flex-1 h-px bg-[#ccc]" />
  </div>
);

const LoginPage: React.FC = () => {
  const navigate = useNavigate();

  const [drawerVisible, setDrawerVisible] = useState(false);
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; firstName?: string }>({});
  const [redirecting, setRedirecting] = useState<"email" | "google" | null>(null);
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
  // browser cache; re-enable the buttons when that happens.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setRedirecting(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const switchMode = (next: Mode) => {
    setMode(next);
    setFieldErrors({});
    setError("");
  };

  const goToShopify = async (via: "email" | "google", loginHint?: string) => {
    setRedirecting(via);
    setError("");
    try {
      await startShopifyCustomerAuth({ loginHint });
    } catch (err) {
      // Technical detail (e.g. missing client ID) goes to the console, not the customer.
      console.error("[login] Shopify sign-in could not start:", err);
      setError("Sign-in is unavailable right now. Please try again in a moment.");
      setRedirecting(null);
    }
  };

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    const errors: { email?: string; firstName?: string } = {};
    if (!EMAIL_RE.test(trimmed)) errors.email = "Enter a valid email address.";
    if (mode === "create" && !firstName.trim()) errors.firstName = "Enter your first name.";
    setFieldErrors(errors);
    if (Object.keys(errors).length) return;

    if (mode === "create") {
      savePendingProfile({ email: trimmed, firstName, lastName });
    } else {
      clearPendingProfile();
    }
    void goToShopify("email", trimmed);
  };

  const handleGoogle = () => {
    clearPendingProfile();
    void goToShopify("google");
  };

  const isCreate = mode === "create";

  return (
    <div
      className={`fixed inset-0 md:left-auto w-full md:w-[clamp(420px,35vw,520px)] h-[100dvh] bg-ivory z-[120] font-sans md:border-l border-[#EAEAEA] transition-all duration-[350ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
        drawerVisible ? "translate-x-0 opacity-100" : "translate-x-full opacity-0"
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="login-title"
    >
      <div className="relative h-full overflow-y-auto">
        <div className="flex flex-col px-6 md:px-10 pt-14 pb-10 md:pt-16">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center text-[28px] leading-none text-[#111] transition-opacity duration-200 hover:opacity-70 z-10"
            aria-label="Close login panel"
          >
            ×
          </button>

          {/* Sign in / Create account switch */}
          <div className="grid grid-cols-2 mb-8 border-b border-[#ddd]" role="tablist" aria-label="Account">
            {(["signin", "create"] as const).map((m) => (
              <button
                key={m}
                type="button"
                role="tab"
                aria-selected={mode === m}
                onClick={() => switchMode(m)}
                className={`h-11 -mb-px text-[12px] uppercase tracking-[0.16em] transition-colors duration-150 border-b-2 ${
                  mode === m
                    ? "border-[#111] text-[#111] font-semibold"
                    : "border-transparent text-[#888] hover:text-[#111]"
                }`}
              >
                {m === "signin" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>

          <h1
            id="login-title"
            className="text-[24px] md:text-[22px] font-light leading-[1.15] tracking-[-0.02em] text-[#111] mb-2"
          >
            {isCreate ? "Create your account" : "Welcome back"}
          </h1>
          <p className="text-[13px] text-[#666] leading-[1.6] mb-7">
            {isCreate
              ? "No password needed. We'll email you a 6-digit code to verify your address."
              : "Enter your email and we'll send you a 6-digit code to sign in. No password needed."}
          </p>

          <form onSubmit={handleEmailSubmit} noValidate>
            {isCreate && (
              <div className="grid grid-cols-2 gap-4 mb-5">
                <div>
                  <label htmlFor="login-first-name" className={labelCls}>
                    First name
                  </label>
                  <input
                    id="login-first-name"
                    type="text"
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(e) => {
                      setFirstName(e.target.value);
                      setFieldErrors((f) => ({ ...f, firstName: undefined }));
                    }}
                    aria-invalid={Boolean(fieldErrors.firstName)}
                    aria-describedby={fieldErrors.firstName ? "login-first-name-error" : undefined}
                    className={inputCls}
                  />
                  {fieldErrors.firstName && (
                    <p id="login-first-name-error" className={errCls}>
                      {fieldErrors.firstName}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="login-last-name" className={labelCls}>
                    Last name <span className="normal-case tracking-normal text-[#999]">(optional)</span>
                  </label>
                  <input
                    id="login-last-name"
                    type="text"
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    className={inputCls}
                  />
                </div>
              </div>
            )}

            <div className="mb-6">
              <label htmlFor="login-email" className={labelCls}>
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setFieldErrors((f) => ({ ...f, email: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "login-email-error" : undefined}
                className={inputCls}
              />
              {fieldErrors.email && (
                <p id="login-email-error" className={errCls}>
                  {fieldErrors.email}
                </p>
              )}
            </div>

            <button type="submit" disabled={redirecting !== null} className={primaryBtnCls}>
              {redirecting === "email"
                ? "Redirecting…"
                : isCreate
                  ? "Create account"
                  : "Send sign-in code"}
            </button>
          </form>

          <OrDivider />

          <button
            type="button"
            onClick={handleGoogle}
            disabled={redirecting !== null}
            className={googleBtnCls}
          >
            <FcGoogle size={20} aria-hidden="true" />
            <span>{redirecting === "google" ? "Redirecting…" : "Continue with Google"}</span>
          </button>

          {error && (
            <p className={`${errCls} text-center mt-4`} role="alert">
              {error}
            </p>
          )}

          <p className="text-[12px] text-[#777] leading-[1.5] text-center mt-6">
            You&apos;ll finish on our secure Shopify page.
            {isCreate ? " Already have an account? " : " New to COGENESIS? "}
            <button
              type="button"
              onClick={() => switchMode(isCreate ? "signin" : "create")}
              className="underline text-[#111] hover:opacity-70"
            >
              {isCreate ? "Sign in" : "Create an account"}
            </button>
          </p>

          <p className="text-[12px] text-[#777] leading-[1.4] text-center mt-4">
            By continuing, I agree to the{" "}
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
