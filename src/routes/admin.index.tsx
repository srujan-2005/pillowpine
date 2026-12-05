import { createFileRoute } from "@tanstack/react-router";

import { OrdersTable } from "@/components/admin/OrdersTable";
import { useCatalogue } from "@/lib/catalogue";
import { formatINR } from "@/lib/format";
import { privateHead } from "@/lib/head";
import { ordersStore } from "@/lib/orders";

export const Route = createFileRoute("/admin/")({
  head: () => privateHead("Admin overview", "Orders and products at a glance."),
  component: OverviewPage,
});

function OverviewPage() {
  const orders = ordersStore.use();
  const { products } = useCatalogue();

  const stats: [string, string][] = [
    ["Total orders", String(orders.length)],
    [
      "Revenue",
      formatINR(
        orders
          .filter((o) => ["paid", "processing", "shipped", "delivered"].includes(o.status))
          .reduce((sum, o) => sum + o.total, 0),
      ),
    ],
    ["Orders to confirm", String(orders.filter((o) => o.status === "paid").length)],
    ["Active products", String(products.length)],
  ];

  return (
    <div>
      <h1 className="text-h2">Overview</h1>
      <dl className="mt-8 grid grid-cols-2 gap-4 max-md:mt-6 max-md:gap-3 xl:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="min-w-0 rounded-box border border-line p-6 max-md:p-4" data-testid="stat">
            <dt className="text-label text-muted">{label}</dt>
            <dd className="mt-3 font-serif text-[36px] leading-none tracking-[-0.01em] break-words max-md:text-[26px]">{value}</dd>
          </div>
        ))}
      </dl>

      <h2 className="text-h3 mt-12">Recent orders</h2>
      {orders.length === 0 ? (
        <p className="mt-4 text-muted">No orders yet.</p>
      ) : (
        <div className="mt-4">
          <OrdersTable orders={orders.slice(0, 5)} />
        </div>
      )}
    </div>
  );
}
