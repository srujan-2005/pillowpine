// Orders, payments, payment events and stock: the rules a server would own. This store has
// no backend, so they run in the browser on one `Db` value; every rule is a pure function
// of it (tested in src/test/payment-rules.test.ts), and `paymentApi` at the bottom is the
// thin layer that loads, changes and saves it. Gateway calls go through paymentProvider.ts.
import { cart, type CartLine } from "@/lib/cart";
import { catalogueStore, mergeCatalogue, type Catalogue } from "@/lib/catalogue";
import { validateCheckout, type CheckoutValues } from "@/lib/checkout";
import { createLocalStore } from "@/lib/localStore";
import {
  buildOrder,
  nextStatuses,
  ordersStore,
  orderTotals,
  resolveLines,
  type Order,
  type OrderItem,
  type OrderStatus,
} from "@/lib/orders";
import {
  createDemoProvider,
  randomHex,
  type GatewayPayResult,
  type PayMethod,
  type PaymentProvider,
  type PayOutcome,
} from "@/lib/paymentProvider";

export type PaymentStatus = "created" | "captured" | "failed" | "refunded";
export type PaymentEventName = "created" | "attempted" | "captured" | "failed" | "refunded";

export interface Payment {
  id: string;
  /** One payment per order. */
  orderId: string;
  gatewayOrderId: string;
  /** Of the latest attempt. */
  gatewayPaymentId: string | null;
  method: PayMethod | null;
  /** Integer paise. */
  amount: number;
  status: PaymentStatus;
  failureReason: string | null;
  createdAt: string;
  /** Set while the gateway has the payment but has not confirmed it yet. */
  pendingSince: string | null;
}

export interface PaymentEvent {
  paymentId: string;
  event: PaymentEventName;
  details: Record<string, string | number>;
  createdAt: string;
}

/** Units left per product slug; a product with no entry has DEFAULT_STOCK. */
export type Stock = Record<string, number>;
export const DEFAULT_STOCK = 5;
export function stockOf(stock: Stock, slug: string): number {
  return stock[slug] ?? DEFAULT_STOCK;
}

export interface Db {
  orders: Order[];
  payments: Payment[];
  events: PaymentEvent[];
  stock: Stock;
}

export const EMPTY_DB: Db = { orders: [], payments: [], events: [], stock: {} };

/** Cash on Delivery is only for orders under this many rupees. */
export const COD_LIMIT = 50000;
/** A pending payment is confirmed this long after the gateway took it. */
export const PENDING_CAPTURE_MS = 15000;

export const METHOD_LABEL: Record<PayMethod, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Netbanking",
  cod: "Cash on Delivery",
};

export function paymentStatusLabel(p: Payment | undefined): string {
  if (!p) return "—";
  if (p.status === "created") return p.method === "cod" ? "Pay on delivery" : "Awaiting payment";
  return { captured: "Captured", failed: "Failed", refunded: "Refunded" }[p.status];
}

export function paymentOf(payments: Payment[], orderId: string): Payment | undefined {
  return payments.find((p) => p.orderId === orderId);
}

/** Oldest first. */
export function eventsOf(events: PaymentEvent[], paymentId: string): PaymentEvent[] {
  return events.filter((e) => e.paymentId === paymentId);
}

/** What the order page says about an order. */
export type OrderView = "confirmed" | "confirming" | "failed" | "unpaid" | "cancelled" | "refunded";

export function orderView(order: Order, payment: Payment | undefined): OrderView {
  if (order.status === "cancelled") return "cancelled";
  if (order.status === "refunded") return "refunded";
  if (order.status !== "pending" && order.status !== "failed") return "confirmed";
  if (payment?.status === "failed") return "failed";
  return payment?.pendingSince ? "confirming" : "unpaid";
}

/** 7 and 14 days after the order was placed, as ISO dates. */
export function deliveryWindow(orderDate: string): [string, string] {
  const start = new Date(orderDate).getTime();
  const day = 24 * 60 * 60 * 1000;
  return [new Date(start + 7 * day).toISOString(), new Date(start + 14 * day).toISOString()];
}

// ── Small helpers ──

const event = (
  paymentId: string,
  name: PaymentEventName,
  now: string,
  details: Record<string, string | number> = {},
): PaymentEvent => ({ paymentId, event: name, details, createdAt: now });

function moveStock(stock: Stock, items: OrderItem[], direction: 1 | -1): Stock {
  const next = { ...stock };
  for (const item of items) next[item.slug] = stockOf(next, item.slug) + direction * item.qty;
  return next;
}

const patchOrder = (orders: Order[], id: string, patch: Partial<Order>) =>
  orders.map((o) => (o.id === id ? { ...o, ...patch } : o));
