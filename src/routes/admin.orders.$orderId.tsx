import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/Button";
import { ConfirmLink, INPUT, TEXT_LINK } from "@/components/Form";
import { OrderDetail } from "@/components/OrderDetail";
import { formatDate, formatDateTime, formatPaise } from "@/lib/format";
import { privateHead } from "@/lib/head";
import { nextStatuses, ordersStore, STATUS_LABEL, type Order, type OrderStatus } from "@/lib/orders";
import { eventsOf, paymentApi, paymentsStore, paymentStatusLabel, type PaymentEvent } from "@/lib/payments";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin/orders/$orderId")({
  head: () => privateHead("Admin order", "One order, with its status and payment."),
  component: OrderPage,
});

/** Moves the order one allowed step: paid → processing → shipped → delivered, or cancelled. */
function StatusForm({ order }: { order: Order }) {
  const options = nextStatuses(order.status);
  const [status, setStatus] = useState<OrderStatus | "">(options[0] ?? "");
  const [updated, setUpdated] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    },
    [],
  );

  if (options.length === 0) {
    return updated ? <p className="text-small">Updated</p> : null;
  }

  return (
    <form
      className="flex flex-wrap items-end gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (status === "") return;
        paymentApi.setStatus(order.id, status);
        setUpdated(true);
        if (timer.current !== null) window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setUpdated(false), 2000);
      }}
    >
      <label className="block">
        <span className="text-label mb-2 block">Move to</span>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as OrderStatus)}
          className={cn(INPUT, "h-12 max-md:h-12 w-56")}
        >
          {options.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
      </label>
      <Button type="submit">{updated ? "Updated" : "Update status"}</Button>
    </form>
  );
}

const EVENT_LABEL: Record<PaymentEvent["event"], string> = {
  created: "Created",
  attempted: "Attempted",
  captured: "Captured",
  failed: "Failed",
  refunded: "Refunded",
};

function eventDetails(e: PaymentEvent): string {
  return Object.entries(e.details)
    .filter(([, value]) => value !== "")
    .map(([key, value]) =>
      key === "amount" && typeof value === "number" ? formatPaise(value) : `${key.replace(/_/g, " ")}: ${value}`,
    )
    .join(" · ");
}

function OrderPage() {
  const { orderId } = Route.useParams();
  const order = ordersStore.use().find((o) => o.id === orderId);
  const { payments, events } = paymentsStore.use();
  const payment = payments.find((p) => p.orderId === orderId);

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

  const timeline = payment ? eventsOf(events, payment.id) : [];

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
            {formatDate(order.date)} · <span data-testid="current-status">{STATUS_LABEL[order.status]}</span>
          </p>
        </div>
        {/* A new status gets a fresh form, so its options are the next allowed steps. */}
        <StatusForm key={`${order.id}-${order.status}`} order={order} />
      </div>

      <div className="mt-10">
        <OrderDetail order={order} showCustomer />
      </div>

      <section className="mt-10 border-t border-line pt-8" aria-label="Payment timeline">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="text-h3">Payment timeline</h2>
          {payment?.status === "captured" ? (
            <ConfirmLink
              label="Refund"
              question={`Refund ${formatPaise(payment.amount)} for ${order.id}? Stock is restored.`}
              onConfirm={() => paymentApi.refund(order.id)}
              tone="error"
            />
          ) : null}
        </div>
        <p className="mt-1 text-small text-muted">
          {payment ? `${formatPaise(payment.amount)} · ${paymentStatusLabel(payment)}` : "No payment"}
          {payment ? ` · ${payment.gatewayOrderId}` : ""}
        </p>
        <ol className="mt-4 divide-y divide-line border-y border-line text-small">
          {timeline.map((e, i) => (
            <li key={i} className="grid grid-cols-[160px_110px_minmax(0,1fr)] gap-4 py-3 max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-4 max-md:gap-y-1" data-testid="payment-event">
              <span className="text-muted">{formatDateTime(e.createdAt)}</span>
              <span className="font-medium">{EVENT_LABEL[e.event]}</span>
              <span className="break-words text-muted max-md:col-span-2">{eventDetails(e)}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
