import { OfferRows, OrderItems } from "@/components/OrderLines";
import { formatINR } from "@/lib/format";
import { STATUS_LABEL, TIMELINE, timelineIndex, type Order } from "@/lib/orders";
import { METHOD_LABEL, paymentStatusLabel, usePayment } from "@/lib/payments";

/** Step names shown to the customer; a Cash on Delivery order is confirmed without being paid yet. */
const STEP_LABEL = ["Confirmed", "Processing", "Shipped", "Delivered"];

/** Confirmed → Processing → Shipped → Delivered; reached steps in pine, the rest in line. */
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
              <div className={`mt-3 text-small max-md:text-[13px] ${done ? "font-medium text-pine" : "text-muted"}`}>
                {STEP_LABEL[i] ?? STATUS_LABEL[step]}
              </div>
            </li>
          );
        })}
      </ol>
      {reached === -1 ? <p className="mt-4 text-small">{STATUS_LABEL[order.status]}</p> : null}
    </div>
  );
}

/** Items, offers, totals, delivery address and payment of a placed order. */
export function OrderDetail({ order, showCustomer = false }: { order: Order; showCustomer?: boolean }) {
  const payment = usePayment(order.id);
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
            <dt>Shipping</dt>
            <dd>{order.shipping === 0 ? "Free" : formatINR(order.shipping)}</dd>
          </div>
          <div className="flex justify-between border-t border-line pt-3 font-medium">
            <dt>Total</dt>
            <dd data-testid="detail-total">{formatINR(order.total)}</dd>
          </div>
        </dl>
      </div>

      <div className="grid grid-cols-1 gap-8 border-t border-line pt-8 md:grid-cols-2">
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
          <div className="text-label mb-2">Payment</div>
          <div className="text-small leading-relaxed">
            <div data-testid="payment-method">{payment?.method ? METHOD_LABEL[payment.method] : "Not chosen"}</div>
            <div data-testid="payment-status">{paymentStatusLabel(payment)}</div>
            {payment?.gatewayPaymentId ? <div className="text-muted">Payment ID: {payment.gatewayPaymentId}</div> : null}
          </div>
        </div>
      </div>
    </div>
  );
}
