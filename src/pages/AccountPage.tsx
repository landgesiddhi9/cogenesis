import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import {
  clearSession,
  getSession,
  getShopifyAccessToken,
} from "../utils/auth";
import {
  createShopifyCustomerAddress,
  deleteShopifyCustomerAddress,
  getShopifyAddressKey,
  logoutFromShopify,
  syncShopifyCustomerAddresses,
  updateShopifyCustomerAddress,
  type ShopifyCustomerAddress,
  type ShopifyCustomerAddressInput,
} from "../utils/shopifyAuth";

type AccountSection = "menu" | "details" | "address" | "help";
type AddressLabel = "Home" | "Work" | "Other";
type FitPreference =
  | ""
  | "womens-fit"
  | "mens-fit"
  | "unisex"
  | "prefer-not-to-say";

const addressStorageKey = (email: string) =>
  `cogenesis_customer_addresses:${email.trim().toLowerCase()}`;
const profileDetailsStorageKey = (email: string) =>
  `cogenesis_customer_profile_details:${email.trim().toLowerCase()}`;
const getTodayDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

interface AddressBookEntry extends ShopifyCustomerAddress {
  addressType: AddressLabel;
  otherLabel: string;
  houseNumber: string;
  addressLine2: string;
  landmark: string;
  isDefault: boolean;
}

interface ProfileDetails {
  name: string;
  phoneNumber: string;
  dateOfBirth: string;
  fitPreference: FitPreference;
}

interface AddressFormValues {
  addressType: AddressLabel;
  otherLabel: string;
  houseNumber: string;
  address1: string;
  address2: string;
  landmark: string;
  city: string;
  state: string;
  zip: string;
  phoneNumber: string;
  isDefault: boolean;
}

const readSavedProfileDetails = (email: string): ProfileDetails | null => {
  const saved = localStorage.getItem(profileDetailsStorageKey(email));
  if (!saved) return null;

  const parsed: unknown = JSON.parse(saved);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Saved profile details are invalid.");
  }
  const details = parsed as Record<string, unknown>;
  const fitPreference = details.fitPreference;
  if (
    typeof details.name !== "string" ||
    typeof details.phoneNumber !== "string" ||
    typeof details.dateOfBirth !== "string" ||
    (fitPreference !== "" &&
      fitPreference !== "womens-fit" &&
      fitPreference !== "mens-fit" &&
      fitPreference !== "unisex" &&
      fitPreference !== "prefer-not-to-say")
  ) {
    throw new Error("Saved profile details are invalid.");
  }
  return {
    name: details.name,
    phoneNumber: details.phoneNumber,
    dateOfBirth: details.dateOfBirth,
    fitPreference,
  };
};

const parseFitPreference = (value: string): FitPreference =>
  value === "womens-fit" ||
  value === "mens-fit" ||
  value === "unisex" ||
  value === "prefer-not-to-say"
    ? value
    : "";

const emptyAddressForm = (isDefault = false): AddressFormValues => ({
  addressType: "Home",
  otherLabel: "",
  houseNumber: "",
  address1: "",
  address2: "",
  landmark: "",
  city: "",
  state: "",
  zip: "",
  phoneNumber: "",
  isDefault,
});

const isCustomerAddress = (value: unknown): value is ShopifyCustomerAddress => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const address = value as Record<string, unknown>;
  const fields = [
    "id",
    "company",
    "firstName",
    "lastName",
    "address1",
    "address2",
    "city",
    "province",
    "zoneCode",
    "provinceCode",
    "countryCode",
    "country",
    "zip",
    "phoneNumber",
    "phone",
  ].map((field) => address[field]);
  return (
    fields.every(
      (field) => field === null || field === undefined || typeof field === "string",
    ) &&
    fields.some((field) => typeof field === "string" && field.trim() !== "")
  );
};

