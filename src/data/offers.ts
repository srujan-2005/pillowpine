// Seasonal offers. Every discount the store applies is decided here, from catalogue data.
import type { Product } from "@/data/products";

/** One offer applied to one unit of a configured product. */
export interface AppliedOffer {
  id: string;
  /** Shown in the cart, checkout and confirmation totals. */
  label: string;
  /** Rupees off per unit. */
  amount: number;
}

/** Christmas sofa offer: a flat amount off every unit of these products, in any finish. */
const SOFA_OFFER = {
  id: "christmas-sofa",
  label: "Christmas sofa offer",
  amount: 5000,
  slugs: ["sofa-3-seater", "sofa-l-shape"],
};

/** King bed offer: when `when` is chosen, the `free` choice costs nothing. */
const KING_STORAGE_OFFER = {
  id: "king-storage",
  label: "King bed storage offer",
  slug: "bed",
  when: { group: "type", choice: "king" },
  free: { group: "storage", choice: "storage-open" },
};

/** True when an offer makes this choice free for the current selection. */
export function isChoiceFree(
  product: Product,
  choices: Record<string, string>,
  groupId: string,
  choiceId: string,
): boolean {
  const o = KING_STORAGE_OFFER;
  return (
    product.slug === o.slug &&
    choices[o.when.group] === o.when.choice &&
    groupId === o.free.group &&
    choiceId === o.free.choice
  );
}

/** Offers applied to one unit of this product with these chosen options. */
export function offersFor(product: Product, choices: Record<string, string>): AppliedOffer[] {
  const applied: AppliedOffer[] = [];
  if (SOFA_OFFER.slugs.includes(product.slug)) {
    applied.push({ id: SOFA_OFFER.id, label: SOFA_OFFER.label, amount: SOFA_OFFER.amount });
  }
  for (const group of product.options) {
    const chosen = group.choices.find((c) => c.id === choices[group.id]);
    if (chosen && chosen.delta > 0 && isChoiceFree(product, choices, group.id, chosen.id)) {
      applied.push({
        id: KING_STORAGE_OFFER.id,
        label: KING_STORAGE_OFFER.label,
        amount: chosen.delta,
      });
    }
  }
  return applied;
}

/** True when any configuration of the product can get an offer (the card's "OFFER" label). */
export function hasOffer(product: Product): boolean {
  return SOFA_OFFER.slugs.includes(product.slug) || product.slug === KING_STORAGE_OFFER.slug;
}

/** The card's "From" price: the default configuration after its offers. */
export function fromPrice(product: Product): number {
  const defaults: Record<string, string> = {};
  for (const g of product.options) defaults[g.id] = g.choices[0]?.id ?? "";
  return product.basePrice - offersFor(product, defaults).reduce((sum, o) => sum + o.amount, 0);
}

/** One row per offer across an order, each with its total rupees off. */
export function summariseOffers(lines: { offers: AppliedOffer[]; qty: number }[]): AppliedOffer[] {
  const rows: AppliedOffer[] = [];
  for (const { offers, qty } of lines) {
    for (const o of offers) {
      const row = rows.find((r) => r.id === o.id);
      if (row) row.amount += o.amount * qty;
      else rows.push({ ...o, amount: o.amount * qty });
    }
  }
  return rows;
}
