import { createFileRoute, Link, stripSearchParams, useHydrated } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { z } from "zod";

import { Accordion, AccordionItem } from "@/components/Accordion";
import { Button } from "@/components/Button";
import { DimensionDiagram } from "@/components/DimensionDiagram";
import { ProductCard } from "@/components/ProductCard";
import { ProductVisual } from "@/components/ProductVisual";
import { QuantityStepper } from "@/components/QuantityStepper";
import { SegmentedGroup, SegmentedOption } from "@/components/SegmentedOption";
import { Swatch } from "@/components/Swatch";
import { isChoiceFree } from "@/data/offers";
import { getProduct, type Product } from "@/data/products";
import { useProductConfig } from "@/hooks/useProductConfig";
import { useTallSticky } from "@/hooks/useTallSticky";
import { useCatalogue } from "@/lib/catalogue";
import { cart } from "@/lib/cart";
import { deliveryMessage, priceBreakdown } from "@/lib/config";
import { formatDelta, formatINR } from "@/lib/format";

// The full configuration lives in the URL; an empty value means "use the default".
const param = () => z.string().default("").catch("");
const searchSchema = z.object({
  finish: param(),
  legs: param(),
  side: param(),
  type: param(),
  storage: param(),
  size: param(),
  shape: param(),
  headrest: param(),
  ottoman: param(),
  seats: param(),
  option: param(),
});
const EMPTY_SEARCH = {
  finish: "",
  legs: "",
  side: "",
  type: "",
  storage: "",
  size: "",
  shape: "",
  headrest: "",
  ottoman: "",
  seats: "",
  option: "",
};