const patchPayment = (payments: Payment[], id: string, patch: Partial<Payment>) =>
  payments.map((p) => (p.id === id ? { ...p, ...patch } : p));

// ── create-order ──

export interface CreateOrderInput {
  /** Slug, configuration and quantity only: prices are never accepted from the page. */
  lines: CartLine[];
  details: CheckoutValues;
  customerEmail: string | null;
  catalogue: Pick<Catalogue, "getStoreProduct" | "categories">;
  now: string;
  orderId: string;
  paymentId: string;
  gatewayOrderId: string;
  provider: string;
}

export type CreateOrderResult =
  | {
      ok: true;
      db: Db;
      orderNumber: string;
      gatewayOrderId: string;
      /** Integer paise. */
      amount: number;
      prefill: { name: string; email: string; phone: string };
    }
  | { ok: false; error: string };

/** Prices the cart again from the catalogue, checks the address and stock, then saves a pending order. */
export function createOrder(db: Db, input: CreateOrderInput): CreateOrderResult {
  if (Object.keys(validateCheckout(input.details)).length > 0) {
    return { ok: false, error: "Check your delivery details." };
  }
  const lines = resolveLines(input.lines, input.catalogue).filter((l) => l.line.qty > 0);
  if (lines.length === 0) return { ok: false, error: "Your cart is empty." };

  const wanted = new Map<string, { name: string; qty: number }>();
  for (const { line, config } of lines) {
    const entry = wanted.get(line.slug) ?? { name: config.product.name, qty: 0 };
    wanted.set(line.slug, { ...entry, qty: entry.qty + line.qty });
  }
  for (const [slug, { name, qty }] of wanted) {
    const left = Math.max(0, stockOf(db.stock, slug));
    if (qty > left) {
      return { ok: false, error: left === 0 ? `${name} is out of stock.` : `Only ${left} of ${name} left in stock.` };
    }
  }

  const customer = {
    name: input.details.name.trim(),
    phone: input.details.phone.trim(),
    email: input.details.email.trim(),
  };
  const order = buildOrder({
    id: input.orderId,
    date: input.now,
    lines,
    customer,
    address: {
      line: input.details.address.trim(),
      city: input.details.city.trim(),
      pincode: input.details.pincode.trim(),
    },
    paymentProvider: input.provider,
    customerEmail: input.customerEmail,
  });
  const payment: Payment = {
    id: input.paymentId,
    orderId: order.id,
    gatewayOrderId: input.gatewayOrderId,
    gatewayPaymentId: null,
    method: null,
    amount: order.total * 100,
    status: "created",
    failureReason: null,
    createdAt: input.now,
    pendingSince: null,
  };
  return {
    ok: true,
    db: {
      ...db,
      orders: [order, ...db.orders],
      payments: [payment, ...db.payments],
      events: [...db.events, event(payment.id, "created", input.now, { amount: payment.amount })],
    },
    orderNumber: order.id,
    gatewayOrderId: payment.gatewayOrderId,
    amount: payment.amount,
    prefill: customer,
  };
}

// ── demo-gateway-pay bookkeeping ──

/** The payment for a gateway order, only while its order can still be paid. */
function payable(db: Db, gatewayOrderId: string): Payment | undefined {
  const payment = db.payments.find((p) => p.gatewayOrderId === gatewayOrderId);
  const order = payment && db.orders.find((o) => o.id === payment.orderId);
  if (!payment || order?.status !== "pending") return undefined;
  return payment.status === "created" || payment.status === "failed" ? payment : undefined;
}

/** Saves what the gateway answered to one attempt; a failure leaves the order pending for a retry. */
export function recordAttempt(
  db: Db,
  gatewayOrderId: string,
  method: PayMethod,
  result: GatewayPayResult,
  now: string,
): Db {
  const payment = payable(db, gatewayOrderId);
  if (!payment) return db;
  const events = [
    ...db.events,
    event(payment.id, "attempted", now, { method, gateway_payment_id: result.gatewayPaymentId }),
  ];
  const base = { gatewayPaymentId: result.gatewayPaymentId, method };
  if (result.kind === "failure") {
    return {
      ...db,
      payments: patchPayment(db.payments, payment.id, {
        ...base,
        status: "failed",
        failureReason: result.reason,
        pendingSince: null,
      }),
      events: [...events, event(payment.id, "failed", now, { reason: result.reason })],
    };
  }
  return {
    ...db,
    payments: patchPayment(db.payments, payment.id, {
      ...base,
      status: "created",
      failureReason: null,
      pendingSince: result.kind === "pending" ? now : null,
    }),
    events,
  };
}

// ── MARK-PAID ──

/**
 * Idempotent: only a created or failed payment becomes captured, and only that one winning
 * change marks the order paid and takes stock. Calling it again changes nothing.
 */