const readSavedAddresses = (key: string): AddressBookEntry[] => {
  const saved = localStorage.getItem(key);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isCustomerAddress)) {
    throw new Error("Saved address data is invalid.");
  }
  return parsed.map((address) => {
    const stored = address as ShopifyCustomerAddress & Partial<AddressBookEntry>;
    return {
      ...address,
      addressType:
        stored.addressType === "Work" || stored.addressType === "Other"
          ? stored.addressType
          : "Home",
      otherLabel: typeof stored.otherLabel === "string" ? stored.otherLabel : "",
      houseNumber:
        typeof stored.houseNumber === "string" ? stored.houseNumber : "",
      addressLine2:
        typeof stored.addressLine2 === "string" ? stored.addressLine2 : "",
      landmark: typeof stored.landmark === "string" ? stored.landmark : "",
      isDefault: stored.isDefault === true,
    };
  });
};

const mergeAddressMetadata = (
  addresses: ShopifyCustomerAddress[],
  defaultAddressId: string | null,
  cachedAddresses: AddressBookEntry[],
): AddressBookEntry[] => {
  const uniqueAddresses = new Map<string, ShopifyCustomerAddress>();
  for (const address of addresses) {
    if (!isCustomerAddress(address)) continue;
    const key = address.id
      ? `id:${address.id}`
      : `address:${getShopifyAddressKey(address)}`;
    if (!uniqueAddresses.has(key)) uniqueAddresses.set(key, address);
  }

  return [...uniqueAddresses.values()].map((address) => {
    const cachedById = address.id
      ? cachedAddresses.find((saved) => saved.id === address.id)
      : undefined;
    const cached =
      cachedById ||
      cachedAddresses.find(
        (saved) =>
          getShopifyAddressKey(saved) === getShopifyAddressKey(address),
      );
    return {
      ...address,
      addressType: cached?.addressType ?? "Home",
      otherLabel: cached?.otherLabel ?? "",
      houseNumber: cached?.houseNumber ?? "",
      addressLine2: cached?.addressLine2 ?? "",
      landmark: cached?.landmark ?? "",
      isDefault:
        address.id === defaultAddressId || (!defaultAddressId && cached?.isDefault === true),
    };
  });
};

const formatAddress = (address: AddressBookEntry) => {
  const secondLine = [
    address.houseNumber,
    address.addressLine2,
    address.landmark,
  ].some(Boolean)
    ? address.addressLine2
    : address.address2;
  return [
    [address.firstName, address.lastName].filter(Boolean).join(" "),
    address.houseNumber,
    address.address1,
    secondLine,
    address.landmark,
    [
      address.city,
      address.zoneCode || address.province || address.provinceCode,
      address.zip,
    ]
      .filter(Boolean)
      .join(", "),
    address.countryCode || address.country,
    address.phoneNumber || address.phone,
  ].filter(Boolean);
};

const addressInputClass =
  "w-full border border-[#d8d5cf] bg-transparent px-3 py-2.5 text-[14px] text-[#111] outline-none focus:border-[#111]";
const addressLabelClass =
  "mb-1.5 block font-sans text-[11px] uppercase tracking-[0.1em] text-[#666]";
