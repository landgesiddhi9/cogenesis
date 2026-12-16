import { clearSession, getShopifyIdToken } from "./auth";

export interface OpenIdConfiguration {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  end_session_endpoint: string;
  jwks_uri: string;
  code_challenge_methods_supported?: string[];
}

export interface CustomerAccountApiConfiguration {
  graphql_api: string;
  mcp_api?: string;
}

export interface ShopifyCustomerProfile {
  id?: string;
  firstName?: string | null;
  lastName?: string | null;
  emailAddress?: {
    emailAddress?: string | null;
  } | null;
  email?: string | null;
  displayName?: string | null;
  defaultAddress?: { id: string } | null;
  addresses?: {
    nodes: ShopifyCustomerAddress[];
  } | null;
  orders?: {
    nodes: Array<{
      shippingAddress?: ShopifyCustomerAddress | null;
      billingAddress?: ShopifyCustomerAddress | null;
    }>;
  } | null;
}

export interface ShopifyCustomerAddress {
  id?: string;
  company?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  address1?: string | null;
  address2?: string | null;
  city?: string | null;
  province?: string | null;
  zoneCode?: string | null;
  provinceCode?: string | null;
  countryCode?: string | null;
  country?: string | null;
  zip?: string | null;
  phoneNumber?: string | null;
  phone?: string | null;
}

export interface ShopifyCustomerAddressInput {
  firstName?: string;
  lastName?: string;
  company?: string;
  address1?: string;
  address2?: string;
  city?: string;
  zoneCode?: string;
  countryCode?: string;
  zip?: string;
  phoneNumber?: string;
}

interface CustomerAddressUserError {
  field?: string[] | null;
  message: string;
}

interface CustomerAddressMutationResult {
  customerAddress: ShopifyCustomerAddress | null;
  userErrors: CustomerAddressUserError[];
}

export interface ShopifyTokenResponse {
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
  token_type?: string;
  scope?: string;
}

interface PendingOAuthRequest {
  state: string;
  nonce: string;
  codeVerifier: string;
  redirectUri: string;
}

const OIDC_DISCOVERY_SUFFIX = "/.well-known/openid-configuration";
const CUSTOMER_API_DISCOVERY_SUFFIX = "/.well-known/customer-account-api";
const PENDING_OAUTH_KEY = "cogenesis_shopify_oauth_pending";
const PRODUCTION_ORIGIN = "https://cogenesis.in";

/**
 * The site address Shopify sends customers back to. Uses the address the
 * customer is on (so www.cogenesis.in, cogenesis.in and a Vercel preview each
 * come back to themselves and keep their sign-in session). Shopify only
 * accepts https addresses, so plain-http local dev falls back to production.
 * Every address used here must be listed in Shopify admin under
 * Customer Account API > Application setup (callback URIs and logout URLs).
 */
const getAuthOrigin = (): string => {
  const { origin, protocol } = window.location;
  return protocol === "https:" ? origin : PRODUCTION_ORIGIN;
};

export const getCustomerAuthRedirectUri = (): string =>
  `${getAuthOrigin()}/account/authorize`;

export const getPostLogoutRedirectUri = (): string => `${getAuthOrigin()}/`;

let openIdDiscoveryPromise: Promise<OpenIdConfiguration> | null = null;
let customerApiDiscoveryPromise: Promise<CustomerAccountApiConfiguration> | null = null;