export function markPaid(db: Db, paymentId: string, now: string): { db: Db; won: boolean } {
  const payment = db.payments.find((p) => p.id === paymentId);
  const order = payment && db.orders.find((o) => o.id === payment.orderId);
  if (!payment || !order) return { db, won: false };
  if (payment.status !== "created" && payment.status !== "failed") return { db, won: false };
  if (order.status !== "pending") return { db, won: false };
  return {
    won: true,
    db: {
      orders: patchOrder(db.orders, order.id, { status: "paid", stockTaken: true }),
      payments: patchPayment(db.payments, payment.id, {
        status: "captured",
        failureReason: null,
        pendingSince: null,
      }),
      events: [
        ...db.events,
        event(payment.id, "captured", now, { gateway_payment_id: payment.gatewayPaymentId ?? "" }),
      ],
      stock: order.stockTaken ? db.stock : moveStock(db.stock, order.items, -1),
    },
  };
}

/** The on-poll check: pending payments older than 15 seconds are captured. */
export function settlePending(db: Db, now: string): { db: Db; won: boolean } {
  let next = db;
  let won = false;
  for (const p of db.payments) {
    if (p.status !== "created" || !p.pendingSince) continue;
    if (new Date(now).getTime() - new Date(p.pendingSince).getTime() < PENDING_CAPTURE_MS) continue;
    const result = markPaid(next, p.id, now);
    next = result.db;
    won = won || result.won;
  }
  return { db: next, won };
}

// ── Cash on Delivery ──

export function placeCod(db: Db, gatewayOrderId: string, now: string): { ok: true; db: Db } | { ok: false; error: string } {
  const payment = payable(db, gatewayOrderId);
  const order = payment && db.orders.find((o) => o.id === payment.orderId);
  if (!payment || !order) return { ok: false, error: "This order can no longer be paid." };
  if (order.total >= COD_LIMIT) {
    return { ok: false, error: "Cash on Delivery is only available for orders under ₹50,000." };
  }
  return {
    ok: true,
    db: {
      orders: patchOrder(db.orders, order.id, { status: "processing", stockTaken: true }),
      payments: patchPayment(db.payments, payment.id, {
        method: "cod",
        status: "created",
        gatewayPaymentId: null,
        failureReason: null,
        pendingSince: null,
      }),
      events: [...db.events, event(payment.id, "attempted", now, { method: "cod", note: "Pay on delivery" })],
      stock: order.stockTaken ? db.stock : moveStock(db.stock, order.items, -1),
    },
  };
}

// ── Admin ──

/** A captured payment and its order become refunded, and the stock comes back. */
export function refund(db: Db, orderId: string, now: string): { db: Db; ok: boolean } {
  const order = db.orders.find((o) => o.id === orderId);
  const payment = paymentOf(db.payments, orderId);
  if (!order || payment?.status !== "captured") return { db, ok: false };
  return {
    ok: true,
    db: {
      orders: patchOrder(db.orders, orderId, { status: "refunded", stockTaken: false }),
      payments: patchPayment(db.payments, payment.id, { status: "refunded" }),
      events: [...db.events, event(payment.id, "refunded", now, { amount: payment.amount })],
      stock: order.stockTaken ? moveStock(db.stock, order.items, 1) : db.stock,
    },
  };
}

/** Only the allowed next steps; cancelling returns the stock, delivering a COD order captures it. */
export function changeStatus(db: Db, orderId: string, status: OrderStatus, now: string): Db {
  const order = db.orders.find((o) => o.id === orderId);
  if (!order || !nextStatuses(order.status).includes(status)) return db;
  const payment = paymentOf(db.payments, orderId);
  if (status === "cancelled") {
    return {
      ...db,
      orders: patchOrder(db.orders, orderId, { status, stockTaken: false }),
      stock: order.stockTaken ? moveStock(db.stock, order.items, 1) : db.stock,
    };
  }
  const collectCod = status === "delivered" && payment?.method === "cod" && payment.status === "created";
  return {
    ...db,
    orders: patchOrder(db.orders, orderId, { status }),
    payments: collectCod ? patchPayment(db.payments, payment.id, { status: "captured" }) : db.payments,
    events: collectCod
      ? [...db.events, event(payment.id, "captured", now, { method: "cod", note: "Paid on delivery" })]
      : db.events,
  };
}

/** The customer closed the payment window: an unpaid order is cancelled. */
export function cancelUnpaid(db: Db, orderId: string): Db {
  const order = db.orders.find((o) => o.id === orderId);
  const payment = paymentOf(db.payments, orderId);
  if (order?.status !== "pending" || payment?.pendingSince) return db;
  return { ...db, orders: patchOrder(db.orders, orderId, { status: "cancelled" }) };
}

// ── Browser storage and the calls the pages make ──

