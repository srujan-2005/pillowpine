import { OfferRows, OrderItems } from "@/components/OrderLines";
import { formatINR } from "@/lib/format";
import { TIMELINE, timelineIndex, type Order } from "@/lib/orders";

/** Placed → Confirmed → Out for delivery → Delivered; reached steps in pine, the rest in line. */
export function StatusTimeline({ order }: { order: Order }) {
  const reached = timelineIndex(order.status);
  return (
    <div>
      <ol className="grid grid-cols-4 gap-2" aria-label="Order status">
        {TIMELINE.map((step, i) => {
          const done = i <= reached;
          return (
            <li
              key={step}
              data-testid="timeline-step"
              data-done={done ? "yes" : "no"}
              aria-current={i === reached ? "step" : undefined}
            >
              <div className={`h-[2px] ${done ? "bg-pine" : "bg-line"}`} />
              <div className={`mt-3 text-small ${done ? "font-medium text-pine" : "text-muted"}`}>
                {step}
              </div>
            </li>
          );
        })}
      </ol>
      {order.status === "Cancelled" ? <p className="mt-4 text-small">Cancelled</p> : null}
    </div>
  );
}

/** Items, offers, totals, delivery address and payment of a placed order. */
export function OrderDetail({ order, showCustomer = false }: { order: Order; showCustomer?: boolean }) {
  return (
    <div className="space-y-8">
      <div>
        <OrderItems items={order.items} detailed />
        <dl className="mt-4 space-y-3">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatINR(order.subtotal)}</dd>
          </div>
          <OfferRows offers={order.offers} />
          <div className="flex justify-between">
            <dt>Delivery</dt>
            <dd>Free</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 font-medium">
            <dt>Total</dt>
            <dd data-testid="detail-total">{formatINR(order.total)}</dd>
          </div>
        </dl>
      </div>

      <div className="grid grid-cols-1 gap-8 border-t border-line pt-8 sm:grid-cols-2">
        {showCustomer ? (
          <div>
            <div className="text-label mb-2">Customer</div>
            <div className="text-small leading-relaxed">
              <div>{order.customer.name}</div>
              <div>{order.customer.phone}</div>
              <div>{order.customer.email}</div>
              <div className="text-muted">{order.customerEmail ? "Customer account" : "Guest"}</div>
            </div>
          </div>
        ) : null}
        <div>
          <div className="text-label mb-2">Delivery address</div>
          <div className="text-small leading-relaxed">
            {showCustomer ? null : <div>{order.customer.name}</div>}
            <div>{order.address.line}</div>
            <div>
              {order.address.city} {order.address.pincode}
            </div>
          </div>
        </div>
        <div>
          <div className="text-label mb-2">Payment method</div>
          <div className="text-small">{order.payment}</div>
        </div>
      </div>
    </div>
  );
}