const INDIAN_STATES = [
  ["AN", "Andaman and Nicobar Islands"],
  ["AP", "Andhra Pradesh"],
  ["AR", "Arunachal Pradesh"],
  ["AS", "Assam"],
  ["BR", "Bihar"],
  ["CH", "Chandigarh"],
  ["CG", "Chhattisgarh"],
  ["DD", "Dadra and Nagar Haveli and Daman and Diu"],
  ["DL", "Delhi"],
  ["GA", "Goa"],
  ["GJ", "Gujarat"],
  ["HR", "Haryana"],
  ["HP", "Himachal Pradesh"],
  ["JK", "Jammu and Kashmir"],
  ["JH", "Jharkhand"],
  ["KA", "Karnataka"],
  ["KL", "Kerala"],
  ["LA", "Ladakh"],
  ["LD", "Lakshadweep"],
  ["MP", "Madhya Pradesh"],
  ["MH", "Maharashtra"],
  ["MN", "Manipur"],
  ["ML", "Meghalaya"],
  ["MZ", "Mizoram"],
  ["NL", "Nagaland"],
  ["OD", "Odisha"],
  ["PY", "Puducherry"],
  ["PB", "Punjab"],
  ["RJ", "Rajasthan"],
  ["SK", "Sikkim"],
  ["TN", "Tamil Nadu"],
  ["TS", "Telangana"],
  ["TR", "Tripura"],
  ["UP", "Uttar Pradesh"],
  ["UK", "Uttarakhand"],
  ["WB", "West Bengal"],
] as const;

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
  const [addresses, setAddresses] = useState<AddressBookEntry[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [addressRetry, setAddressRetry] = useState(0);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressForm, setAddressForm] = useState<AddressFormValues>(
    emptyAddressForm(),
  );
  const [addressFormError, setAddressFormError] = useState<string | null>(null);
  const [addressSaving, setAddressSaving] = useState(false);
  const [profileDetails, setProfileDetails] = useState<ProfileDetails>({
    name: session?.name ?? "",
    phoneNumber: "",
    dateOfBirth: "",
    fitPreference: "",
  });
  const [profileDetailsSaved, setProfileDetailsSaved] = useState(false);
  const [profileDetailsSaving, setProfileDetailsSaving] = useState(false);
  const [profileDetailsError, setProfileDetailsError] = useState<string | null>(
    null,
  );
  const [hasSavedProfileDetails, setHasSavedProfileDetails] = useState(false);
  const hasSession = session !== null;
  const userEmail = session?.email ?? "";

  const saveAddressList = (nextAddresses: AddressBookEntry[]) => {
    setAddresses(nextAddresses);
    if (!userEmail) return;
    try {
      localStorage.setItem(
        addressStorageKey(userEmail),
        JSON.stringify(nextAddresses),
      );
    } catch (error) {
      console.error("Unable to cache customer addresses.", error);
      setAddressError(
        "Your Shopify address book was updated, but address labels could not be saved on this device.",
      );
    }
  };

  const openSection = (section: AccountSection) => {
    if (section === "details") {
      setProfileDetailsError(null);
      setProfileDetailsSaved(false);
      setHasSavedProfileDetails(false);
      try {
        const savedDetails = readSavedProfileDetails(userEmail);
        setProfileDetails(
          savedDetails ?? {
            name: session?.name ?? "",
            phoneNumber: "",
            dateOfBirth: "",
            fitPreference: "",
          },
        );
        setHasSavedProfileDetails(savedDetails !== null);
      } catch (error) {
        console.error("Unable to read saved customer profile details.", error);
        setProfileDetailsError(
          "Saved details could not be read on this device. You can update and save them again.",
        );
        setProfileDetails({
          name: session?.name ?? "",
          phoneNumber: "",
          dateOfBirth: "",
          fitPreference: "",
        });
      }
    }
    if (section === "address") {
      setAddressLoading(true);
      setAddressError(null);
      setAddresses([]);
      setAddressFormOpen(false);
      setEditingAddressId(null);
      if (userEmail) {
        try {
          setAddresses(readSavedAddresses(addressStorageKey(userEmail)));
        } catch (error) {
          console.error("Unable to read cached customer addresses.", error);
          setAddressError("Saved address details on this device could not be read.");
        }
      }
    }
    setActiveSection(section);
  };

  function updateProfileField<Key extends keyof ProfileDetails>(
    field: Key,
    value: ProfileDetails[Key],
  ) {
    setProfileDetails((current) => ({ ...current, [field]: value }));
    setProfileDetailsSaved(false);
    setProfileDetailsError(null);
  }

  const handleSaveProfileDetails = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileDetailsError(null);
    setProfileDetailsSaved(false);

    const name = profileDetails.name.trim();
    const phoneNumber = profileDetails.phoneNumber.trim();
    const phoneDigits = phoneNumber.replace(/\D/g, "");
    if (!name) {
      setProfileDetailsError("Enter your name.");
      return;
    }
    if (
      phoneNumber &&
      (!/^\+?[\d\s().-]+$/.test(phoneNumber) ||
        phoneDigits.length < 7 ||
        phoneDigits.length > 15)
    ) {
      setProfileDetailsError("Enter a valid phone number with 7 to 15 digits.");
      return;
    }
    if (profileDetails.dateOfBirth) {
      const birthDate = new Date(`${profileDetails.dateOfBirth}T00:00:00`);
      if (
        Number.isNaN(birthDate.getTime()) ||
        profileDetails.dateOfBirth > getTodayDate()
      ) {
        setProfileDetailsError("Date of birth cannot be in the future.");
        return;
      }
    }
    if (!userEmail) {
      setProfileDetailsError(
        "Your sign-in email could not be verified. Please sign in again.",
      );
      return;
    }

    const updatedDetails: ProfileDetails = {
      ...profileDetails,
      name,
      phoneNumber,
    };
    setProfileDetailsSaving(true);
    try {
      localStorage.setItem(
        profileDetailsStorageKey(userEmail),
        JSON.stringify(updatedDetails),
      );
      setProfileDetails(updatedDetails);
      setHasSavedProfileDetails(true);
      setProfileDetailsSaved(true);
    } catch (error) {
      console.error("Unable to save customer profile details.", error);
      setProfileDetailsError(
        "Your details could not be saved on this device. Please try again.",
      );
    } finally {
      setProfileDetailsSaving(false);
    }
  };

  useEffect(() => {
    if (!hasSession || activeSection !== "address") return;

    let active = true;
    const token = getShopifyAccessToken();
    const cacheKey = userEmail ? addressStorageKey(userEmail) : "";

    const loadAddresses = async () => {
      if (!token) {
        throw new Error("Your Shopify sign-in has expired. Please sign in again.");
      }

      let cachedAddresses: AddressBookEntry[] = [];
      if (cacheKey) {
        try {
          cachedAddresses = readSavedAddresses(cacheKey);
        } catch (error) {
          console.error("Unable to read cached customer addresses.", error);
          setAddressError("Saved address labels on this device could not be read.");
        }
      }
      const synced = await syncShopifyCustomerAddresses(token);
      const mergedAddresses = mergeAddressMetadata(
        synced.addresses,
        synced.defaultAddressId,
        cachedAddresses,
      );

      if (!active) return;
      setAddresses(mergedAddresses);
      if (cacheKey) {
        localStorage.setItem(cacheKey, JSON.stringify(mergedAddresses));
      }
      if (synced.errors.length > 0) {
        setAddressError(
          `Some checkout addresses could not be saved: ${synced.errors.join("; ")}`,
        );
      }
    };

    loadAddresses()
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Unable to sync Shopify customer addresses.", error);
        setAddressError(
          error instanceof Error
            ? error.message
            : "Unable to load your saved addresses.",
        );
      })
      .finally(() => {
        if (active) setAddressLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeSection, addressRetry, hasSession, userEmail]);

  const openAddressForm = (address?: AddressBookEntry) => {
    setAddressFormError(null);
    if (address) {
      setEditingAddressId(address.id ?? null);
      setAddressForm({
        addressType: address.addressType,
        otherLabel: address.otherLabel,
        houseNumber: address.houseNumber,
        address1: address.address1 ?? "",
        address2: address.addressLine2 || (address.houseNumber ? "" : address.address2 ?? ""),
        landmark: address.landmark,
        city: address.city ?? "",
        state: address.zoneCode || address.province || address.provinceCode || "",
        zip: address.zip ?? "",
        phoneNumber: address.phoneNumber || address.phone || "",
        isDefault:
          address.isDefault || addresses.every((saved) => !saved.id),
      });
    } else {
      setEditingAddressId(null);
      setAddressForm(emptyAddressForm(addresses.every((saved) => !saved.id)));
    }
    setAddressFormOpen(true);
  };

  const handleSaveAddress = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAddressFormError(null);

    const zip = addressForm.zip.trim();
    if (addressForm.addressType === "Other" && !addressForm.otherLabel.trim()) {
      setAddressFormError("Please enter a label for this address.");
      return;
    }
    if (!/^\d{6}$/.test(zip)) {
      setAddressFormError("Enter a valid 6-digit PIN code.");
      return;
    }

    const token = getShopifyAccessToken();
    if (!token) {
      setAddressFormError("Your Shopify sign-in has expired. Please sign in again.");
      return;
    }

    const [firstName, ...lastNameParts] = (session?.name ?? "")
      .trim()
      .split(/\s+/);
    const address2 = [
      addressForm.houseNumber,
      addressForm.address2,
      addressForm.landmark,
    ]
      .map((part) => part.trim())
      .filter(Boolean)
      .join(", ");
    const addressInput: ShopifyCustomerAddressInput = {
      firstName: firstName || undefined,
      lastName: lastNameParts.join(" ") || undefined,
      address1: addressForm.address1.trim(),
      address2: address2 || undefined,
      city: addressForm.city.trim(),
      zoneCode: addressForm.state.trim(),
      countryCode: "IN",
      zip,
      phoneNumber: addressForm.phoneNumber.trim() || undefined,
    };

    setAddressSaving(true);
    setAddressError(null);
    try {
      const shouldDefault =
        addressForm.isDefault || addresses.every((saved) => !saved.id);
      const savedAddress = editingAddressId
        ? await updateShopifyCustomerAddress(
            token,
            editingAddressId,
            addressInput,
            shouldDefault ? true : undefined,
          )
        : await createShopifyCustomerAddress(
            token,
            addressInput,
            shouldDefault,
          );
      const entry: AddressBookEntry = {
        ...savedAddress,
        addressType: addressForm.addressType,
        otherLabel: addressForm.otherLabel.trim(),
        houseNumber: addressForm.houseNumber.trim(),
        addressLine2: addressForm.address2.trim(),
        landmark: addressForm.landmark.trim(),
        isDefault: shouldDefault,
      };
      const updatedAddresses = editingAddressId
        ? addresses.map((address) =>
            address.id === editingAddressId
              ? entry
              : { ...address, isDefault: shouldDefault ? false : address.isDefault },
          )
        : [
            ...addresses
              .filter(
              (address) =>
                address.id ||
                getShopifyAddressKey(address) !== getShopifyAddressKey(entry),
              )
              .map((address) => ({
                ...address,
                isDefault: shouldDefault ? false : address.isDefault,
              })),
            entry,
          ];

      saveAddressList(updatedAddresses);
      setAddressFormOpen(false);
      setEditingAddressId(null);
      setAddressForm(emptyAddressForm());
    } catch (error) {
      setAddressFormError(
        error instanceof Error
          ? error.message
          : "Unable to save this address. Please try again.",
      );
    } finally {
      setAddressSaving(false);
    }
  };

  const handleSetDefaultAddress = async (address: AddressBookEntry) => {
    const token = getShopifyAccessToken();
    if (!token || !address.id) return;
    setAddressSaving(true);
    setAddressError(null);
    try {
      await updateShopifyCustomerAddress(token, address.id, undefined, true);
      saveAddressList(
        addresses.map((saved) => ({
          ...saved,
          isDefault: saved.id === address.id,
        })),
      );
    } catch (error) {
      setAddressError(
        error instanceof Error
          ? error.message
          : "Unable to set the default address.",
      );
    } finally {
      setAddressSaving(false);
    }
  };

  const handleRemoveAddress = async (address: AddressBookEntry) => {
    if (!address.id) {
      openAddressForm(address);
      return;
    }
    if (!window.confirm("Remove this saved address?")) return;
    if (address.isDefault && addresses.filter((saved) => saved.id).length < 2) {
      setAddressError("Add another address before removing your default address.");
      return;
    }

    const token = getShopifyAccessToken();
    if (!token) {
      setAddressError("Your Shopify sign-in has expired. Please sign in again.");
      return;
    }

    setAddressSaving(true);
    setAddressError(null);
    try {
      let addressesAfterDefaultChange = addresses;
      if (address.isDefault) {
        const replacement = addresses.find(
          (saved) => saved.id && saved.id !== address.id,
        );
        if (replacement?.id) {
          await updateShopifyCustomerAddress(
            token,
            replacement.id,
            undefined,
            true,
          );
          addressesAfterDefaultChange = addresses.map((saved) => ({
            ...saved,
            isDefault: saved.id === replacement.id,
          }));
          saveAddressList(addressesAfterDefaultChange);
        }
      }
      await deleteShopifyCustomerAddress(token, address.id);
      saveAddressList(
        addressesAfterDefaultChange.filter(
          (saved) => saved.id !== address.id,
        ),
      );
    } catch (error) {
      setAddressError(
        error instanceof Error
          ? error.message
          : "Unable to remove this address.",
      );
    } finally {
      setAddressSaving(false);
    }
  };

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
      action: () => navigate("/refunds"),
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
              <div className="pb-8">
                {!hasSavedProfileDetails && (
                  <p className="mb-5 text-[14px] leading-6 text-[#777]">
                    Add your details to keep your account profile up to date.
                  </p>
                )}

                {profileDetailsError && (
                  <p
                    role="alert"
                    className="mb-4 border border-[#d8b7ae] bg-[#fbf2ef] p-3 text-[13px] text-[#7b3021]"
                  >
                    {profileDetailsError}
                  </p>
                )}

                <form
                  onSubmit={handleSaveProfileDetails}
                  className="space-y-5"
                >
                  <div className="grid gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className={addressLabelClass}>Name</span>
                      <input
                        type="text"
                        name="name"
                        autoComplete="name"
                        required
                        value={profileDetails.name}
                        onChange={(event) =>
                          updateProfileField("name", event.currentTarget.value)
                        }
                        className={addressInputClass}
                      />
                    </label>

                    <label className="block">
                      <span className={addressLabelClass}>Email</span>
                      <input
                        type="email"
                        name="email"
                        autoComplete="email"
                        value={session.email}
                        readOnly
                        aria-describedby="account-email-note"
                        className={`${addressInputClass} cursor-not-allowed text-[#777]`}
                      />
                      <span
                        id="account-email-note"
                        className="mt-1 block text-[12px] text-[#777]"
                      >
                        Email used to sign in
                      </span>
                    </label>

                    <label className="block">
                      <span className={addressLabelClass}>Phone Number</span>
                      <input
                        type="tel"
                        name="phoneNumber"
                        autoComplete="tel"
                        inputMode="tel"
                        maxLength={20}
                        value={profileDetails.phoneNumber}
                        onChange={(event) =>
                          updateProfileField(
                            "phoneNumber",
                            event.currentTarget.value,
                          )
                        }
                        className={addressInputClass}
                      />
                    </label>

                    <label className="block">
                      <span className={addressLabelClass}>Date of Birth</span>
                      <input
                        type="date"
                        name="dateOfBirth"
                        autoComplete="bday"
                        max={getTodayDate()}
                        value={profileDetails.dateOfBirth}
                        onChange={(event) =>
                          updateProfileField(
                            "dateOfBirth",
                            event.currentTarget.value,
                          )
                        }
                        className={addressInputClass}
                      />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className={addressLabelClass}>
                        Gender / Fit Preference
                      </span>
                      <select
                        name="fitPreference"
                        value={profileDetails.fitPreference}
                        onChange={(event) =>
                          updateProfileField(
                            "fitPreference",
                            parseFitPreference(event.currentTarget.value),
                          )
                        }
                        className={addressInputClass}
                      >
                        <option value="">Select an option (optional)</option>
                        <option value="womens-fit">Women's fit</option>
                        <option value="mens-fit">Men's fit</option>
                        <option value="unisex">Unisex / no preference</option>
                        <option value="prefer-not-to-say">
                          Prefer not to say
                        </option>
                      </select>
                    </label>
                  </div>

                  {profileDetailsSaved && (
                    <p role="status" className="text-[13px] text-[#42604a]">
                      Your details have been saved.
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={profileDetailsSaving}
                    className="border border-[#111] px-5 py-3 font-sans text-[11px] uppercase tracking-[0.12em] text-[#111] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {profileDetailsSaving
                      ? "Saving..."
                      : hasSavedProfileDetails
                        ? "Update Details"
                        : "Save Details"}
                  </button>
                </form>
              </div>
            )}

            {activeSection === "address" && (
              <div className="pb-8">
                <div className="mb-4 flex items-center justify-between gap-4">
                  <p className="text-[13px] text-[#777]">
                    Your saved addresses are available at checkout.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      addressFormOpen
                        ? setAddressFormOpen(false)
                        : openAddressForm()
                    }
                    className="shrink-0 border border-[#111] px-4 py-2 font-sans text-[11px] uppercase tracking-[0.12em] text-[#111] hover:bg-[#111] hover:text-white"
                  >
                    {addressFormOpen
                      ? "Cancel"
                      : addresses.length > 0
                        ? "Add Another Address"
                        : "Add Address"}
                  </button>
                </div>

                {addressError && (
                  <div
                    role="alert"
                    className="mb-4 flex items-start justify-between gap-4 border border-[#d8b7ae] bg-[#fbf2ef] p-3 text-[12px] text-[#7b3021]"
                  >
                    <p>{addressError}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setAddressError(null);
                        setAddressLoading(true);
                        setAddressRetry((value) => value + 1);
                      }}
                      className="shrink-0 underline"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {addressLoading && (
                  <p className="py-3 text-[13px] text-[#777]">
                    Syncing saved addresses...
                  </p>
                )}

                {!addressLoading &&
                  !addressError &&
                  addresses.length === 0 && (
                  <p className="py-4 text-[14px] text-[#777]">
                    No address is saved yet
                  </p>
                )}

                <div className="space-y-3">
                  {addresses.map((address, index) => (
                    <article
                      key={address.id || `${getShopifyAddressKey(address)}-${index}`}
                      className="border border-[#e8e8e8] p-4"
                    >
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className="font-sans text-[12px] font-semibold uppercase tracking-[0.08em] text-[#111]">
                          {address.addressType === "Other"
                            ? address.otherLabel || "Other"
                            : address.addressType}
                        </span>
                        {address.isDefault && (
                          <span className="bg-[#efede8] px-2 py-0.5 font-sans text-[10px] uppercase tracking-[0.08em] text-[#666]">
                            Default for checkout
                          </span>
                        )}
                        {!address.id && (
                          <span className="font-sans text-[10px] uppercase tracking-[0.08em] text-[#888]">
                            Used at checkout
                          </span>
                        )}
                      </div>
                      <address className="mb-3 text-[13px] not-italic leading-6 text-[#444]">
                        {formatAddress(address).map((line, lineIndex) => (
                          <div key={`${lineIndex}-${line}`}>{line}</div>
                        ))}
                      </address>
                      <div className="flex flex-wrap gap-x-5 gap-y-2 font-sans text-[11px] uppercase tracking-[0.1em]">
                        {address.id && !address.isDefault && (
                          <button
                            type="button"
                            disabled={addressSaving}
                            onClick={() => handleSetDefaultAddress(address)}
                            className="text-[#555] underline disabled:opacity-50"
                          >
                            Use at checkout
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={addressSaving}
                          onClick={() => openAddressForm(address)}
                          className="text-[#555] underline disabled:opacity-50"
                        >
                          {address.id ? "Edit" : "Save to account"}
                        </button>
                        {address.id && (
                          <button
                            type="button"
                            disabled={
                              addressSaving ||
                              (address.isDefault &&
                                addresses.filter((saved) => saved.id).length < 2)
                            }
                            onClick={() => handleRemoveAddress(address)}
                            className="text-[#8b3c2c] underline disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      {address.id &&
                        address.isDefault &&
                        addresses.filter((saved) => saved.id).length < 2 && (
                          <p className="mt-2 text-[11px] text-[#888]">
                            Add another address before removing this default.
                          </p>
                        )}
                    </article>
                  ))}
                </div>

                {addressFormOpen && (
                  <form
                    onSubmit={handleSaveAddress}
                    className="mt-5 border border-[#d8d5cf] p-4 md:p-5"
                  >
                    <h3 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.12em] text-[#111]">
                      {editingAddressId ? "Edit Address" : "Add Address"}
                    </h3>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      <label className="block">
                        <span className={addressLabelClass}>Address Type</span>
                        <select
                          value={addressForm.addressType}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            if (
                              value === "Home" ||
                              value === "Work" ||
                              value === "Other"
                            ) {
                              setAddressForm((current) => ({
                                ...current,
                                addressType: value,
                              }));
                            }
                          }}
                          className={addressInputClass}
                        >
                          <option value="Home">Home</option>
                          <option value="Work">Work</option>
                          <option value="Other">Other</option>
                        </select>
                      </label>

                      {addressForm.addressType === "Other" && (
                        <label className="block">
                          <span className={addressLabelClass}>
                            Specify Address Label
                          </span>
                          <input
                            type="text"
                            required
                            value={addressForm.otherLabel}
                            onChange={(event) => {
                              const value = event.currentTarget.value;
                              setAddressForm((current) => ({
                                ...current,
                                otherLabel: value,
                              }));
                            }}
                            placeholder="e.g. Relative's address"
                            className={addressInputClass}
                          />
                        </label>
                      )}

                      <label className="block">
                        <span className={addressLabelClass}>
                          House / Apartment / Room Number
                        </span>
                        <input
                          type="text"
                          value={addressForm.houseNumber}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              houseNumber: value,
                            }));
                          }}
                          className={addressInputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={addressLabelClass}>Address Line 1</span>
                        <input
                          type="text"
                          required
                          value={addressForm.address1}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              address1: value,
                            }));
                          }}
                          className={addressInputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={addressLabelClass}>
                          Address Line 2
                        </span>
                        <input
                          type="text"
                          value={addressForm.address2}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              address2: value,
                            }));
                          }}
                          className={addressInputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={addressLabelClass}>
                          Nearby Landmark
                        </span>
                        <input
                          type="text"
                          value={addressForm.landmark}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              landmark: value,
                            }));
                          }}
                          className={addressInputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={addressLabelClass}>City</span>
                        <input
                          type="text"
                          required
                          value={addressForm.city}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              city: value,
                            }));
                          }}
                          className={addressInputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={addressLabelClass}>State</span>
                        <select
                          required
                          value={addressForm.state}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              state: value,
                            }));
                          }}
                          className={addressInputClass}
                        >
                          <option value="">Select a state</option>
                          {addressForm.state &&
                            !INDIAN_STATES.some(
                              ([code]) => code === addressForm.state,
                            ) && (
                              <option value={addressForm.state}>
                                {addressForm.state}
                              </option>
                            )}
                          {INDIAN_STATES.map(([code, name]) => (
                            <option key={code} value={code}>
                              {name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="block">
                        <span className={addressLabelClass}>PIN Code</span>
                        <input
                          type="text"
                          inputMode="numeric"
                          pattern="[0-9]{6}"
                          maxLength={6}
                          required
                          value={addressForm.zip}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              zip: value,
                            }));
                          }}
                          className={addressInputClass}
                        />
                      </label>
                      <label className="block">
                        <span className={addressLabelClass}>Phone Number</span>
                        <input
                          type="tel"
                          autoComplete="tel"
                          value={addressForm.phoneNumber}
                          onChange={(event) => {
                            const value = event.currentTarget.value;
                            setAddressForm((current) => ({
                              ...current,
                              phoneNumber: value,
                            }));
                          }}
                          className={addressInputClass}
                        />
                      </label>
                    </div>

                    <label className="mt-4 flex items-center gap-2 text-[12px] text-[#444]">
                      <input
                        type="checkbox"
                        checked={addressForm.isDefault}
                        disabled={
                          addresses.every((saved) => !saved.id) ||
                          (editingAddressId !== null &&
                            addresses.some(
                              (address) =>
                                address.id === editingAddressId &&
                                address.isDefault,
                            ))
                        }
                        onChange={(event) =>
                          setAddressForm((current) => ({
                            ...current,
                            isDefault: event.currentTarget.checked,
                          }))
                        }
                      />
                      Use as my default address at checkout
                    </label>

                    {addressFormError && (
                      <p role="alert" className="mt-3 text-[12px] text-[#8b3c2c]">
                        {addressFormError}
                      </p>
                    )}
                    <div className="mt-5 flex gap-3">
                      <button
                        type="submit"
                        disabled={addressSaving}
                        className="bg-[#111] px-5 py-2.5 font-sans text-[11px] uppercase tracking-[0.12em] text-white disabled:opacity-50"
                      >
                        {addressSaving ? "Saving..." : "Save Address"}
                      </button>
                      <button
                        type="button"
                        disabled={addressSaving}
                        onClick={() => {
                          setAddressFormOpen(false);
                          setAddressFormError(null);
                        }}
                        className="border border-[#d8d5cf] px-5 py-2.5 font-sans text-[11px] uppercase tracking-[0.12em] text-[#555] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                )}
              </div>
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
