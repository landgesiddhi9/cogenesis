import { useEffect, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import {
  clearSession,
  getSession,
  getShopifyAccessToken,
} from "../utils/auth";
import {
  fetchShopifyCustomerProfile,
  logoutFromShopify,
  type ShopifyCustomerAddress,
} from "../utils/shopifyAuth";

type AccountSection = "menu" | "details" | "address" | "help";

const addressStorageKey = (email: string) =>
  `cogenesis_customer_addresses:${email.trim().toLowerCase()}`;

const isCustomerAddress = (value: unknown): value is ShopifyCustomerAddress => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const fields = Object.values(value);
  return (
    fields.every(
      (field) => field === null || field === undefined || typeof field === "string",
    ) &&
    fields.some((field) => typeof field === "string" && field.trim() !== "")
  );
};

const readSavedAddresses = (key: string): ShopifyCustomerAddress[] => {
  const saved = localStorage.getItem(key);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isCustomerAddress)) {
    throw new Error("Saved address data is invalid.");
  }
  return parsed;
};

const getSyncedAddresses = (
  profile: Awaited<ReturnType<typeof fetchShopifyCustomerProfile>>,
) => {
  const orderAddresses =
    profile.orders?.nodes.flatMap((order) => [
      order.shippingAddress,
      order.billingAddress,
    ]) ?? [];
  const allAddresses = [
    ...orderAddresses,
    ...(profile.addresses?.nodes ?? []),
  ].filter(isCustomerAddress);
  const uniqueAddresses = new Map<string, ShopifyCustomerAddress>();

  for (const address of allAddresses) {
    const key = [
      address.firstName,
      address.lastName,
      address.address1,
      address.address2,
      address.city,
      address.provinceCode,
      address.countryCode || address.country,
      address.zip,
      address.phone,
    ]
      .map((part) => part?.trim().toLowerCase() ?? "")
      .join("|");
    if (!uniqueAddresses.has(key)) uniqueAddresses.set(key, address);
  }

  return [...uniqueAddresses.values()];
};

const formatAddress = (address: ShopifyCustomerAddress) =>
  [
    [address.firstName, address.lastName].filter(Boolean).join(" "),
    address.address1,
    address.address2,
    [address.city, address.provinceCode, address.zip].filter(Boolean).join(", "),
    address.countryCode || address.country,
    address.phone,
  ].filter(Boolean);

// ── Single menu row ───────────────────────────────────────────────────────────
const MenuRow = ({
  label,
  onClick,
}: {
  label: string;
  onClick: () => void;
}) => {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="w-full flex items-center justify-between border-b border-[#e8e8e8] bg-transparent text-left"
      style={{
        padding: hovered ? "14px 0 14px 10px" : "14px 0",
        opacity: hovered ? 0.75 : 1,
        transition: "padding 0.2s ease, opacity 0.2s ease",
      }}
    >
      <span
        style={{
          fontFamily: "inherit",
          fontSize: "18px",
          fontWeight: 500,
          letterSpacing: "0.02em",
          color: "#111",
          lineHeight: 1.2,
        }}
      >
        {label}
      </span>
      <span
        style={{
          fontSize: "26px",
          fontWeight: 300,
          color: "#999",
          lineHeight: 1,
          flexShrink: 0,
          marginLeft: "16px",
        }}
      >
        →
      </span>
    </button>
  );
};

