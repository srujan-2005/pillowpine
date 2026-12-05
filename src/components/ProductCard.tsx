import { Link } from "@tanstack/react-router";
import { useRef, useState } from "react";

import { ProductPhoto } from "@/components/ProductPhoto";
import { Swatch } from "@/components/Swatch";
import { fromPrice, hasOffer } from "@/data/offers";
import { cardTypeLabel, type Product } from "@/data/products";
import { useCatalogue } from "@/lib/catalogue";
import { formatINR } from "@/lib/format";

export function ProductCard({ product }: { product: Product }) {
  const { categories } = useCatalogue();
  const defaultFinish = product.finishes[0]?.id ?? "";
  const [hovered, setHovered] = useState<string | null>(null);
  // Touch has no hover: a tapped swatch stays chosen and the card opens the product in it.
  const [picked, setPicked] = useState<string | null>(null);
  const lastPointer = useRef("mouse");
  // Other finishes load once the card is first hovered or a swatch is tapped, so the swap can crossfade.
  const [loadAll, setLoadAll] = useState(false);

  return (
    <div
      className="group"
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setLoadAll(true);
      }}
    >
      <Link
        to="/product/$slug"
        params={{ slug: product.slug }}
        search={picked ? { finish: picked } : {}}
        className="block"
      >
        <div className="aspect-square rounded-box border border-line bg-paper p-[8%] transition-colors duration-150 group-hover:border-pine">
          <ProductPhoto
            product={product}
            finishId={hovered ?? picked ?? defaultFinish}
            preload={loadAll ? "finishes" : "none"}
          />
        </div>
        <div className="mt-4 text-[16px]">{product.name}</div>
        <div className="text-[13px] text-muted">{cardTypeLabel(product, categories)}</div>
        {hasOffer(product) ? (
          <div className="mt-2 inline-block rounded-btn border border-festive px-1.5 text-[11px] font-medium uppercase leading-[18px] tracking-[0.08em] text-festive">
            Offer
          </div>
        ) : null}
        <div className="mt-1 font-medium">From {formatINR(fromPrice(product))}</div>
      </Link>
      {/* Phone: 20px swatches, each inside a 44px tap area. */}
      <div className="mt-3 flex flex-wrap gap-2 max-md:-mx-3 max-md:mt-0 max-md:gap-0">
        {product.finishes.map((f) => (
          <Link
            key={f.id}
            to="/product/$slug"
            params={{ slug: product.slug }}
            search={{ finish: f.id }}
            aria-label={`${product.name} in ${f.name}`}
            title={f.name}
            data-testid="card-swatch"
            className="flex rounded-full max-md:p-3"
            onPointerDown={(e) => {
              lastPointer.current = e.pointerType;
            }}
            onClick={(e) => {
              // A tap swaps the card photo instead of opening the product.
              if (lastPointer.current === "mouse" && !window.matchMedia("(hover: none)").matches) return;
              e.preventDefault();
              setLoadAll(true);
              setPicked(f.id);
            }}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setHovered(f.id);
            }}
            onPointerLeave={() => setHovered(null)}
            onFocus={(e) => {
              if (!e.currentTarget.matches(":focus-visible")) return;
              setLoadAll(true);
              setHovered(f.id);
            }}
            onBlur={() => setHovered(null)}
          >
            <Swatch colours={f.swatch} size={14} mobileSize={20} selected={picked === f.id} />
          </Link>
        ))}
      </div>
    </div>
  );
}
