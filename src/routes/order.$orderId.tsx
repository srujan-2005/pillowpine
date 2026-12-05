import { createFileRoute, Link } from "@tanstack/react-router";

import { buttonClass } from "@/components/Button";
import { OfferRows, OrderItems } from "@/components/OrderLines";
import { formatINR } from "@/lib/format";
import { ordersStore } from "@/lib/orders";

export const Route = createFileRoute("/order/$orderId")({
  head: () => ({
    meta: [
      { title: "Order confirmed — Pillow & Pine" },
      { name: "description", content: "Your Pillow & Pine order confirmation." },
      { property: "og:title", content: "Order confirmed — Pillow & Pine" },
      { property: "og:description", content: "Your Pillow & Pine order confirmation." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { orderId } = Route.useParams();
  // Orders live in this browser only, so the page fills in once it is interactive.
  const order = ordersStore.use().find((o) => o.id === orderId);

  return (
    <div className="container-page mt-12 max-w-[860px]!">
      <div className="text-label text-muted">Order {orderId}</div>
      <h1 className="text-h1 mt-2">Order confirmed</h1>
      {order ? (
        <>
          <p className="mt-4 text-muted">Payment: {order.payment}</p>
          <div className="mt-8">
            <OrderItems items={order.items} />
          </div>
          <dl className="mt-4 space-y-3">
            <OfferRows offers={order.offers} />
            <div className="flex justify-between font-medium">
              <dt>Total</dt>
              <dd data-testid="order-total">{formatINR(order.total)}</dd>
            </div>
          </dl>
        </>
      ) : null}
      <Link
        to="/category/$category"
        params={{ category: "all" }}
        className={buttonClass("primary", "mt-10")}
      >
        Continue shopping
      </Link>
    </div>
  );
}
