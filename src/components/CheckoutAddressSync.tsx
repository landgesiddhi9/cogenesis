import { useEffect } from "react";
import { getShopifyAccessToken } from "../utils/auth";
import { takePendingCheckoutAddressSync } from "../utils/checkoutAddressSync";
import { syncShopifyCustomerAddresses } from "../utils/shopifyAuth";

const CheckoutAddressSync = () => {
  useEffect(() => {
    let syncing = false;

    const syncAfterCheckout = async () => {
      if (syncing || !takePendingCheckoutAddressSync()) return;
      const accessToken = getShopifyAccessToken();
      if (!accessToken) return;

      syncing = true;
      try {
        const result = await syncShopifyCustomerAddresses(accessToken);
        if (result.errors.length > 0) {
          throw new Error(result.errors.join("; "));
        }
      } catch (error) {
        console.error("Unable to sync checkout addresses.", error);
        window.dispatchEvent(
          new CustomEvent("cart-toast", {
            detail: {
              message:
                "A checkout address could not be saved. You can retry from My Address.",
              type: "error",
            },
          }),
        );
      } finally {
        syncing = false;
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") void syncAfterCheckout();
    };

    window.addEventListener("pageshow", syncAfterCheckout);
    window.addEventListener("focus", syncAfterCheckout);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    void syncAfterCheckout();

    return () => {
      window.removeEventListener("pageshow", syncAfterCheckout);
      window.removeEventListener("focus", syncAfterCheckout);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return null;
};

export default CheckoutAddressSync;