const getShopDomain = (): string => {
  const domain =
    import.meta.env.VITE_SHOPIFY_STORE_DOMAIN?.trim() ||
    "co-genesis.myshopify.com";
  return domain.replace(/^https?:\/\//i, "").replace(/\/+$/, "");
};

const getClientId = (): string => {
  const clientId =
    import.meta.env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID?.trim();
  if (!clientId) {
    throw new Error(
      "Shopify Customer Accounts are not configured. Missing VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID.",
    );
  }
  return clientId;
};

export async function discoverOpenIdConfiguration(): Promise<OpenIdConfiguration> {
  if (openIdDiscoveryPromise) return openIdDiscoveryPromise;

  openIdDiscoveryPromise = fetch(
    `https://${getShopDomain()}${OIDC_DISCOVERY_SUFFIX}`,
    { headers: { Accept: "application/json" } },
  )
    .then(async (response) => {
      const text = await response.text();
      if (!response.ok || !text.trim()) {
        throw new Error(
          `Unable to discover Shopify authentication endpoints (HTTP ${response.status}).`,
        );
      }

      let configuration: OpenIdConfiguration;
      try {
        configuration = JSON.parse(text) as OpenIdConfiguration;
      } catch {
        throw new Error("Shopify returned invalid authentication discovery data.");
      }

      if (
        !configuration.authorization_endpoint ||
        !configuration.token_endpoint ||
        !configuration.end_session_endpoint ||
        !configuration.issuer ||
        !configuration.jwks_uri
      ) {
        throw new Error(
          "Shopify authentication discovery did not include all required endpoints.",
        );
      }
      return configuration;
    })
    .catch((error: unknown) => {
      openIdDiscoveryPromise = null;
      throw error;
    });

  return openIdDiscoveryPromise;
}

export async function discoverCustomerAccountApi(): Promise<CustomerAccountApiConfiguration> {
  if (customerApiDiscoveryPromise) return customerApiDiscoveryPromise;

  customerApiDiscoveryPromise = fetch(
    `https://${getShopDomain()}${CUSTOMER_API_DISCOVERY_SUFFIX}`,
    { headers: { Accept: "application/json" } },
  )
    .then(async (response) => {
      const text = await response.text();
      if (!response.ok || !text.trim()) {
        throw new Error(
          `Unable to discover the Shopify Customer Account API (HTTP ${response.status}).`,
        );
      }

      let configuration: CustomerAccountApiConfiguration;
      try {
        configuration = JSON.parse(text) as CustomerAccountApiConfiguration;
      } catch {
        throw new Error("Shopify returned invalid Customer Account API discovery data.");
      }
      if (!configuration.graphql_api) {
        throw new Error(
          "Shopify Customer Account API discovery did not include graphql_api.",
        );
      }
      return configuration;
    })
    .catch((error: unknown) => {
      customerApiDiscoveryPromise = null;
      throw error;
    });

  return customerApiDiscoveryPromise;
}

export function generateSecureRandom(length = 32): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return base64UrlEncode(bytes);
}

export function generateCodeVerifier(): string {
  return generateSecureRandom(64).slice(0, 128);
}

const base64UrlEncode = (bytes: Uint8Array): string => {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
};

export async function generateCodeChallenge(
  codeVerifier: string,
): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(codeVerifier),
  );
  return base64UrlEncode(new Uint8Array(digest));
}

export interface StartShopifyAuthOptions {
  /** Prefills the email on Shopify's sign-in page, so the customer only has to request the code. */
  loginHint?: string;
}

export async function startShopifyCustomerAuth(
  options: StartShopifyAuthOptions = {},
): Promise<void> {
  const configuration = await discoverOpenIdConfiguration();
  if (
    !configuration.code_challenge_methods_supported?.includes("S256")
  ) {
    throw new Error("Shopify authentication does not support PKCE S256.");
  }

  const state = generateSecureRandom();
  const nonce = generateSecureRandom();
  const codeVerifier = generateCodeVerifier();
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  const redirectUri = getCustomerAuthRedirectUri();
  const pending: PendingOAuthRequest = {
    state,
    nonce,
    codeVerifier,
    redirectUri,
  };
  sessionStorage.setItem(PENDING_OAUTH_KEY, JSON.stringify(pending));

  const parameters = new URLSearchParams({
    client_id: getClientId(),
    response_type: "code",
    scope: "openid email customer-account-api:full",
    redirect_uri: redirectUri,
    state,
    nonce,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });
  const loginHint = options.loginHint?.trim();
  if (loginHint) parameters.set("login_hint", loginHint);

  window.location.assign(
    `${configuration.authorization_endpoint}?${parameters.toString()}`,
  );
}

