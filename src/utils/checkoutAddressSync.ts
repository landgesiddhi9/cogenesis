import { getShopifyAccessToken } from "./auth";

const CHECKOUT_ADDRESS_SYNC_KEY = "cogenesis_checkout_address_sync_pending";

export const markCheckoutAddressSyncPending = () => {
  if (!getShopifyAccessToken()) return;
  try {
    sessionStorage.setItem(CHECKOUT_ADDRESS_SYNC_KEY, "true");
  } catch (error) {
    console.error("Unable to schedule checkout address sync.", error);
  }
};

export const takePendingCheckoutAddressSync = () => {
  try {
    const pending = sessionStorage.getItem(CHECKOUT_ADDRESS_SYNC_KEY) === "true";
    if (pending) sessionStorage.removeItem(CHECKOUT_ADDRESS_SYNC_KEY);
    return pending;
  } catch (error) {
    console.error("Unable to read checkout address sync state.", error);
    return false;
  }
};
