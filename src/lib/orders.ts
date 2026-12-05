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

/** Shipping is free when the goods (after offers) cost more than this. */
export const FREE_SHIPPING_ABOVE = 5000;
export const SHIPPING_FEE = 499;

export function shippingFor(goods: number): number {
  return goods <= 0 || goods > FREE_SHIPPING_ABOVE ? 0 : SHIPPING_FEE;
}

export interface OrderTotals {
  /** Before offers. */
  subtotal: number;
  /** One row per applied offer, with its total rupees off. */
  offers: AppliedOffer[];
  shipping: number;
  /** What the customer pays: subtotal, minus offers, plus shipping. */
  total: number;
}

export function orderTotals(lines: ResolvedLine[]): OrderTotals {
  const subtotal = lines.reduce((sum, { line, config }) => sum + config.listPrice * line.qty, 0);
  const offers = summariseOffers(
    lines.map(({ line, config }) => ({ offers: config.offers, qty: line.qty })),
  );
  const goods = subtotal - offers.reduce((sum, o) => sum + o.amount, 0);
  const shipping = shippingFor(goods);
  return { subtotal, offers, shipping, total: goods + shipping };
}

export const ORDER_STATUSES = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "failed",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  paid: "Paid",
  processing: "Processing",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
  failed: "Failed",
};

/** The four steps of the customer's status timeline. */
export const TIMELINE: OrderStatus[] = ["paid", "processing", "shipped", "delivered"];

/** Position on the timeline; -1 when no step is reached (pending, cancelled, refunded, failed). */
export function timelineIndex(status: OrderStatus): number {
  return TIMELINE.indexOf(status);
}

/** What the admin may move an order to: paid → processing → shipped → delivered, or cancelled. */
export function nextStatuses(status: OrderStatus): OrderStatus[] {
  switch (status) {
    case "pending":
      return ["cancelled"];
    case "paid":
      return ["processing", "cancelled"];
    case "processing":
      return ["shipped", "cancelled"];
    case "shipped":
      return ["delivered", "cancelled"];
    default:
      return [];
  }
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
  /** Which gateway took (or will take) the payment; the payment itself is in `payments.ts`. */
  paymentProvider: string;
  status: OrderStatus;
  /** True while this order holds stock; makes taking and restoring stock happen once. */
  stockTaken: boolean;
}

export function buildOrder(input: {
  id: string;
  date: string;
  lines: ResolvedLine[];
  customer: OrderContact;
  address: OrderAddress;
  paymentProvider: string;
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
    paymentProvider: input.paymentProvider,
    status: "pending",
    stockTaken: false,
  };
}

export function itemCount(order: Order): number {
  return order.items.reduce((n, i) => n + i.qty, 0);
}

/** Orders placed while signed in to this customer account, newest first. */
export function ordersOf(orders: Order[], email: string): Order[] {
  return orders.filter((o) => o.customerEmail === email);
}

/** Admin list filter: status ("all" for any) and a search over order number and customer name. */
export function filterOrders(orders: Order[], status: string, q: string): Order[] {
  const needle = q.trim().toLowerCase();
  return orders.filter(
    (o) =>
      (status === "all" || o.status === status) &&
      (needle === "" ||
        o.id.toLowerCase().includes(needle) ||
        o.customer.name.toLowerCase().includes(needle)),
  );
}

const NO_ORDERS: Order[] = [];

/** Newest first. v2: orders carry shipping and the payment statuses. */
export const ordersStore = createLocalStore<Order[]>("pp-orders-v2", NO_ORDERS);
