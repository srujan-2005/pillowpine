import { createFileRoute, Link, stripSearchParams } from "@tanstack/react-router";
import { z } from "zod";

import { buttonClass } from "@/components/Button";
import { INPUT, TEXT_LINK } from "@/components/Form";
import { StoredPhoto } from "@/components/OrderLines";
import { TableScroll } from "@/components/TableScroll";
import { cardTypeLabel, photoPath } from "@/data/products";
import { isActive, useCatalogue } from "@/lib/catalogue";
import { formatINR } from "@/lib/format";
import { privateHead } from "@/lib/head";
import { stockOf, stockStore } from "@/lib/payments";
import { cn } from "@/lib/utils";

const searchSchema = z.object({ q: z.string().default("").catch("") });

export const Route = createFileRoute("/admin/products/")({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams({ q: "" })] },
  head: () => privateHead("Admin products", "The store's products."),
  component: ProductsPage,
});

function ProductsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const catalogue = useCatalogue();
  const stock = stockStore.use();
  const needle = search.q.trim().toLowerCase();
  const products = catalogue.all.filter((p) => p.name.toLowerCase().includes(needle));

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-h2">Products</h1>
        <Link to="/admin/products/new" className={buttonClass()}>
          Add product
        </Link>
      </div>
      <input
        type="search"
        value={search.q}
        onChange={(e) => void navigate({ to: ".", search: { q: e.target.value }, replace: true })}
        placeholder="Search by name"
        aria-label="Search products by name"
        className={cn(INPUT, "mt-8 w-72 max-md:w-full")}
      />

      {products.length === 0 ? (
        <p className="mt-8 text-muted">No products match.</p>
      ) : (
        <TableScroll className="mt-6" minWidth={820}>
        <table className="w-full border-collapse text-left text-small">
          <thead>
            <tr className="border-b border-line">
              <th className="text-label py-3 pr-4" />
              <th className="text-label py-3 pr-4">Name</th>
              <th className="text-label py-3 pr-4">Category / type</th>
              <th className="text-label py-3 pr-4 text-right">Base price</th>
              <th className="text-label py-3 px-4">Finishes</th>
              <th className="text-label py-3 pr-4">Stock</th>
              <th className="text-label py-3 pr-4">Status</th>
              <th className="text-label py-3" />
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.slug} className="border-b border-line" data-testid="admin-product-row">
                <td className="py-3 pr-4">
                  <StoredPhoto
                    path={photoPath(p, p.finishes[0]?.id ?? "")}
                    mirror={false}
                    name={p.name}
                    size={56}
                  />
                </td>
                <td className="py-3 pr-4 font-medium">{p.name}</td>
                <td className="py-3 pr-4">{cardTypeLabel(p, catalogue.categories)}</td>
                <td className="py-3 pr-4 text-right">{formatINR(p.basePrice)}</td>
                <td className="py-3 px-4">{p.finishes.length}</td>
                <td className="py-3 pr-4">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={Math.max(0, stockOf(stock, p.slug))}
                    onChange={(e) => {
                      const units = Math.max(0, Math.floor(Number(e.target.value) || 0));
                      stockStore.update((s) => ({ ...s, [p.slug]: units }));
                    }}
                    aria-label={`Stock of ${p.name}`}
                    className={cn(INPUT, "w-20")}
                  />
                </td>
                <td className="py-3 pr-4">{isActive(p) ? "Active" : "Hidden"}</td>
                <td className="py-3 text-right">
                  <Link
                    to="/admin/products/$slug"
                    params={{ slug: p.slug }}
                    aria-label={`Edit ${p.name}`}
                    className={TEXT_LINK}
                  >
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </TableScroll>
      )}
    </div>
  );
}