// ── Account page ──────────────────────────────────────────────────────────────
const AccountPage = () => {
  const navigate = useNavigate();
  const session = getSession();
  const [activeSection, setActiveSection] = useState<AccountSection>("menu");
  const [addresses, setAddresses] = useState<ShopifyCustomerAddress[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const hasSession = session !== null;
  const userEmail = session?.email ?? "";

  const openSection = (section: AccountSection) => {
    if (section === "address") {
      setAddressLoading(true);
      setAddresses([]);
      if (userEmail) {
        try {
          setAddresses(readSavedAddresses(addressStorageKey(userEmail)));
        } catch (error) {
          console.error("Unable to read cached customer addresses.", error);
        }
      }
    }
    setActiveSection(section);
  };

  useEffect(() => {
    if (!hasSession || activeSection !== "address") return;

    let active = true;
    const token = getShopifyAccessToken();
    const cacheKey = userEmail ? addressStorageKey(userEmail) : null;

    Promise.resolve()
      .then(() => {
        if (!token) {
          throw new Error("Your Shopify sign-in has expired. Please sign in again.");
        }
        return fetchShopifyCustomerProfile(token, true);
      })
      .then((profile) => {
        if (!active) return;
        const savedAddresses = getSyncedAddresses(profile);
        if (savedAddresses.length === 0) return;

        setAddresses(savedAddresses);
        if (cacheKey) {
          localStorage.setItem(cacheKey, JSON.stringify(savedAddresses));
        }
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Unable to sync Shopify customer addresses.", error);
      })
      .finally(() => {
        if (active) setAddressLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeSection, hasSession, userEmail]);

  // Guard: not logged in → redirect to login drawer
  if (!session) {
    return <Navigate to="/login" replace />;
  }

  // Capitalise first letter of name for display
  const displayName = (session.name || session.email || "Customer")
    .trim()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

  const handleSignOut = () => {
    if (session.provider === "shopify") {
      logoutFromShopify().catch(() => {
        clearSession();
        window.location.assign("/");
      });
      return;
    }
    clearSession();
    navigate("/");
  };

  const menuItems: { label: string; action: () => void }[] = [
    {
      label: "My Purchases",
      action: () => navigate("/purchases"),
    },
    {
      label: "Returns",
      action: () => navigate("/returns"),
    },
    {
      label: "Refunds",
      action: () => navigate("/launching-soon"),
    },
    {
      label: "My Details",
      action: () => openSection("details"),
    },
    {
      label: "My Address",
      action: () => openSection("address"),
    },
    {
      label: "Help",
      action: () => openSection("help"),
    },
    {
      label: "Wishlist",
      action: () => navigate("/wishlist"),
    },
  ];

  return (
    <main
      className="bg-ivory min-h-[100svh]"
      style={{ fontFamily: "inherit" }}
    >
      {/* Navbar offset */}
      <div className="h-14 md:h-16" />

      {/* ── Greeting ──────────────────────────────────────────────────────── */}
      <div
        className="text-center"
        style={{ marginTop: "24px", marginBottom: "16px" }}
      >
        <h1
          style={{
            fontFamily: "inherit",
            fontSize: "clamp(22px, 2.5vw, 32px)",
            fontWeight: 300,
            letterSpacing: "-1px",
            color: "#111",
            margin: 0,
            lineHeight: 1.1,
          }}
        >
          Hello, {displayName}
        </h1>
      </div>

      {/* ── Menu ──────────────────────────────────────────────────────────── */}
      <div
        className="mx-auto w-[90%]"
        style={{ maxWidth: "700px" }}
      >
        {activeSection === "menu" ? (
          <>
            <div className="border-t border-[#e8e8e8]" />
            {menuItems.map((item) => (
              <MenuRow
                key={item.label}
                label={item.label}
                onClick={item.action}
              />
            ))}
            <SignOutButton onClick={handleSignOut} />
          </>
        ) : (
          <section>
            <button
              type="button"
              onClick={() => openSection("menu")}
              className="mb-5 text-[12px] uppercase tracking-[0.12em] text-[#777] hover:text-[#111]"
            >
              ← Back to account
            </button>
            <h2 className="mb-4 border-b border-[#e8e8e8] pb-4 text-[20px] font-medium text-[#111]">
              {activeSection === "details"
                ? "My Details"
                : activeSection === "address"
                  ? "My Address"
                  : "Help"}
            </h2>

            {activeSection === "details" && (
              <>
                {[["Name", session.name.trim()], ["Email", session.email.trim()]]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div
                      key={label}
                      className="flex justify-between gap-6 border-b border-[#e8e8e8] py-4 text-[14px]"
                    >
                      <span className="text-[#777]">{label}</span>
                      <span className="text-right text-[#111]">{value}</span>
                    </div>
                  ))}
                {!session.name.trim() && !session.email.trim() && (
                  <p className="py-4 text-[14px] text-[#777]">
                    No details saved yet
                  </p>
                )}
              </>
            )}

            {activeSection === "address" && (
              <>
                {addresses.length > 0 ? (
                  addresses.map((address, index) => (
                    <address
                      key={address.id || index}
                      className="border-b border-[#e8e8e8] py-4 text-[14px] not-italic leading-6 text-[#444]"
                    >
                      {formatAddress(address).map((line, lineIndex) => (
                        <div key={`${lineIndex}-${line}`}>{line}</div>
                      ))}
                    </address>
                  ))
                ) : addressLoading ? (
                  <p className="py-4 text-[14px] text-[#777]">
                    Loading saved addresses...
                  </p>
                ) : (
                  <p className="py-4 text-[14px] text-[#777]">
                    No address is saved yet
                  </p>
                )}
              </>
            )}

            {activeSection === "help" && (
              <>
                <MenuRow
                  label="Contact Us"
                  onClick={() => navigate("/contact")}
                />
                <MenuRow
                  label="Policies & Information"
                  onClick={() => navigate("/privacy-policy")}
                />
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
};

// ── Sign-out button ───────────────────────────────────────────────────────────
const SignOutButton = ({ onClick }: { onClick: () => void }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "block",
        marginTop: "24px",
        fontFamily: "inherit",
        fontSize: "13px",
        fontWeight: 400,
        letterSpacing: "3px",
        textTransform: "uppercase" as const,
        color: hovered ? "#111" : "#999",
        background: "none",
        border: "none",
        cursor: "pointer",
        transition: "color 0.2s ease",
        padding: 0,
      }}
    >
      Sign Out
    </button>
  );
};

export default AccountPage;