export const Route = createFileRoute("/product/$slug")({
  validateSearch: searchSchema,
  search: { middlewares: [stripSearchParams(EMPTY_SEARCH)] },
  loader: ({ params }) => {
    // Products the admin added exist only in the browser, so the server cannot rule a slug out.
    const product = getProduct(params.slug);
    return product ? { name: product.name, description: product.shortDescription } : null;
  },
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.name} — Pillow & Pine` : "Pillow & Pine";
    const description =
      loaderData?.description ?? "Furniture sold directly from our workshop in Bengaluru.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData ? [] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  component: ProductRoute,
  notFoundComponent: ProductNotFound,
});

function ProductNotFound() {
  return (
    <div className="container-page mt-24">
      <h1 className="text-h2">Product not found</h1>
      <Link
        to="/category/$category"
        params={{ category: "all" }}
        className="mt-6 inline-block border-b border-ink text-small transition-colors duration-150 hover:border-pine hover:text-pine"
      >
        View all
      </Link>
    </div>
  );
}

function ProductRoute() {
  const { slug } = Route.useParams();
  const hydrated = useHydrated();
  const product = useCatalogue().getStoreProduct(slug);
  // Until the browser has read the admin's edits, an unknown slug is not yet "not found".
  if (!product) return hydrated ? <ProductNotFound /> : <div className="min-h-[60vh]" />;
  // Remount per product so quantity, pincode and "Added" state never carry over.
  return <ProductPage key={product.slug} product={product} />;
}

const OPTION_LABEL = "text-label mb-3";

function ProductPage({ product }: { product: Product }) {
  const config = useProductConfig(product);
  const sticky = useTallSticky<HTMLDivElement>();
  const catalogue = useCatalogue();
  const category = catalogue.getCategory(product.category);

  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const addedTimer = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (addedTimer.current !== null) window.clearTimeout(addedTimer.current);
    },
    [],
  );

  const [pincode, setPincode] = useState("");
  const [delivery, setDelivery] = useState<string | null>(null);

  const total = config.unitPrice * qty;
  const discount = config.listPrice - config.unitPrice;
  const breakdown = priceBreakdown(total);
  const addToCart = () => {
    cart.add(product.slug, config.selection, qty);
    setAdded(true);
    if (addedTimer.current !== null) window.clearTimeout(addedTimer.current);
    addedTimer.current = window.setTimeout(() => setAdded(false), 2000);
  };

  const checkPincode = (e: FormEvent) => {
    e.preventDefault();
    if (pincode.trim() === "") return;
    setDelivery(deliveryMessage(pincode, new Date()));
  };

  const optionBlock = ({ group, choice }: (typeof config.picks)[number]) => (
    <div key={group.id}>
      <div className={OPTION_LABEL}>{group.label}</div>
      <SegmentedGroup>
        {group.choices.map((c) => (
          <SegmentedOption
            key={c.id}
            title={c.name}
            detail={c.detail}
            delta={formatDelta(c.delta)}
            free={isChoiceFree(product, config.selection.choices, group.id, c.id)}
            selected={choice.id === c.id}
            onSelect={() => config.setChoice(group.id, c.id)}
          />
        ))}
      </SegmentedGroup>
    </div>
  );

  const related = catalogue.products.filter((p) => p.category !== product.category).slice(0, 4);

  return (
    <div className="container-page mt-8 max-md:mt-4">
      {/* Phone: photo, then the choices, then the dimensions; nothing sticks but the bottom bar. */}
      <div className="grid grid-cols-1 items-start gap-12 max-md:gap-8 lg:grid-cols-[58fr_42fr]">
        <div ref={sticky.ref} className="space-y-6 max-md:contents max-md:space-y-0 lg:sticky" style={{ top: sticky.top }}>
          <div className="max-md:order-1">
            <ProductVisual config={config} />
          </div>
          <div className="max-md:order-3">
            <DimensionDiagram config={config} />
          </div>
        </div>

        <div className="min-w-0 space-y-8 max-md:order-2">
          <div>
            <nav aria-label="Breadcrumb" className="text-[12px] text-muted">
              <Link to="/" className="transition-colors duration-150 hover:text-pine">
                Home
              </Link>
              <span className="mx-2">/</span>
              <Link
                to="/category/$category"
                params={{ category: product.category }}
                className="transition-colors duration-150 hover:text-pine"
              >
                {category?.name}
              </Link>
              <span className="mx-2">/</span>
              <span>{product.name}</span>
            </nav>
            <h1 className="mt-4 font-serif text-[40px] leading-[1.1] tracking-[-0.01em] max-md:mt-3 max-md:text-[30px]">
              {product.name}
            </h1>
            <div className="mt-1 text-small text-muted">{config.typeLabel}</div>
            <p className="mt-4 text-muted">{product.shortDescription}</p>
          </div>

          <div>
            <div className="flex flex-wrap items-baseline gap-x-3">
              <div className="text-[28px] font-medium leading-tight" data-testid="price">
                {formatINR(config.unitPrice)}
              </div>
              {discount > 0 ? (
                <s className="text-muted" data-testid="list-price">
                  {formatINR(config.listPrice)}
                </s>
              ) : null}
            </div>
            {discount > 0 ? (
              <div className="mt-1 text-small text-festive" data-testid="offer-note">
                Christmas offer: {formatINR(discount)} off applied
              </div>
            ) : null}
            <div className="mt-1 text-[13px] text-muted">
              Inclusive of all taxes. Free delivery &amp; assembly in Bengaluru.
            </div>
          </div>

          {config.picks.filter((p) => p.group.beforeFinish).map(optionBlock)}

          <div>
            <div className={OPTION_LABEL}>Finish — {config.finish.name}</div>
            <div className="flex flex-wrap gap-5 pl-1 pt-1 max-md:gap-4">
              {product.finishes.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-label={f.name}
                  aria-pressed={config.finish.id === f.id}
                  title={f.name}
                  onClick={() => config.setFinish(f.id)}
                  className="flex cursor-pointer flex-col items-center gap-2"
                >
                  <Swatch colours={f.swatch} size={40} mobileSize={44} selected={config.finish.id === f.id} />
                  <span className="min-h-4 text-[12px] leading-none text-muted">
                    {formatDelta(f.delta)}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {config.picks.filter((p) => !p.group.beforeFinish).map(optionBlock)}

          <div className="flex gap-3">
            <QuantityStepper value={qty} onChange={setQty} />
            <Button className="min-w-0 flex-1 max-md:hidden" onClick={addToCart}>
              {added ? "Added to cart" : `Add to cart — ${formatINR(total)}`}
            </Button>
          </div>

          <div>
            <form onSubmit={checkPincode} className="flex gap-3">
              <input
                value={pincode}
                onChange={(e) => {
                  setPincode(e.target.value.replace(/\D/g, "").slice(0, 6));
                  setDelivery(null);
                }}
                inputMode="numeric"
                placeholder="Pincode"
                aria-label="Pincode"
                className="h-12 w-40 min-w-0 rounded-btn border border-line bg-white px-3 text-small transition-colors duration-150 focus:border-pine focus:outline-hidden"
              />
              <Button type="submit" variant="outline">
                Check
              </Button>
            </form>
            {delivery ? (
              <p className="mt-3 text-small" role="status">
                {delivery}
              </p>
            ) : null}
          </div>

          <Accordion>
            <AccordionItem title="Your configuration">
              <dl className="space-y-1">
                {config.options.map((o, i) => (
                  <div key={i} className="flex justify-between gap-6">
                    <dt>{o.label}</dt>
                    <dd className="text-right text-ink">{o.value}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-6">
                  <dt>Quantity</dt>
                  <dd className="text-right text-ink">{qty}</dd>
                </div>
              </dl>
            </AccordionItem>
            <AccordionItem title="Materials & care">
              <ul className="list-disc space-y-1 pl-5">
                {product.materialsAndCare.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </AccordionItem>
            <AccordionItem title="Price breakdown">
              <dl className="space-y-1">
                {(
                  [
                    ["Materials", breakdown.materials],
                    ["Making", breakdown.making],
                    ["Delivery & assembly", breakdown.delivery],
                    ["Our margin", breakdown.margin],
                  ] as const
                ).map(([label, amount]) => (
                  <div key={label} className="flex justify-between gap-6">
                    <dt>{label}</dt>
                    <dd className="text-ink">{formatINR(amount)}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-6 border-t border-line pt-2 font-medium text-ink">
                  <dt>Total</dt>
                  <dd>{formatINR(total)}</dd>
                </div>
              </dl>
              <p className="mt-3">Distributor and showroom margins: ₹0</p>
              <p className="mt-2 text-[12px]">Demo figures</p>
            </AccordionItem>
            <AccordionItem title="Delivery & returns">
              <ul className="list-disc space-y-1 pl-5">
                <li>Free delivery &amp; assembly across Bengaluru, scheduled at your time.</li>
                <li>30-day returns. If it doesn't suit your home, we pick it up.</li>
                {["sofas", "beds", "recliners"].includes(product.category) ? (
                  <li>5-year frame warranty.</li>
                ) : null}
              </ul>
            </AccordionItem>
          </Accordion>
        </div>
      </div>

      <section className="mt-24 max-md:mt-14">
        <h2 className="text-h2">You may also like</h2>
        <div className="mt-8 grid grid-cols-2 gap-8 max-md:mt-6 max-md:gap-x-3 max-md:gap-y-8 lg:grid-cols-4">
          {related.map((p) => (
            <ProductCard key={p.slug} product={p} />
          ))}
        </div>
      </section>

      {/* Phone: the total and Add to cart stay at the bottom of the screen. */}
      <div
        data-testid="buy-bar"
        className="sticky bottom-0 z-20 -mx-4 mt-8 flex items-center justify-between gap-4 border-t border-line bg-paper px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] md:hidden"
      >
        <div className="min-w-0">
          <div className="text-[20px] font-medium leading-tight">{formatINR(total)}</div>
          <div className="text-[12px] text-muted">Inclusive of all taxes</div>
        </div>
        <Button className="shrink-0" onClick={addToCart}>
          {added ? "Added to cart" : "Add to cart"}
        </Button>
      </div>
    </div>
  );
}
