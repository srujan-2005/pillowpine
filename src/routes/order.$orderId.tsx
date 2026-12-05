import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import { buttonClass } from "@/components/Button";
import { OfferRows, OrderItems } from "@/components/OrderLines";
import { PaymentModal } from "@/components/PaymentModal";
import { useSession } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/format";
import { ordersStore } from "@/lib/orders";
import { deliveryWindow, METHOD_LABEL, orderView, paymentApi, usePayment, type OrderView } from "@/lib/payments";

export const Route = createFileRoute("/order/$orderId")({
  head: () => ({
    meta: [
      { title: "Your order — Pillow & Pine" },
      { name: "description", content: "The status of your Pillow & Pine order and its payment." },
      { property: "og:title", content: "Your order — Pillow & Pine" },
      { property: "og:description", content: "The status of your Pillow & Pine order and its payment." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

const HEADLINE: Record<OrderView, string> = {
  confirmed: "Order confirmed",
  confirming: "Confirming your payment…",
  failed: "Payment failed",
  unpaid: "Payment not completed",
  cancelled: "Order cancelled",
  refunded: "Order refunded",
};

const POLL_MS = 3000;

function OrderPage() {
  const { orderId } = Route.useParams();
  const hydrated = useHydrated();
  const session = useSession();
  // Orders live in this browser only, so the page fills in once it is interactive.
  const found = ordersStore.use().find((o) => o.id === orderId);
  // An order placed from an account shows only to that customer (and the admin).
  const order =
    found && (found.customerEmail === null || found.customerEmail === session?.email || session?.role === "admin")
      ? found
      : undefined;
  const payment = usePayment(orderId);
  const view = order ? orderView(order, payment) : null;
  const [retrying, setRetrying] = useState(false);

  // While the gateway has not confirmed the payment, ask again every 3 seconds.
  useEffect(() => {
    if (view !== "confirming") return;
    const timer = window.setInterval(() => paymentApi.poll(), POLL_MS);
    return () => window.clearInterval(timer);
  }, [view]);

  if (!order || !view) {
    return (
      <div className="container-page mt-12 max-w-[860px]!">
        <div className="text-label text-muted">Order {orderId}</div>
        {hydrated ? <h1 className="text-h1 mt-2">Order not found</h1> : <div className="min-h-64" />}
      </div>
    );
  }

  const [from, to] = deliveryWindow(order.date);
  const canRetry = (view === "failed" || view === "unpaid") && payment;

  return (
    <div className="container-page mt-12 max-w-[860px]! max-md:mt-6">
      <div className="text-label text-muted">Order {orderId}</div>
      <h1 className="text-h1 mt-2" data-testid="order-headline">
        {HEADLINE[view]}
      </h1>

      {view === "confirming" ? (
        <p className="mt-4 text-muted" role="status">
          Your bank has not confirmed the payment yet. This page checks again every few seconds.
        </p>
      ) : null}
      {view === "failed" && payment?.failureReason ? (
        <p className="mt-4 text-error" data-testid="order-failure-reason">
          {payment.failureReason}
        </p>
      ) : null}
      {canRetry ? (
        <button type="button" className={buttonClass("primary", "mt-6")} onClick={() => setRetrying(true)}>
          Retry payment
        </button>
      ) : null}

      <div className="mt-8">
        <OrderItems items={order.items} />
      </div>
      <dl className="mt-4 space-y-3">
        <OfferRows offers={order.offers} />
        <div className="flex justify-between">
          <dt>Shipping</dt>
          <dd>{order.shipping === 0 ? "Free" : formatINR(order.shipping)}</dd>
        </div>
        <div className="flex justify-between font-medium">
          <dt>Total</dt>
          <dd data-testid="order-total">{formatINR(order.total)}</dd>
        </div>
      </dl>

      <dl className="mt-8 grid grid-cols-1 gap-6 border-t border-line pt-8 text-small md:grid-cols-3">
        <div>
          <dt className="text-label mb-2">Payment method</dt>
          <dd data-testid="order-method">{payment?.method ? METHOD_LABEL[payment.method] : "Not chosen"}</dd>
        </div>
        <div>
          <dt className="text-label mb-2">Payment ID</dt>
          <dd className="break-all" data-testid="order-payment-id">
            {payment?.gatewayPaymentId ?? (payment?.method === "cod" ? "Pay on delivery" : "—")}
          </dd>
        </div>
        {view === "confirmed" ? (
          <div>
            <dt className="text-label mb-2">Estimated delivery</dt>
            <dd>
              {formatDate(from)} to {formatDate(to)}
            </dd>
          </div>
        ) : null}
      </dl>

      <Link to="/category/$category" params={{ category: "all" }} className={buttonClass("outline", "mt-10")}>
        Continue shopping
      </Link>

      {retrying && payment ? (
        <PaymentModal
          orderId={order.id}
          gatewayOrderId={payment.gatewayOrderId}
          amount={payment.amount}
          onClose={() => setRetrying(false)}
          onDone={() => setRetrying(false)}
        />
      ) : null}
    </div>
  );
}
