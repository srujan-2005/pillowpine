import { createFileRoute, Link } from "@tanstack/react-router";

import { TEXT_LINK } from "@/components/Form";
import { OrderDetail, StatusTimeline } from "@/components/OrderDetail";
import { useSession } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { privateHead } from "@/lib/head";
import { ordersOf, ordersStore } from "@/lib/orders";

export const Route = createFileRoute("/account/orders/$orderId")({
  head: () => privateHead("Order", "Your Pillow & Pine order."),
  component: OrderPage,
});

function OrderPage() {
  const { orderId } = Route.useParams();
  const session = useSession();
  // Only this customer's own orders; the status follows the admin's changes as they happen.
  const order = ordersOf(ordersStore.use(), session?.email ?? "").find((o) => o.id === orderId);

  if (!order) {
    return (
      <div>
        <h1 className="text-h2">Order not found</h1>
        <Link to="/account/orders" className={`mt-6 inline-block ${TEXT_LINK}`}>
          Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[860px]">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link to="/account/orders" className="transition-colors duration-150 hover:text-pine">
          Orders
        </Link>
        <span className="mx-2">/</span>
        <span>{order.id}</span>
      </nav>
      <h1 className="text-h2 mt-4">Order {order.id}</h1>
      <p className="mt-1 text-small text-muted">{formatDate(order.date)}</p>
      <div className="mt-8">
        <StatusTimeline order={order} />
      </div>
      <div className="mt-10">
        <OrderDetail order={order} />
      </div>
    </div>
  );
}
