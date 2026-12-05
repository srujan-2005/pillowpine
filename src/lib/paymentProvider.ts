// The ONLY file that talks to a payment gateway. Today it is a demo gateway that runs in
// the browser; a real one (e.g. Razorpay) replaces `createDemoProvider` with calls to its
// own servers and keeps this interface, so the UI and the saved data do not change.
export type PayMethod = "upi" | "card" | "netbanking" | "cod";
export type PayOutcome = "success" | "failure" | "pending";

export type GatewayPayResult =
  | { kind: "success"; gatewayOrderId: string; gatewayPaymentId: string; signature: string }
  | { kind: "failure"; gatewayPaymentId: string; reason: string }
  | { kind: "pending"; gatewayPaymentId: string };

export interface PaymentProvider {
  name: string;
  /** Registers an amount (in paise) with the gateway. */
  createGatewayOrder(input: { amount: number; receipt: string }): Promise<{ gatewayOrderId: string }>;
  /** Demo only: stands in for the gateway's own servers taking the payment. */
  pay(input: { gatewayOrderId: string; method: PayMethod; outcome: PayOutcome }): Promise<GatewayPayResult>;
  verifySignature(input: {
    gatewayOrderId: string;
    gatewayPaymentId: string;
    signature: string;
  }): Promise<boolean>;
}

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/** Random lower-case hex, `bytes` bytes long. */
export function randomHex(bytes = 8): string {
  return hex(globalThis.crypto.getRandomValues(new Uint8Array(bytes)));
}

export async function hmacSha256Hex(message: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return hex(new Uint8Array(await globalThis.crypto.subtle.sign("HMAC", key, enc.encode(message))));
}

/** Compares every character whatever the result, so timing does not reveal a partial match. */
export function constantTimeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

const FAILURE_REASONS: Record<PayMethod, string> = {
  upi: "Wrong UPI PIN",
  card: "Bank declined",
  netbanking: "Payment declined on the bank page",
  cod: "Cash on Delivery is not available",
};

export function createDemoProvider(secret: string): PaymentProvider {
  const sign = (gatewayOrderId: string, gatewayPaymentId: string) =>
    hmacSha256Hex(`${gatewayOrderId}|${gatewayPaymentId}`, secret);
  return {
    name: "demo",
    createGatewayOrder: () => Promise.resolve({ gatewayOrderId: `gw_order_${randomHex()}` }),
    async pay({ gatewayOrderId, method, outcome }) {
      const gatewayPaymentId = `pay_demo_${randomHex()}`;
      if (outcome === "failure") {
        return { kind: "failure", gatewayPaymentId, reason: FAILURE_REASONS[method] };
      }
      if (outcome === "pending") return { kind: "pending", gatewayPaymentId };
      return {
        kind: "success",
        gatewayOrderId,
        gatewayPaymentId,
        signature: await sign(gatewayOrderId, gatewayPaymentId),
      };
    },
    async verifySignature({ gatewayOrderId, gatewayPaymentId, signature }) {
      return constantTimeEqual(await sign(gatewayOrderId, gatewayPaymentId), signature);
    },
  };
}
