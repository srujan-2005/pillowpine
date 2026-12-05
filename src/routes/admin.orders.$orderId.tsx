import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/Button";
import { INPUT, TEXT_LINK } from "@/components/Form";
import { OrderDetail } from "@/components/OrderDetail";
import { formatDate } from "@/lib/format";
import { privateHead } from "@/lib/head";
import { ORDER_STATUSES, ordersStore, withStatus, type Order, type OrderStatus } from "@/lib/orders";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/orders/$orderId")({
  head: () => privateHead("Admin order", "One order, with its status."),
  component: OrderPage,
});

function StatusForm({ order }: { order: Order }) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [updated, setUpdated] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        ordersStore.update((orders) => withStatus(orders, order.id, status));
        setUpdated(true);
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setUpdated(false), 2000);
      }}
    >
      <label className="block">
        <span className="text-label mb-2 block">Status</span>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
          className={cn(INPUT, "h-12 w-56")}
        >
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit">{updated ? "Updated" : "Update status"}</Button>
    </form>
  );
}

function OrderPage() {
  const { orderId } = Route.useParams();
  const order = ordersStore.use().find((o) => o.id === orderId);

  if (!order) {
    return (
      <div>
        <h1 className="text-h2">Order not found</h1>
        <Link to="/admin/orders" className={`mt-6 inline-block ${TEXT_LINK}`}>
          Orders
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-[860px]">
      <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
        <Link to="/admin/orders" className="transition-colors duration-150 hover:text-pine">
          Orders
        </Link>
        <span className="mx-2">/</span>
        <span>{order.id}</span>
      </nav>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-6">
        <div>
          <h1 className="text-h2">Order {order.id}</h1>
          <p className="mt-1 text-small text-muted">
            {formatDate(order.date)} · <span data-testid="current-status">{order.status}</span>
          </p>
        </div>
        <StatusForm key={order.id} order={order} />
      </div>
      <div className="mt-10">
        <OrderDetail order={order} showCustomer />
      </div>
    </div>
  );
}
