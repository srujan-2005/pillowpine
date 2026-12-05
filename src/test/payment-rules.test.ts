import { webcrypto } from "node:crypto";
import { describe, expect, it } from "vitest";

import { getProduct } from "@/data/products";
import { mergeCatalogue, NO_OVERRIDES } from "@/lib/catalogue";
import { defaultSelection } from "@/lib/config";
import { constantTimeEqual, createDemoProvider, hmacSha256Hex } from "@/lib/paymentProvider";
import {
  cancelUnpaid,
  changeStatus,
  createOrder,
  EMPTY_DB,
  eventsOf,
  markPaid,
  orderView,
  paymentOf,
  placeCod,
  recordAttempt,
  refund,
  settlePending,
  stockOf,
  type CreateOrderInput,
  type Db,
} from "@/lib/payments";

// The test browser has no Web Crypto signing; Node's is the same API.
if (!globalThis.crypto?.subtle) Object.defineProperty(globalThis, "crypto", { value: webcrypto });

const catalogue = mergeCatalogue(NO_OVERRIDES);
const T0 = "2026-12-05T07:00:00.000Z";
const at = (seconds: number) => new Date(new Date(T0).getTime() + seconds * 1000).toISOString();

const details = {
  name: "Arjun Rao",
  phone: "9845012345",
  email: "customer@pillowandpine.demo",
  address: "24, 12th Main Road, Indiranagar",
  city: "Bengaluru",
  pincode: "560038",
};

function line(slug: string, qty: number) {
  const product = getProduct(slug);
  if (!product) throw new Error(`no product ${slug}`);
  return { key: slug, slug, selection: defaultSelection(product), qty };
}

function input(over: Partial<CreateOrderInput> = {}): CreateOrderInput {
  return {
    lines: [line("chair-office", 2)],
    details,
    customerEmail: "customer@pillowandpine.demo",
    catalogue,
    now: T0,
    orderId: "PP-10234",
    paymentId: "pmt_1",
    gatewayOrderId: "gw_order_1",
    provider: "demo",
    ...over,
  };
}

function placed(over: Partial<CreateOrderInput> = {}, db: Db = EMPTY_DB) {
  const result = createOrder(db, input(over));
  if (!result.ok) throw new Error(result.error);
  return result;
}

describe("create-order", () => {
  it("prices the cart from the catalogue, in paise, and saves a pending order with a created payment", () => {
    const r = placed();
    expect(r.amount).toBe(15900 * 2 * 100);
    expect(r.prefill).toEqual({ name: "Arjun Rao", email: "customer@pillowandpine.demo", phone: "9845012345" });
    expect(r.db.orders[0]).toMatchObject({ id: "PP-10234", status: "pending", total: 31800, paymentProvider: "demo" });
    expect(r.db.payments[0]).toMatchObject({ orderId: "PP-10234", gatewayOrderId: "gw_order_1", status: "created", amount: 3180000 });
    expect(r.db.events.map((e) => e.event)).toEqual(["created"]);
    expect(stockOf(r.db.stock, "chair-office")).toBe(5);
  });

  it("ignores a price sent by the page", () => {
    const tampered = { ...line("chair-office", 1), price: 1, unitPrice: 1, total: 1 };
    expect(placed({ lines: [tampered] }).amount).toBe(1590000);
  });

  it("rejects a bad pincode or phone, an empty cart and more units than are in stock", () => {
    expect(createOrder(EMPTY_DB, input({ details: { ...details, pincode: "5600" } })).ok).toBe(false);
    expect(createOrder(EMPTY_DB, input({ details: { ...details, phone: "12345" } })).ok).toBe(false);
    expect(createOrder(EMPTY_DB, input({ lines: [] })).ok).toBe(false);
    const short = createOrder({ ...EMPTY_DB, stock: { "chair-office": 1 } }, input());
    expect(short).toEqual({ ok: false, error: "Only 1 of Form Office Chair left in stock." });
  });
});

describe("MARK-PAID", () => {
  it("captures once: order paid, stock down by the quantity, and a second run changes nothing", () => {
    const first = markPaid(placed().db, "pmt_1", at(5));
    expect(first.won).toBe(true);
    expect(first.db.orders[0]?.status).toBe("paid");
    expect(first.db.payments[0]?.status).toBe("captured");
    expect(stockOf(first.db.stock, "chair-office")).toBe(3);

    const second = markPaid(first.db, "pmt_1", at(6));
    expect(second.won).toBe(false);
    expect(second.db).toBe(first.db);
    expect(stockOf(second.db.stock, "chair-office")).toBe(3);
    expect(first.db.events.filter((e) => e.event === "captured")).toHaveLength(1);
  });

  it("a failed attempt keeps the order pending with a reason, and a retry can still be captured", () => {
    const failed = recordAttempt(
      placed().db,
      "gw_order_1",
      "upi",
      { kind: "failure", gatewayPaymentId: "pay_demo_a", reason: "Wrong UPI PIN" },
      at(2),
    );
    expect(failed.orders[0]?.status).toBe("pending");
    expect(failed.payments[0]).toMatchObject({ status: "failed", failureReason: "Wrong UPI PIN", method: "upi" });
    expect(stockOf(failed.stock, "chair-office")).toBe(5);
    const order = failed.orders[0];
    if (!order) throw new Error("no order");
    expect(orderView(order, failed.payments[0])).toBe("failed");
    expect(failed.events.map((e) => e.event)).toEqual(["created", "attempted", "failed"]);

    const retried = markPaid(failed, "pmt_1", at(9));
    expect(retried.won).toBe(true);
    expect(retried.db.payments[0]).toMatchObject({ status: "captured", failureReason: null });
  });
});

