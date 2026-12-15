import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  fetchCustomerRefunds,
  type CustomerRefund,
} from "../services/customer-orders.service";
import { getSession } from "../utils/auth";

const formatMoney = (amount: string, currencyCode: string) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currencyCode,
  }).format(Number(amount));

const formatRefundDate = (date: string) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

const RefundCard = ({ refund }: { refund: CustomerRefund }) => {
  const isPartialRefund =
    refund.order.financialStatus?.toUpperCase() === "PARTIALLY_REFUNDED";

  return (
    <article className="border border-[#e4e1db] bg-ivory">
      <header className="flex items-center justify-between gap-4 border-b border-[#e4e1db] px-5 py-3">
        <div className="flex min-w-0 items-center gap-4">
          <span className="font-sans text-[12px] font-semibold tracking-[0.04em] text-[#111]">
            {refund.order.name}
          </span>
          <span className="font-sans text-[11px] text-[#999]">
            {formatRefundDate(refund.createdAt ?? refund.order.processedAt)}
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full px-3 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.12em] ${
            isPartialRefund
              ? "bg-[#faf1dd] text-[#8a6a20]"
              : "bg-[#e0edf5] text-[#2a6a8a]"
          }`}
        >
          {isPartialRefund ? "Partially Refunded" : "Refunded"}
        </span>
      </header>

      <div className="flex items-center justify-between gap-4 px-5 py-3">
        <div className="min-w-0">
          <p className="font-sans text-[13px] text-[#111]">
            Refund for {refund.order.name}
          </p>
          {refund.returnName && (
            <p className="mt-0.5 font-sans text-[11px] text-[#999]">
              Return {refund.returnName}
            </p>
          )}
        </div>
        <span className="shrink-0 font-sans text-[12px] tabular-nums tracking-[0.02em] text-[#555]">
          {formatMoney(
            refund.totalRefunded.amount,
            refund.totalRefunded.currencyCode,
          )}
        </span>
      </div>
    </article>
  );
};

const RefundsPage = () => {
  const session = getSession();
  const isShopify = session?.provider === "shopify";
  const [refunds, setRefunds] = useState<CustomerRefund[]>([]);
  const [loading, setLoading] = useState(isShopify);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (!isShopify) return;

    const controller = new AbortController();
    fetchCustomerRefunds(controller.signal)
      .then(setRefunds)
      .catch((fetchError: unknown) => {
        if (controller.signal.aborted) return;
        setError(
          fetchError instanceof Error
            ? fetchError.message
            : "Unable to load your refunds.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [retry, isShopify]);

  return (
    <main className="min-h-[100svh] bg-ivory pb-16">
      <div className="h-14 md:h-16" />

      <header className="px-6 pb-6 pt-8 md:px-10 md:pb-6 md:pt-10">
        <h1 className="font-sans text-[13px] font-semibold uppercase tracking-[0.22em] text-[#111]">
          Refunds
        </h1>
      </header>

      {isShopify ? (
        loading ? (
          <section className="flex flex-col items-center justify-center px-6 pb-16 pt-10">
            <p className="font-sans text-[12px] text-[#999]">
              Loading your refunds...
            </p>
          </section>
        ) : error ? (
          <section className="flex flex-col items-center justify-center px-6 pb-16 pt-10">
            <p className="text-center font-sans text-[12px] text-[#999]">
              {error}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setError(null);
                setRetry((value) => value + 1);
              }}
              className="mt-4 font-sans text-[11px] uppercase tracking-[0.12em] text-[#111] underline"
            >
              Try again
            </button>
          </section>
        ) : refunds.length === 0 ? (
          <section className="flex flex-col items-center justify-center px-6 pb-16 pt-10">
            <h2 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.22em] text-[#111]">
              No refunds yet
            </h2>
            <p className="font-sans text-[12px] text-[#999]">
              Any refunds issued for your orders will appear here.
            </p>
          </section>
        ) : (
          <section className="mx-auto max-w-3xl space-y-4 px-6 md:px-10">
            {refunds.map((refund) => (
              <RefundCard key={refund.id} refund={refund} />
            ))}
          </section>
        )
      ) : (
        <section className="flex flex-col items-center justify-center px-6 pb-16 pt-10 text-center">
          <h2 className="mb-4 font-sans text-[13px] font-semibold uppercase tracking-[0.22em] text-[#111]">
            Sign in to see your refunds
          </h2>
          <p className="mb-6 font-sans text-[12px] text-[#999]">
            Your refunds will appear here once you sign in.
          </p>
          <Link
            to="/login"
            className="border-b border-[#65220e]/50 font-sans text-[11px] uppercase tracking-[0.18em] text-[#65220e] transition-colors duration-200 hover:border-[#65220e]"
          >
            Sign in
          </Link>
        </section>
      )}
    </main>
  );
};

export default RefundsPage;