const readPendingOAuthRequest = (): PendingOAuthRequest => {
  const raw = sessionStorage.getItem(PENDING_OAUTH_KEY);
  if (!raw) {
    throw new Error(
      "The login session has expired or was opened in a different browser tab.",
    );
  }

  try {
    return JSON.parse(raw) as PendingOAuthRequest;
  } catch {
    throw new Error("The login session contains invalid temporary data.");
  }
};

/** Reads the claims of a JWT without verifying its signature. */
const decodeJwtClaims = (token: string): Record<string, unknown> | null => {
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const json = new TextDecoder().decode(
      Uint8Array.from(atob(padded), (c) => c.charCodeAt(0)),
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
};

export async function exchangeAuthorizationCode(
  code: string,
  state: string,
): Promise<ShopifyTokenResponse> {
  const pending = readPendingOAuthRequest();
  if (state !== pending.state) {
    throw new Error("Login validation failed: OAuth state did not match.");
  }

  const configuration = await discoverOpenIdConfiguration();
  const body = new URLSearchParams({
    grant_type: "authorization_code",
    code,
    redirect_uri: pending.redirectUri,
    client_id: getClientId(),
    code_verifier: pending.codeVerifier,
  });

  const response = await fetch(configuration.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: body.toString(),
  });
  const text = await response.text();

  if (!response.ok || !text.trim()) {
    let description = "";
    try {
      const payload = JSON.parse(text) as { error_description?: string; error?: string };
      description = payload.error_description || payload.error || "";
    } catch {
      // Use the HTTP status below when Shopify returned a non-JSON error.
    }
    throw new Error(
      description ||
        `Shopify could not complete login (HTTP ${response.status}). The authorization code may have expired.`,
    );
  }

  let tokens: ShopifyTokenResponse;
  try {
    tokens = JSON.parse(text) as ShopifyTokenResponse;
  } catch {
    throw new Error("Shopify returned an invalid token response.");
  }
  if (!tokens.access_token) {
    throw new Error("Shopify did not return an access token.");
  }
  // The ID token must carry the nonce this sign-in started with, so a token
  // issued for another sign-in can't be replayed here.
  if (tokens.id_token) {
    const claims = decodeJwtClaims(tokens.id_token);
    if (!claims || claims.nonce !== pending.nonce) {
      throw new Error("Login validation failed: ID token nonce did not match.");
    }
  }
  return tokens;
}

export async function fetchShopifyCustomerProfile(
  accessToken: string,
  includeAddresses = false,
): Promise<ShopifyCustomerProfile> {
  const configuration = await discoverCustomerAccountApi();
  const addressesQuery = includeAddresses
    ? `
        addresses(first: 100) {
          nodes {
            id
            firstName
            lastName
            address1
            address2
            city
            company
            province
            zoneCode
            countryCode
            country
            zip
            phoneNumber
          }
        }
        defaultAddress {
          id
        }
        orders(first: 10, sortKey: PROCESSED_AT, reverse: true) {
          nodes {
            shippingAddress {
              firstName
              lastName
              address1
              address2
              city
              company
              province
              zoneCode
              countryCode
              country
              zip
              phoneNumber
            }
            billingAddress {
              firstName
              lastName
              address1
              address2
              city
              company
              province
              zoneCode
              countryCode
              country
              zip
              phoneNumber
            }
          }
        }
      `
    : "";
  const query = `
    query CurrentCustomer {
      customer {
        id
        firstName
        lastName
        emailAddress {
          emailAddress
        }
        ${addressesQuery}
      }
    }
  `;

  const response = await fetch(configuration.graphql_api, {
    method: "POST",
    headers: {
       Authorization: accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });
  const text = await response.text();

  if (!response.ok || !text.trim()) {
    throw new Error(
      `Unable to retrieve your Shopify customer profile (HTTP ${response.status}).`,
    );
  }

  let payload: {
    data?: { customer?: ShopifyCustomerProfile | null };
    errors?: Array<{ message: string }>;
  };
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error("Shopify returned an invalid customer profile response.");
  }
  if (payload.errors?.length) {
    throw new Error(
      payload.errors.map((error) => error.message).join("; "),
    );
  }
  if (!payload.data?.customer) {
    throw new Error(
      "Shopify could not verify the authenticated customer profile.",
    );
  }
  return payload.data.customer;
}