describe("pending payments", () => {
  const pending = recordAttempt(placed().db, "gw_order_1", "upi", { kind: "pending", gatewayPaymentId: "pay_demo_p" }, at(0));

  it("show as confirming and are not captured before 15 seconds", () => {
    const order = pending.orders[0];
    if (!order) throw new Error("no order");
    expect(orderView(order, pending.payments[0])).toBe("confirming");
    expect(settlePending(pending, at(14)).won).toBe(false);
  });

  it("are captured by the check after 15 seconds", () => {
    const settled = settlePending(pending, at(15));
    expect(settled.won).toBe(true);
    expect(settled.db.orders[0]?.status).toBe("paid");
    expect(stockOf(settled.db.stock, "chair-office")).toBe(3);
    expect(settlePending(settled.db, at(30)).won).toBe(false);
  });
});

describe("signature", () => {
  const provider = createDemoProvider("test-secret");

  it("is HMAC-SHA256 of gateway_order_id|gateway_payment_id with the gateway secret", async () => {
    const paid = await provider.pay({ gatewayOrderId: "gw_order_1", method: "upi", outcome: "success" });
    if (paid.kind !== "success") throw new Error("expected success");
    expect(paid.gatewayPaymentId).toMatch(/^pay_demo_/);
    expect(paid.signature).toBe(await hmacSha256Hex(`gw_order_1|${paid.gatewayPaymentId}`, "test-secret"));
    expect(await provider.verifySignature(paid)).toBe(true);
  });

  it("rejects a tampered signature, payment ID or a signature made with another secret", async () => {
    const paid = await provider.pay({ gatewayOrderId: "gw_order_1", method: "card", outcome: "success" });
    if (paid.kind !== "success") throw new Error("expected success");
    const flipped = paid.signature.slice(0, -1) + (paid.signature.endsWith("0") ? "1" : "0");
    expect(await provider.verifySignature({ ...paid, signature: flipped })).toBe(false);
    expect(await provider.verifySignature({ ...paid, gatewayPaymentId: "pay_demo_other" })).toBe(false);
    expect(await createDemoProvider("other-secret").verifySignature(paid)).toBe(false);
    expect(constantTimeEqual("abc", "abc")).toBe(true);
    expect(constantTimeEqual("abc", "abcd")).toBe(false);
  });

  it("failure and pending outcomes carry no signature", async () => {
    const failed = await provider.pay({ gatewayOrderId: "gw_order_1", method: "card", outcome: "failure" });
    expect(failed).toMatchObject({ kind: "failure", reason: "Bank declined" });
    expect(await provider.pay({ gatewayOrderId: "gw_order_1", method: "upi", outcome: "pending" })).toMatchObject({ kind: "pending" });
  });
});

describe("Cash on Delivery", () => {
  it("is allowed under ₹50,000: the order is confirmed without an online payment and takes stock", () => {
    const cod = placeCod(placed().db, "gw_order_1", at(3));
    if (!cod.ok) throw new Error(cod.error);
    expect(cod.db.orders[0]?.status).toBe("processing");
    expect(cod.db.payments[0]).toMatchObject({ method: "cod", status: "created" });
    expect(stockOf(cod.db.stock, "chair-office")).toBe(3);
    const delivered = changeStatus(changeStatus(cod.db, "PP-10234", "shipped", at(4)), "PP-10234", "delivered", at(5));
    expect(delivered.payments[0]?.status).toBe("captured");
  });

  it("is blocked at ₹50,000 and above", () => {
    const big = placed({ lines: [line("chair-office", 4)] });
    expect(big.db.orders[0]?.total).toBe(63600);
    expect(placeCod(big.db, "gw_order_1", at(3)).ok).toBe(false);
  });
});

describe("admin", () => {
  const paid = markPaid(placed().db, "pmt_1", at(5)).db;

  it("refund marks payment and order refunded, restores stock and logs the event", () => {
    const refunded = refund(paid, "PP-10234", at(60));
    expect(refunded.ok).toBe(true);
    expect(refunded.db.orders[0]?.status).toBe("refunded");
    expect(refunded.db.payments[0]?.status).toBe("refunded");
    expect(stockOf(refunded.db.stock, "chair-office")).toBe(5);
    const payment = paymentOf(refunded.db.payments, "PP-10234");
    expect(eventsOf(refunded.db.events, payment?.id ?? "").map((e) => e.event)).toEqual(["created", "captured", "refunded"]);
    // A second refund does nothing.
    const again = refund(refunded.db, "PP-10234", at(61));
    expect(again.ok).toBe(false);
    expect(stockOf(again.db.stock, "chair-office")).toBe(5);
  });

  it("only a captured payment can be refunded", () => {
    expect(refund(placed().db, "PP-10234", at(1)).ok).toBe(false);
  });

  it("status moves only one allowed step, and cancelling returns the stock", () => {
    expect(changeStatus(paid, "PP-10234", "delivered", at(6))).toBe(paid);
    const processing = changeStatus(paid, "PP-10234", "processing", at(6));
    expect(processing.orders[0]?.status).toBe("processing");
    const cancelled = changeStatus(processing, "PP-10234", "cancelled", at(7));
    expect(cancelled.orders[0]?.status).toBe("cancelled");
    expect(stockOf(cancelled.stock, "chair-office")).toBe(5);
  });

  it("closing the payment window cancels an unpaid order but never a paid one", () => {
    expect(cancelUnpaid(placed().db, "PP-10234").orders[0]?.status).toBe("cancelled");
    expect(cancelUnpaid(paid, "PP-10234")).toBe(paid);
  });
});
