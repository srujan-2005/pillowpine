// Cart lines → totals → placed orders. Every placed order (guest or customer) is saved to
// one shared list in this browser, with a full snapshot of what was bought.
import { summariseOffers, type AppliedOffer } from "@/data/offers";
import type { Category, Product } from "@/data/products";
import type { CartLine } from "@/lib/cart";
import { deriveConfig, type DerivedConfig } from "@/lib/config";
import { createLocalStore } from "@/lib/localStore";

export interface ResolvedLine {
  line: CartLine;
  config: DerivedConfig;
}

/** Cart lines joined with catalogue data; lines for products the store no longer shows are dropped. */
export function resolveLines(
  lines: CartLine[],
  catalogue: { getStoreProduct(slug: string): Product | undefined; categories: Category[] },
): ResolvedLine[] {
  return lines.flatMap((line) => {
    const product = catalogue.getStoreProduct(line.slug);
    return product
      ? [{ line, config: deriveConfig(product, line.selection, catalogue.categories) }]
      : [];
  });
}

export interface OrderTotals {
  /** Before offers. */
  subtotal: number;
  /** One row per applied offer, with its total rupees off. */
  offers: AppliedOffer[];
  /** What the customer pays. */
  total: number;
}

export function orderTotals(lines: ResolvedLine[]): OrderTotals {
  const subtotal = lines.reduce((sum, { line, config }) => sum + config.listPrice * line.qty, 0);
  const offers = summariseOffers(
    lines.map(({ line, config }) => ({ offers: config.offers, qty: line.qty })),
  );
  return { subtotal, offers, total: subtotal - offers.reduce((sum, o) => sum + o.amount, 0) };
}

export const ORDER_STATUSES = [
  "Placed",
  "Confirmed",
  "Out for delivery",
  "Delivered",
  "Cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

/** The four steps of the customer's status timeline. */
export const TIMELINE: OrderStatus[] = ["Placed", "Confirmed", "Out for delivery", "Delivered"];

/** Position on the timeline; -1 for a cancelled order (no step is reached). */
export function timelineIndex(status: OrderStatus): number {
  return TIMELINE.indexOf(status);
}

/** One bought item, frozen as it was when the order was placed. */
export interface OrderItem {
  slug: string;
  name: string;
  typeLabel: string;
  options: { label: string; value: string }[];
  /** The exact photo of the configuration. */
  photoPath: string;
  /** Flip the photo (chaise on the left). */
  mirror: boolean;
  qty: number;
  /** Per unit, before offers. */
  listPrice: number;
  /** Per unit, after offers. */
  unitPrice: number;
  /** Offers applied to one unit. */
  offers: AppliedOffer[];
}

export interface OrderContact {
  name: string;
  phone: string;
  email: string;
}

export interface OrderAddress {
  line: string;
  city: string;
  pincode: string;
}

export interface Order extends OrderTotals {
  /** "PP-" and five digits. */
  id: string;
  /** ISO date and time the order was placed. */
  date: string;
  /** Email of the signed-in customer account, or null for a guest order. */
  customerEmail: string | null;
  customer: OrderContact;
  address: OrderAddress;
  items: OrderItem[];
  payment: string;
  status: OrderStatus;
}

export function buildOrder(input: {
  id: string;
  date: string;
  lines: ResolvedLine[];
  customer: OrderContact;
  address: OrderAddress;
  payment: string;
  customerEmail: string | null;
}): Order {
  return {
    id: input.id,
    date: input.date,
    customerEmail: input.customerEmail,
    customer: input.customer,
    address: input.address,
    items: input.lines.map(({ line, config }) => ({
      slug: line.slug,
      name: config.product.name,
      typeLabel: config.typeLabel,
      options: config.options,
      photoPath: config.imagePath,
      mirror: config.mirror,
      qty: line.qty,
      listPrice: config.listPrice,
      unitPrice: config.unitPrice,
      offers: config.offers,
    })),
    ...orderTotals(input.lines),
    payment: input.payment,
    status: "Placed",
  };
}

export function itemCount(order: Order): number {
  return order.items.reduce((n, i) => n + i.qty, 0);
}

export function withStatus(orders: Order[], id: string, status: OrderStatus): Order[] {
  return orders.map((o) => (o.id === id ? { ...o, status } : o));
}

/** Orders placed while signed in to this customer account, newest first. */
export function ordersOf(orders: Order[], email: string): Order[] {
  return orders.filter((o) => o.customerEmail === email);
}

/** Admin list filter: status ("All" for any) and a search over order ID and customer name. */
export function filterOrders(orders: Order[], status: string, q: string): Order[] {
  const needle = q.trim().toLowerCase();
  return orders.filter(
    (o) =>
      (status === "All" || o.status === status) &&
      (needle === "" ||
        o.id.toLowerCase().includes(needle) ||
        o.customer.name.toLowerCase().includes(needle)),
  );
}

const NO_ORDERS: Order[] = [];

/** Newest first. */
export const ordersStore = createLocalStore<Order[]>("pp-orders-v1", NO_ORDERS);
