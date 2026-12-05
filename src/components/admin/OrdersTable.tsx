import { Link, useNavigate } from "@tanstack/react-router";

import { TableScroll } from "@/components/TableScroll";
import { formatDate, formatINR } from "@/lib/format";
import { STATUS_LABEL, type Order } from "@/lib/orders";
import { METHOD_LABEL, paymentOf, paymentsStore, paymentStatusLabel } from "@/lib/payments";

/** Admin order rows; the whole row opens the order. */
export function OrdersTable({ orders }: { orders: Order[] }) {
  const navigate = useNavigate();
  const { payments } = paymentsStore.use();
  return (
    <TableScroll minWidth={820}>
    <table className="w-full border-collapse text-left text-small">
      <thead>
        <tr className="border-b border-line">
          <th className="text-label py-3 pr-4">Order number</th>
          <th className="text-label py-3 pr-4">Customer</th>
          <th className="text-label py-3 pr-4">Date</th>
          <th className="text-label py-3 pr-4 text-right">Total</th>
          <th className="text-label py-3 pl-4">Order status</th>
          <th className="text-label py-3 pl-4">Payment status</th>
          <th className="text-label py-3 pl-4">Method</th>
        </tr>
      </thead>
      <tbody>
        {orders.map((o) => {
          const payment = paymentOf(payments, o.id);
          return (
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
            <td className="py-3 pr-4">{o.customer.name}</td>
            <td className="py-3 pr-4">{formatDate(o.date)}</td>
            <td className="py-3 pr-4 text-right">{formatINR(o.total)}</td>
            <td className="py-3 pl-4">{STATUS_LABEL[o.status]}</td>
            <td className="py-3 pl-4">{paymentStatusLabel(payment)}</td>
            <td className="py-3 pl-4">{payment?.method ? METHOD_LABEL[payment.method] : "—"}</td>
          </tr>
          );
        })}
      </tbody>
    </table>
    </TableScroll>
  );
}