const CUSTOMER_ADDRESS_FIELDS = `
  id
  firstName
  lastName
  company
  address1
  address2
  city
  province
  zoneCode
  countryCode
  country
  zip
  phoneNumber
`;

const CUSTOMER_ADDRESS_CREATE_MUTATION = `
  mutation CustomerAddressCreate(
    $address: CustomerAddressInput!
    $defaultAddress: Boolean
  ) {
    customerAddressCreate(address: $address, defaultAddress: $defaultAddress) {
      customerAddress {
        ${CUSTOMER_ADDRESS_FIELDS}
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CUSTOMER_ADDRESS_UPDATE_MUTATION = `
  mutation CustomerAddressUpdate(
    $addressId: ID!
    $address: CustomerAddressInput
    $defaultAddress: Boolean
  ) {
    customerAddressUpdate(
      addressId: $addressId
      address: $address
      defaultAddress: $defaultAddress
    ) {
      customerAddress {
        ${CUSTOMER_ADDRESS_FIELDS}
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const CUSTOMER_ADDRESS_DELETE_MUTATION = `
  mutation CustomerAddressDelete($addressId: ID!) {
    customerAddressDelete(addressId: $addressId) {
      deletedAddressId
      userErrors {
        field
        message
      }
    }
  }
`;

interface CustomerApiPayload<T> {
  data?: T;
  errors?: Array<{ message: string }>;
}

const customerApiMutation = async <T>(
  accessToken: string,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> => {
  const { graphql_api: endpoint } = await discoverCustomerAccountApi();
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: accessToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  const text = await response.text();

  if (!response.ok || !text.trim()) {
    throw new Error(
      `Unable to update your Shopify addresses (HTTP ${response.status}).`,
    );
  }

  let payload: CustomerApiPayload<T>;
  try {
    payload = JSON.parse(text) as CustomerApiPayload<T>;
  } catch {
    throw new Error("Shopify returned an invalid address response.");
  }
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("; "));
  }
  if (!payload.data) {
    throw new Error("Shopify did not return an address update result.");
  }
  return payload.data;
};

const throwAddressUserErrors = (errors: CustomerAddressUserError[]) => {
  if (errors.length > 0) {
    throw new Error(errors.map((error) => error.message).join("; "));
  }
};

export async function createShopifyCustomerAddress(
  accessToken: string,
  address: ShopifyCustomerAddressInput,
  defaultAddress = false,
): Promise<ShopifyCustomerAddress> {
  const data = await customerApiMutation<{
    customerAddressCreate: CustomerAddressMutationResult;
  }>(accessToken, CUSTOMER_ADDRESS_CREATE_MUTATION, {
    address,
    defaultAddress,
  });
  const result = data.customerAddressCreate;
  throwAddressUserErrors(result.userErrors);
  if (!result.customerAddress) {
    throw new Error("Shopify did not save the new address.");
  }
  return result.customerAddress;
}

export async function updateShopifyCustomerAddress(
  accessToken: string,
  addressId: string,
  address?: ShopifyCustomerAddressInput,
  defaultAddress?: boolean,
): Promise<ShopifyCustomerAddress> {
  const data = await customerApiMutation<{
    customerAddressUpdate: CustomerAddressMutationResult;
  }>(accessToken, CUSTOMER_ADDRESS_UPDATE_MUTATION, {
    addressId,
    address,
    defaultAddress,
  });
  const result = data.customerAddressUpdate;
  throwAddressUserErrors(result.userErrors);
  if (!result.customerAddress) {
    throw new Error("Shopify did not update the address.");
  }
  return result.customerAddress;
}

export async function deleteShopifyCustomerAddress(
  accessToken: string,
  addressId: string,
): Promise<void> {
  const data = await customerApiMutation<{
    customerAddressDelete: {
      deletedAddressId: string | null;
      userErrors: CustomerAddressUserError[];
    };
  }>(accessToken, CUSTOMER_ADDRESS_DELETE_MUTATION, { addressId });
  const result = data.customerAddressDelete;
  throwAddressUserErrors(result.userErrors);
  if (result.deletedAddressId !== addressId) {
    throw new Error("Shopify did not remove the address.");
  }
}

export const getShopifyAddressKey = (address: ShopifyCustomerAddress) =>
  [
    address.firstName,
    address.lastName,
    address.address1,
    address.address2,
    address.city,
    address.zoneCode || address.provinceCode || address.province,
    address.countryCode || address.country,
    address.zip,
  ]
    .map((part) => part?.trim().toLowerCase() ?? "")
    .join("|");

interface ShopifyCustomerAddressSyncResult {
  addresses: ShopifyCustomerAddress[];
  defaultAddressId: string | null;
  errors: string[];
}

let customerAddressSyncRequest: {
  accessToken: string;
  promise: Promise<ShopifyCustomerAddressSyncResult>;
} | null = null;

const toShopifyCustomerAddressInput = (
  address: ShopifyCustomerAddress,
): ShopifyCustomerAddressInput => {
  const input: ShopifyCustomerAddressInput = {};
  const fields: Array<keyof ShopifyCustomerAddressInput> = [
    "firstName",
    "lastName",
    "company",
    "address1",
    "address2",
    "city",
    "countryCode",
    "zip",
    "phoneNumber",
  ];

  for (const field of fields) {
    const value = address[field];
    if (typeof value === "string" && value.trim()) {
      input[field] = value.trim();
    }
  }
  const zoneCode = address.zoneCode || address.provinceCode || address.province;
  if (zoneCode?.trim()) input.zoneCode = zoneCode.trim();
  return input;
};

export async function syncShopifyCustomerAddresses(
  accessToken: string,
): Promise<ShopifyCustomerAddressSyncResult> {
  if (customerAddressSyncRequest?.accessToken === accessToken) {
    return customerAddressSyncRequest.promise;
  }

  const promise = loadAndSyncShopifyCustomerAddresses(accessToken);
  customerAddressSyncRequest = { accessToken, promise };
  try {
    return await promise;
  } finally {
    if (customerAddressSyncRequest?.promise === promise) {
      customerAddressSyncRequest = null;
    }
  }
}

const loadAndSyncShopifyCustomerAddresses = async (
  accessToken: string,
): Promise<ShopifyCustomerAddressSyncResult> => {
  const profile = await fetchShopifyCustomerProfile(accessToken, true);
  const addresses = [...(profile.addresses?.nodes ?? [])];
  const knownAddressKeys = new Set(addresses.map(getShopifyAddressKey));
  const errors: string[] = [];
  const checkoutAddresses =
    profile.orders?.nodes
      .map((order) => order.shippingAddress)
      .filter(
        (address): address is ShopifyCustomerAddress =>
          address !== null && address !== undefined,
      ) ?? [];

  for (const address of checkoutAddresses) {
    const key = getShopifyAddressKey(address);
    if (
      ![address.address1, address.address2, address.city, address.zip].some(
        (part) => part?.trim(),
      ) ||
      knownAddressKeys.has(key)
    ) {
      continue;
    }

    try {
      const savedAddress = await createShopifyCustomerAddress(
        accessToken,
        toShopifyCustomerAddressInput(address),
        addresses.length === 0,
      );
      addresses.push(savedAddress);
      knownAddressKeys.add(getShopifyAddressKey(savedAddress));
    } catch (error) {
      addresses.push(address);
      knownAddressKeys.add(key);
      errors.push(
        error instanceof Error
          ? error.message
          : "A checkout address could not be saved to your account.",
      );
    }
  }

  return {
    addresses,
    defaultAddressId:
      profile.defaultAddress?.id ??
      addresses.find((address) => address.id)?.id ??
      null,
    errors,
  };
};

// Name typed on our "Create account" form, applied to the Shopify account once
// the customer has verified their email with Shopify's one-time code.
const PENDING_PROFILE_KEY = "cogenesis_pending_profile";

interface PendingProfile {
  email: string;
  firstName: string;
  lastName: string;
}

export function savePendingProfile(profile: PendingProfile): void {
  sessionStorage.setItem(PENDING_PROFILE_KEY, JSON.stringify(profile));
}

export function clearPendingProfile(): void {
  sessionStorage.removeItem(PENDING_PROFILE_KEY);
}

const CUSTOMER_UPDATE_MUTATION = `
  mutation CustomerUpdate($input: CustomerUpdateInput!) {
    customerUpdate(input: $input) {
      customer { firstName lastName }
      userErrors { field message }
    }
  }
`;

/**
 * If this sign-in started from our "Create account" form, save the name the
 * customer entered to their Shopify account. Only fills names Shopify doesn't
 * already have, and only for the email they signed up with. Never blocks sign-in.
 */
async function applyPendingProfile(
  accessToken: string,
  profile: ShopifyCustomerProfile,
): Promise<ShopifyCustomerProfile> {
  const raw = sessionStorage.getItem(PENDING_PROFILE_KEY);
  sessionStorage.removeItem(PENDING_PROFILE_KEY);
  if (!raw) return profile;

  try {
    const pending = JSON.parse(raw) as PendingProfile;
    const signedInEmail = (
      profile.emailAddress?.emailAddress || profile.email || ""
    ).trim().toLowerCase();
    if (!signedInEmail || signedInEmail !== pending.email.trim().toLowerCase()) {
      return profile;
    }

    const input: { firstName?: string; lastName?: string } = {};
    if (!profile.firstName?.trim() && pending.firstName.trim()) {
      input.firstName = pending.firstName.trim();
    }
    if (!profile.lastName?.trim() && pending.lastName.trim()) {
      input.lastName = pending.lastName.trim();
    }
    if (!input.firstName && !input.lastName) return profile;

    const data = await customerApiMutation<{
      customerUpdate: {
        customer: { firstName?: string | null; lastName?: string | null } | null;
        userErrors: Array<{ message: string }>;
      };
    }>(accessToken, CUSTOMER_UPDATE_MUTATION, { input });
    if (data.customerUpdate.userErrors.length) {
      console.warn("[login] Could not save name:", data.customerUpdate.userErrors);
      return profile;
    }
    return {
      ...profile,
      firstName: data.customerUpdate.customer?.firstName ?? profile.firstName,
      lastName: data.customerUpdate.customer?.lastName ?? profile.lastName,
    };
  } catch (error) {
    console.warn("[login] Could not save name:", error);
    return profile;
  }
}

export async function handleShopifyOAuthCallback(
  search: string,
): Promise<{ profile: ShopifyCustomerProfile; tokens: ShopifyTokenResponse }> {
  const parameters = new URLSearchParams(search);
  const oauthError = parameters.get("error");
  if (oauthError) {
    const description =
      parameters.get("error_description") ||
      "Shopify authentication was cancelled or failed.";
    throw new Error(description);
  }

  const code = parameters.get("code");
  const state = parameters.get("state");
  if (!code || !state) {
    throw new Error(
      "The login callback is missing the authorization code or state.",
    );
  }

  const tokens = await exchangeAuthorizationCode(code, state);
  const fetchedProfile = await fetchShopifyCustomerProfile(tokens.access_token);
  const profile = await applyPendingProfile(tokens.access_token, fetchedProfile);
  sessionStorage.removeItem(PENDING_OAUTH_KEY);
  return { profile, tokens };
}

export async function logoutFromShopify(): Promise<void> {
  const idToken = getShopifyIdToken();
  const configuration = await discoverOpenIdConfiguration();
  const parameters = new URLSearchParams({
    post_logout_redirect_uri: getPostLogoutRedirectUri(),
  });
  if (idToken) parameters.set("id_token_hint", idToken);
  const logoutUrl = `${configuration.end_session_endpoint}?${parameters.toString()}`;
  clearSession();
  window.location.assign(logoutUrl);
}
