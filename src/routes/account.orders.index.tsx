import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { useSession } from "@/lib/auth";
import { TableScroll } from "@/components/TableScroll";
import { formatDate, formatINR } from "@/lib/format";
import { privateHead } from "@/lib/head";
import { itemCount, ordersOf, ordersStore, STATUS_LABEL } from "@/lib/orders";

export const Route = createFileRoute("/account/orders/")({
  head: () => privateHead("Orders", "Your Pillow & Pine orders."),
  component: OrdersPage,
});

function OrdersPage() {
  const session = useSession();
  const navigate = useNavigate();
  const orders = ordersOf(ordersStore.use(), session?.email ?? "");

  return (
    <div>
      <h1 className="text-h2">Orders</h1>
      {orders.length === 0 ? (
        <p className="mt-8 text-muted">No orders yet.</p>
      ) : (
        <TableScroll className="mt-8" minWidth={480}>
        <table className="w-full border-collapse text-left text-small">
          <thead>
            <tr className="border-b border-line">
              <th className="text-label py-3 pr-4">Order number</th>
              <th className="text-label py-3 pr-4">Date</th>
              <th className="text-label py-3 pr-4">Items</th>
              <th className="text-label py-3 pr-4 text-right">Total</th>
              <th className="text-label py-3 pl-4">Status</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr
                key={o.id}
                data-testid="order-row"
                onClick={() => void navigate({ to: "/account/orders/$orderId", params: { orderId: o.id } })}
                className="cursor-pointer border-b border-line transition-colors duration-150 hover:bg-tile"
              >
                <td className="py-3 pr-4">
                  <Link
                    to="/account/orders/$orderId"
                    params={{ orderId: o.id }}
                    className="font-medium transition-colors duration-150 hover:text-pine"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {o.id}
                  </Link>
                </td>
                <td className="py-3 pr-4">{formatDate(o.date)}</td>
                <td className="py-3 pr-4">{itemCount(o)}</td>
                <td className="py-3 pr-4 text-right">{formatINR(o.total)}</td>
                <td className="py-3 pl-4">{STATUS_LABEL[o.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
      )}
    </div>
  );
}