const NO_PAYMENTS: Pick<Db, "payments" | "events"> = { payments: [], events: [] };
const NO_STOCK: Stock = {};

export const paymentsStore = createLocalStore<Pick<Db, "payments" | "events">>("pp-payments-v1", NO_PAYMENTS);
export const stockStore = createLocalStore<Stock>("pp-stock-v1", NO_STOCK);

function load(): Db {
  return { orders: ordersStore.get(), ...paymentsStore.get(), stock: stockStore.get() };
}

function save(before: Db, after: Db) {
  if (after.orders !== before.orders) ordersStore.set(after.orders);
  if (after.payments !== before.payments || after.events !== before.events) {
    paymentsStore.set({ payments: after.payments, events: after.events });
  }
  if (after.stock !== before.stock) stockStore.set(after.stock);
}

const SECRET_KEY = "pp-demo-gateway-secret";
let provider: PaymentProvider | null = null;

/** DEMO_GATEWAY_SECRET: a random string made once per browser. A real gateway keeps it on a server. */
function getProvider(): PaymentProvider {
  if (provider) return provider;
  let secret: string | null = null;
  try {
    secret = window.localStorage.getItem(SECRET_KEY);
    if (!secret) {
      secret = randomHex(32);
      window.localStorage.setItem(SECRET_KEY, secret);
    }
  } catch {
    secret = secret ?? randomHex(32);
  }
  provider = createDemoProvider(secret);
  return provider;
}

function newOrderNumber(taken: Order[]): string {
  for (;;) {
    const id = `PP-${String(Math.floor(Math.random() * 100000)).padStart(5, "0")}`;
    if (!taken.some((o) => o.id === id)) return id;
  }
}

const nowIso = () => new Date().toISOString();

export const paymentApi = {
  /** create-order */
  async createOrder(lines: CartLine[], details: CheckoutValues, customerEmail: string | null) {
    const db = load();
    const gateway = getProvider();
    const catalogue = mergeCatalogue(catalogueStore.get());
    const orderId = newOrderNumber(db.orders);
    // The amount sent to the gateway is priced here from the catalogue, not by the page.
    const amount = orderTotals(resolveLines(lines, catalogue)).total * 100;
    const { gatewayOrderId } = await gateway.createGatewayOrder({ amount, receipt: orderId });
    const result = createOrder(db, {
      lines,
      details,
      customerEmail,
      catalogue,
      now: nowIso(),
      orderId,
      paymentId: `pmt_${randomHex()}`,
      gatewayOrderId,
      provider: gateway.name,
    });
    if (result.ok) save(db, result.db);
    return result;
  },

  /** demo-gateway-pay */
  async pay(input: { gatewayOrderId: string; method: PayMethod; outcome: PayOutcome }) {
    const result = await getProvider().pay(input);
    const db = load();
    save(db, recordAttempt(db, input.gatewayOrderId, input.method, result, nowIso()));
    return result;
  },

  /** verify-payment: rejects a signature that does not match, otherwise runs MARK-PAID. */
  async verify(input: { gatewayOrderId: string; gatewayPaymentId: string; signature: string }) {
    const db = load();
    const payment = db.payments.find((p) => p.gatewayOrderId === input.gatewayOrderId);
    if (!payment || payment.gatewayPaymentId !== input.gatewayPaymentId) {
      return { ok: false as const, error: "Payment could not be verified." };
    }
    if (!(await getProvider().verifySignature(input))) {
      return { ok: false as const, error: "Payment could not be verified." };
    }
    const fresh = load();
    const paid = markPaid(fresh, payment.id, nowIso());
    save(fresh, paid.db);
    if (paid.won) cart.clear();
    const order = paid.db.orders.find((o) => o.id === payment.orderId);
    return { ok: true as const, orderNumber: payment.orderId, status: order?.status ?? "pending" };
  },

  placeCod(gatewayOrderId: string) {
    const db = load();
    const result = placeCod(db, gatewayOrderId, nowIso());
    if (result.ok) {
      save(db, result.db);
      cart.clear();
    }
    return result;
  },

  /** The order page calls this every 3 seconds while a payment is pending. */
  poll() {
    const db = load();
    const result = settlePending(db, nowIso());
    save(db, result.db);
    if (result.won) cart.clear();
  },

  cancel(orderId: string) {
    const db = load();
    save(db, cancelUnpaid(db, orderId));
  },

  /** admin-refund */
  refund(orderId: string) {
    const db = load();
    const result = refund(db, orderId, nowIso());
    save(db, result.db);
    return result.ok;
  },

  setStatus(orderId: string, status: OrderStatus) {
    const db = load();
    save(db, changeStatus(db, orderId, status, nowIso()));
  },
};

export function usePayment(orderId: string): Payment | undefined {
  return paymentOf(paymentsStore.use().payments, orderId);
}
