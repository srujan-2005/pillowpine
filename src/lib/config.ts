// Pure configuration logic: one selection in, everything the page shows out.
import { offersFor, type AppliedOffer } from "@/data/offers";
import {
  CATEGORIES,
  photoPath,
  type Category,
  type Choice,
  type Dims,
  type Finish,
  type OptionGroup,
  type OptionParam,
  type Product,
} from "@/data/products";

export interface Selection {
  finish: string;
  /** Chosen choice id per option group id. */
  choices: Record<string, string>;
}

export type ConfigSearch = { [K in "finish" | OptionParam]?: string | undefined };

export interface DrawingFlags {
  chaiseLeft: boolean;
  storage: boolean;
  round: boolean;
  headrest: boolean;
  ottoman: boolean;
  twoSeats: boolean;
}

export interface DerivedConfig {
  product: Product;
  selection: Selection;
  finish: Finish;
  /** Every option group with its chosen choice, in catalogue order. */
  picks: { group: OptionGroup; choice: Choice }[];
  /** The exact photo of this combination. */
  imagePath: string;
  mirror: boolean;
  /** Overall dimensions in cm of the current selection. */
  dims: Dims;
  /** Largest dimensions any selection can have; keeps the drawings at one scale. */
  maxDims: Dims;
  flags: DrawingFlags;
  /** Price of one unit before offers. */
  listPrice: number;
  /** Offers applied to one unit. */
  offers: AppliedOffer[];
  /** Price of one unit after offers: what the customer pays. */
  unitPrice: number;
  /** e.g. "Sofas · 3-Seater". */
  typeLabel: string;
  /** Every selected choice, for "Your configuration", cart and order summaries. */
  options: { label: string; value: string }[];
}

function pick<T extends { id: string }>(list: T[], id: string | null | undefined): T {
  const found = list.find((x) => x.id === id) ?? list[0];
  if (!found) throw new Error("Product option list is empty");
  return found;
}

/** Turn URL params (possibly missing or invalid) into a valid selection. */
export function selectionFromSearch(product: Product, search: ConfigSearch): Selection {
  const choices: Record<string, string> = {};
  for (const g of product.options) choices[g.id] = pick(g.choices, search[g.id]).id;
  return { finish: pick(product.finishes, search.finish).id, choices };
}

/** The full configuration as URL params. */
export function selectionToSearch(product: Product, sel: Selection): ConfigSearch {
  const search: ConfigSearch = { finish: sel.finish };
  for (const g of product.options) search[g.id] = sel.choices[g.id];
  return search;
}

export function defaultSelection(product: Product): Selection {
  return selectionFromSearch(product, {});
}

export function deriveConfig(
  product: Product,
  sel: Selection,
  categories: Category[] = CATEGORIES,
): DerivedConfig {
  const finish = pick(product.finishes, sel.finish);
  // Tolerates selections saved before an option existed: unknown ids fall back to the default.
  const picks = product.options.map((group) => ({
    group,
    choice: pick(group.choices, sel.choices?.[group.id]),
  }));
  const choices: Record<string, string> = {};
  for (const { group, choice } of picks) choices[group.id] = choice.id;

  const dims: Dims = { ...product.dims };
  const maxDims: Dims = { ...product.dims };
  for (const { group, choice } of picks) {
    Object.assign(dims, choice.dims);
    for (const c of group.choices) {
      maxDims.w = Math.max(maxDims.w, c.dims?.w ?? 0);
      maxDims.d = Math.max(maxDims.d, c.dims?.d ?? 0);
      maxDims.h = Math.max(maxDims.h, c.dims?.h ?? 0);
    }
  }

  const flags: DrawingFlags = {
    chaiseLeft: choices["side"] === "left",
    storage: choices["storage"] === "storage-open",
    round: choices["shape"] === "round",
    headrest: choices["headrest"] === "headrest",
    ottoman: choices["ottoman"] === "ottoman",
    twoSeats: choices["seats"] === "2-seater",
  };

  const listPrice =
    product.basePrice + finish.delta + picks.reduce((sum, p) => sum + p.choice.delta, 0);
  const offers = offersFor(product, choices);
  const unitPrice = listPrice - offers.reduce((sum, o) => sum + o.amount, 0);

  const category = categories.find((c) => c.id === product.category);
  const typeId = product.typeGroup ? choices[product.typeGroup] : product.typeIds[0];
  const typeName = category?.types.find((t) => t.id === typeId)?.name;
  const catName = category?.name ?? "";
  const typeLabel = typeName ? `${catName} · ${typeName}` : catName;

  const line = ({ group, choice }: { group: OptionGroup; choice: Choice }) => ({
    label: group.label,
    value: choice.detail ? `${choice.name} — ${choice.detail}` : choice.name,
  });
  const options = [
    ...picks.filter((p) => p.group.beforeFinish).map(line),
    { label: "Finish", value: finish.name },
    ...picks.filter((p) => !p.group.beforeFinish).map(line),
  ];

  return {
    product,
    selection: { finish: finish.id, choices },
    finish,
    picks,
    imagePath: photoPath(product, finish.id, choices),
    mirror: flags.chaiseLeft,
    dims,
    maxDims,
    flags,
    listPrice,
    offers,
    unitPrice,
    typeLabel,
    options,
  };
}

/** Product page "Price breakdown": 42% materials, 25% making, 7% delivery, 26% margin. */
export function priceBreakdown(total: number) {
  const materials = Math.round(total * 0.42);
  const making = Math.round(total * 0.25);
  const delivery = Math.round(total * 0.07);
  return { materials, making, delivery, margin: total - materials - making - delivery };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Pincodes starting 560 get a delivery date 10 days out; everything else is outside Bengaluru. */
export function deliveryMessage(pincode: string, today: Date): string {
  if (pincode.trim().startsWith("560")) {
    const d = new Date(today);
    d.setDate(d.getDate() + 10);
    return `Delivery by ${d.getDate()} ${MONTHS[d.getMonth()] ?? ""}`;
  }
  return "We currently deliver only in Bengaluru.";
}
