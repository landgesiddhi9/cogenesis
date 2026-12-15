export interface PendingDirectCheckout {
  productHandle: string;
  variantId: string;
  quantity: number;
  createdAt: number;
}

const PENDING_DIRECT_CHECKOUT_KEY = "cogenesis_pending_direct_checkout";
const PENDING_DIRECT_CHECKOUT_MAX_AGE = 30 * 60 * 1000;

export const savePendingDirectCheckout = (
  intent: Omit<PendingDirectCheckout, "createdAt">,
): void => {
  try {
    sessionStorage.setItem(
      PENDING_DIRECT_CHECKOUT_KEY,
      JSON.stringify({ ...intent, createdAt: Date.now() }),
    );
  } catch (error) {
    console.error("Unable to preserve direct checkout before sign-in.", error);
    throw new Error(
      "Your checkout could not be saved before sign-in. Please try again.",
      { cause: error },
    );
  }
};

export const readPendingDirectCheckout = (): PendingDirectCheckout | null => {
  let saved: string | null;
  try {
    saved = sessionStorage.getItem(PENDING_DIRECT_CHECKOUT_KEY);
  } catch (error) {
    console.error("Unable to read the pending direct checkout.", error);
    return null;
  }
  if (!saved) return null;

  try {
    const parsed: unknown = JSON.parse(saved);
    if (
      !parsed ||
      typeof parsed !== "object" ||
      !("productHandle" in parsed) ||
      typeof parsed.productHandle !== "string" ||
      !parsed.productHandle.trim() ||
      !("variantId" in parsed) ||
      typeof parsed.variantId !== "string" ||
      !parsed.variantId.trim() ||
      !("quantity" in parsed) ||
      typeof parsed.quantity !== "number" ||
      !Number.isInteger(parsed.quantity) ||
      parsed.quantity < 1 ||
      !("createdAt" in parsed) ||
      typeof parsed.createdAt !== "number" ||
      parsed.createdAt > Date.now() ||
      Date.now() - parsed.createdAt > PENDING_DIRECT_CHECKOUT_MAX_AGE
    ) {
      throw new Error("Pending direct checkout data is invalid or expired.");
    }
    return parsed as PendingDirectCheckout;
  } catch (error) {
    console.error("Discarding invalid pending direct checkout data.", error);
    clearPendingDirectCheckout();
    return null;
  }
};

export const clearPendingDirectCheckout = (): void => {
  try {
    sessionStorage.removeItem(PENDING_DIRECT_CHECKOUT_KEY);
  } catch (error) {
    console.error("Unable to clear the pending direct checkout.", error);
  }
};
