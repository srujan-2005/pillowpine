import { Link } from "@tanstack/react-router";
import { useState } from "react";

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
  // Other finishes load once the card is first hovered, so the swap can crossfade.
  const [loadAll, setLoadAll] = useState(false);

  return (
    <div className="group" onMouseEnter={() => setLoadAll(true)}>
      <Link to="/product/$slug" params={{ slug: product.slug }} className="block">
        <div className="aspect-square rounded-box border border-line bg-paper p-[8%] transition-colors duration-150 group-hover:border-pine">
          <ProductPhoto product={product} finishId={hovered ?? defaultFinish} preload={loadAll ? "finishes" : "none"} />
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
      <div className="mt-3 flex gap-2">
        {product.finishes.map((f) => (
          <Link
            key={f.id}
            to="/product/$slug"
            params={{ slug: product.slug }}
            search={{ finish: f.id }}
            aria-label={`${product.name} in ${f.name}`}
            title={f.name}
            className="flex rounded-full"
            onMouseEnter={() => setHovered(f.id)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => {
              setLoadAll(true);
              setHovered(f.id);
            }}
            onBlur={() => setHovered(null)}
          >
            <Swatch colours={f.swatch} size={14} />
          </Link>
        ))}
      </div>
    </div>
  );
}
