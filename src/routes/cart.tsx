import { createFileRoute, Link, useHydrated } from "@tanstack/react-router";

import { buttonClass } from "@/components/Button";
import { ConfigSummary } from "@/components/ConfigSummary";
import { LinePrice, LineThumb, OfferRows } from "@/components/OrderLines";
import { QuantityStepper } from "@/components/QuantityStepper";
import { cart, useCartLines } from "@/lib/cart";
import { useCatalogue } from "@/lib/catalogue";
import { selectionToSearch } from "@/lib/config";
import { formatINR } from "@/lib/format";
import { orderTotals, resolveLines } from "@/lib/orders";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Cart — Pillow & Pine" },
      { name: "description", content: "Your Pillow & Pine cart." },
      { property: "og:title", content: "Cart — Pillow & Pine" },
      { property: "og:description", content: "Your Pillow & Pine cart." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CartPage,
});

export function EmptyCart() {
  return (
    <div className="py-8">
      <p>Your cart is empty.</p>
      <Link
        to="/category/$category"
        params={{ category: "sofas" }}
        className={buttonClass("primary", "mt-6")}
      >
        Shop sofas
      </Link>
    </div>
  );
}

function CartPage() {
  const hydrated = useHydrated();
  const lines = resolveLines(useCartLines(), useCatalogue());
  const { subtotal, offers, shipping, total } = orderTotals(lines);

  return (
    <div className="container-page mt-12 max-md:mt-6">
      <h1 className="text-h1">Cart</h1>
      {!hydrated ? (
        <div className="min-h-64" />
      ) : lines.length === 0 ? (
        <EmptyCart />
      ) : (
        <div className="mt-10 grid grid-cols-1 items-start gap-16 max-md:mt-6 max-md:gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
          <ul className="divide-y divide-line border-y border-line">
            {lines.map(({ line, config }) => (
              <li key={line.key} className="flex gap-6 py-6 max-md:gap-4 max-md:py-5" data-testid="cart-line">
                <Link
                  to="/product/$slug"
                  params={{ slug: line.slug }}
                  search={selectionToSearch(config.product, config.selection)}
                  aria-label={config.product.name}
                  className="shrink-0 self-start"
                >
                  <LineThumb config={config} size={120} mobileSize={88} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-6 max-md:flex-col max-md:gap-1">
                    <div>
                      <div className="font-medium">{config.product.name}</div>
                      <div className="text-[13px] text-muted">{config.typeLabel}</div>
                    </div>
                    <div className="shrink-0 font-medium">
                      <LinePrice config={config} />
                    </div>
                  </div>
                  <div className="mt-2">
                    <ConfigSummary config={config} />
                  </div>
                  <div className="mt-4 flex items-center gap-6">
                    <QuantityStepper
                      size="sm"
                      value={line.qty}
                      onChange={(qty) => cart.setQty(line.key, qty)}
                    />
                    <button
                      type="button"
                      onClick={() => cart.remove(line.key)}
                      className="cursor-pointer border-b border-ink text-small transition-colors duration-150 hover:border-pine hover:text-pine max-md:py-2"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <aside className="rounded-box bg-tile p-6" aria-label="Order summary">
            <dl className="space-y-3">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatINR(subtotal)}</dd>
              </div>
              <OfferRows offers={offers} />
              <div className="flex justify-between">
                <dt>Shipping</dt>
                <dd>{shipping === 0 ? "Free" : formatINR(shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 font-medium">
                <dt>Total</dt>
                <dd data-testid="cart-total">{formatINR(total)}</dd>
              </div>
            </dl>
            <Link to="/checkout" className={buttonClass("primary", "mt-6 w-full max-md:hidden")}>
              Checkout
            </Link>
          </aside>

          {/* Phone: the total and Checkout stay at the bottom of the screen. */}
          <div
            data-testid="cart-bar"
            className="sticky bottom-0 z-20 -mx-4 flex items-center justify-between gap-4 border-t border-line bg-paper pt-3 pb-[max(12px,env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] md:hidden"
          >
            <div className="min-w-0">
              <div className="text-[12px] text-muted">Total</div>
              <div className="text-[20px] font-medium leading-tight">{formatINR(total)}</div>
            </div>
            <Link to="/checkout" className={buttonClass("primary", "shrink-0")}>
              Checkout
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
