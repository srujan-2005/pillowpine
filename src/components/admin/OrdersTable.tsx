import { Link, useNavigate } from "@tanstack/react-router";

import { formatDate, formatINR } from "@/lib/format";
import { itemCount, type Order } from "@/lib/orders";

/** Admin order rows; the whole row opens the order. */
export function OrdersTable({ orders }: { orders: Order[] }) {
  const navigate = useNavigate();
  return (
    <table className="w-full border-collapse text-left text-small">
      <thead>
        <tr className="border-b border-line">
          <th className="text-label py-3 pr-4">Order ID</th>
          <th className="text-label py-3 pr-4">Date</th>
          <th className="text-label py-3 pr-4">Customer</th>
          <th className="text-label py-3 pr-4">Items</th>
          <th className="text-label py-3 pr-4 text-right">Total</th>
          <th className="text-label py-3 pl-4">Payment</th>
          <th className="text-label py-3 pl-4">Status</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => (
          <tr
            key={o.id}
            data-testid="admin-order-row"
            onClick={() => void navigate({ to: "/admin/orders/$orderId", params: { orderId: o.id } })}
            className="cursor-pointer border-b border-line transition-colors duration-150 hover:bg-tile"
          >
            <td className="py-3 pr-4">
              <Link
                to="/admin/orders/$orderId"
                params={{ orderId: o.id }}
                className="font-medium transition-colors duration-150 hover:text-pine"
                onClick={(e) => e.stopPropagation()}
              >
                {o.id}
              </Link>
            </td>
            <td className="py-3 pr-4">{formatDate(o.date)}</td>
            <td className="py-3 pr-4">{o.customer.name}</td>
            <td className="py-3 pr-4">{itemCount(o)}</td>
            <td className="py-3 pr-4 text-right">{formatINR(o.total)}</td>
            <td className="py-3 pl-4">{o.payment}</td>
            <td className="py-3 pl-4">{o.status}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
