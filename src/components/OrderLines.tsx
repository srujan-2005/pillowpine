import { ConfigSummary } from "@/components/ConfigSummary";
import { ProductPhoto } from "@/components/ProductPhoto";
import { useState, type CSSProperties } from "react";

import type { AppliedOffer } from "@/data/offers";
import type { DerivedConfig } from "@/lib/config";
import { formatINR } from "@/lib/format";
import type { OrderItem, ResolvedLine } from "@/lib/orders";
import { useUploadedPhotos } from "@/lib/photos";

/** One "Christmas sofa offer −₹5,000" row per applied offer, for a totals list. */
export function OfferRows({ offers }: { offers: AppliedOffer[] }) {
  return offers.map((o) => (
    <div key={o.id} className="flex justify-between gap-6" data-testid="offer-row">
      <dt>{o.label}</dt>
      <dd className="shrink-0">−{formatINR(o.amount)}</dd>
    </div>
  ));
}

/** A line's price; the price before offers is struck through beside it. */
export function LinePrice({ config, qty = 1 }: { config: DerivedConfig; qty?: number }) {
  return (
    <>
      {config.offers.length > 0 ? (
        <s className="mr-2 font-normal text-muted">{formatINR(config.listPrice * qty)}</s>
      ) : null}
      {formatINR(config.unitPrice * qty)}
    </>
  );
}

export function LineThumb({
  config,
  size,
  mobileSize,
}: {
  config: DerivedConfig;
  size: number;
  /** Size below 768px, when it differs. */
  mobileSize?: number;
}) {
  return (
    <div
      className="size-(--thumb) shrink-0 rounded-box border border-line bg-paper p-1 max-md:size-(--thumb-sm)"
      style={{ "--thumb": `${size}px`, "--thumb-sm": `${mobileSize ?? size}px` } as CSSProperties}
    >
      <ProductPhoto
        product={config.product}
        finishId={config.selection.finish}
        choices={config.selection.choices}
        mirror={config.mirror}
      />
    </div>
  );
}

/** Compact read-only list for the checkout summary and the confirmation page. */
export function OrderLines({ lines }: { lines: ResolvedLine[] }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {lines.map(({ line, config }) => (
        <li key={line.key} className="flex gap-4 py-4">
          <LineThumb config={config} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-4">
              <div className="font-medium">{config.product.name}</div>
              <div className="shrink-0">
                <LinePrice config={config} qty={line.qty} />
              </div>
            </div>
            <div className="text-[13px] text-muted">{config.typeLabel}</div>
            <ConfigSummary config={config} />
            <div className="text-[13px] text-muted">Quantity: {line.qty}</div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A photo by its stored path (an order's snapshot); shows the name when the file is gone. */
export function StoredPhoto({
  path,
  mirror,
  name,
  size,
}: {
  path: string;
  mirror: boolean;
  name: string;
  size: number;
}) {
  const uploaded = useUploadedPhotos();
  const [failed, setFailed] = useState(false);
  return (
    <div
      className="isolate flex shrink-0 items-center justify-center overflow-hidden rounded-box border border-line bg-paper p-1"
      style={{ width: size, height: size }}
    >
      {failed ? (
        <span className="text-center text-[11px] leading-tight text-muted">{name}</span>
      ) : (
        // The mirror is on the wrapper, the blend on the image (Safari drops one of two on one element).
        <div
          className="size-full"
          style={{ backgroundColor: "inherit", transform: mirror ? "scaleX(-1)" : undefined }}
        >
          <img
            src={uploaded[path] ?? path}
            alt={name}
            width={1024}
            height={1024}
            loading="lazy"
            onError={() => setFailed(true)}
            className="block size-full object-contain mix-blend-multiply"
          />
        </div>
      )}
    </div>
  );
}

/** The items of a placed order, exactly as they were bought. */
export function OrderItems({ items, detailed = false }: { items: OrderItem[]; detailed?: boolean }) {
  return (
    <ul className="divide-y divide-line border-y border-line">
      {items.map((item, i) => (
        <li key={i} className="flex gap-4 py-4" data-testid="order-item">
          <StoredPhoto path={item.photoPath} mirror={item.mirror} name={item.name} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex justify-between gap-4">
              <div className="font-medium">{item.name}</div>
              <div className="shrink-0">
                {item.offers.length > 0 ? (
                  <s className="mr-2 font-normal text-muted">{formatINR(item.listPrice * item.qty)}</s>
                ) : null}
                {formatINR(item.unitPrice * item.qty)}
              </div>
            </div>
            <div className="text-[13px] text-muted">{item.typeLabel}</div>
            <ul className="text-[13px] leading-relaxed text-muted">
              {item.options.map((o, j) => (
                <li key={j}>
                  {o.label}: {o.value}
                </li>
              ))}
            </ul>
            <div className="text-[13px] text-muted">Quantity: {item.qty}</div>
            {detailed
              ? item.offers.map((o) => (
                  <div key={o.id} className="text-[13px] text-muted">
                    {o.label} −{formatINR(o.amount * item.qty)}
                  </div>
                ))
              : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
