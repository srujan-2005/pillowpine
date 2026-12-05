import { createFileRoute, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";

import { OrdersTable } from "@/components/admin/OrdersTable";
import { INPUT } from "@/components/Form";
import { privateHead } from "@/lib/head";
import { filterOrders, ORDER_STATUSES, ordersStore } from "@/lib/orders";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  status: z.string().default("All").catch("All"),
  q: z.string().default("").catch(""),
});

export const Route = createFileRoute("/admin/orders/")({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams({ status: "All", q: "" })] },
  head: () => privateHead("Admin orders", "Every order placed in this browser."),
  component: OrdersPage,
});

const STATUS_FILTERS = ["All", ...ORDER_STATUSES];

function OrdersPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const all = ordersStore.use();
  const status = STATUS_FILTERS.includes(search.status) ? search.status : "All";
  const orders = filterOrders(all, status, search.q);

  return (
    <div>
      <h1 className="text-h2">Orders</h1>
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={status === s}
              onClick={() =>
                void navigate({ to: ".", search: (prev) => ({ ...prev, status: s }), replace: true })
              }
              className={cn(
                "cursor-pointer rounded-btn border px-4 py-2 text-small transition-colors duration-150",
                status === s ? "border-pine bg-tile text-pine" : "border-line hover:border-pine",
              )}
            >
              {s}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={search.q}
          onChange={(e) =>
            void navigate({ to: ".", search: (prev) => ({ ...prev, q: e.target.value }), replace: true })
          }
          placeholder="Search order ID or customer"
          aria-label="Search orders"
          className={cn(INPUT, "w-72")}
        />
      </div>

      {orders.length === 0 ? (
        <p className="mt-8 text-muted">{all.length === 0 ? "No orders yet." : "No orders match."}</p>
      ) : (
        <div className="mt-6">
          <OrdersTable orders={orders} />
        </div>
      )}
    </div>
  );
}
