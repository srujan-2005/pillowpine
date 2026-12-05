import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { OfferRows, OrderLines } from "@/components/OrderLines";
import { PaymentModal } from "@/components/PaymentModal";
import { useScrollLock } from "@/hooks/useScrollLock";
import { useSession } from "@/lib/auth";
import { useCartLines } from "@/lib/cart";
import { useCatalogue } from "@/lib/catalogue";
import { validateCheckout, type CheckoutField, type CheckoutValues } from "@/lib/checkout";
import { customerStore, defaultAddress } from "@/lib/customer";
import { formatINR } from "@/lib/format";
import { orderTotals, resolveLines } from "@/lib/orders";
import { paymentApi } from "@/lib/payments";
import { EmptyCart } from "@/routes/cart";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Pillow & Pine" },
      { name: "description", content: "Delivery details and payment for your Pillow & Pine order." },
      { property: "og:title", content: "Checkout — Pillow & Pine" },
      { property: "og:description", content: "Delivery details and payment for your Pillow & Pine order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

const FIELDS: {
  id: CheckoutField;
  label: string;
  type: string;
  autoComplete: string;
  /** Which phone keyboard to show. */
  inputMode?: "numeric";
  wide?: boolean;
}[] = [
  { id: "name", label: "Name", type: "text", autoComplete: "name", wide: true },
  { id: "phone", label: "Phone", type: "tel", autoComplete: "tel", inputMode: "numeric" },
  { id: "email", label: "Email", type: "email", autoComplete: "email" },
  { id: "address", label: "Address", type: "text", autoComplete: "street-address", wide: true },
  { id: "city", label: "City", type: "text", autoComplete: "address-level2" },
  { id: "pincode", label: "Pincode", type: "text", autoComplete: "postal-code", inputMode: "numeric" },
];

function CheckoutPage() {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const cartLines = useCartLines();
  const lines = resolveLines(cartLines, useCatalogue());
  const session = useSession();
  const profile = customerStore.use();
  const { subtotal, offers, shipping, total } = orderTotals(lines);

  const [values, setValues] = useState<CheckoutValues>({
    name: "",
    phone: "",
    email: "",
    address: "",
    city: "Bengaluru",
    pincode: "",
  });
  const [errors, setErrors] = useState<Partial<Record<CheckoutField, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  /** The order waiting in the payment window. */
  const [paying, setPaying] = useState<{ orderId: string; gatewayOrderId: string; amount: number } | null>(null);
  // The page behind the payment window does not scroll; a finished payment leaves for a new page.
  const keepScroll = useRef(true);
  useScrollLock(paying !== null, keepScroll);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  // Phone: the order summary is a closed block above the form.
  const [summaryOpen, setSummaryOpen] = useState(false);

  // A signed-in customer gets their details and default address filled in once.
  const prefilled = useRef(false);
  useEffect(() => {
    if (prefilled.current || session?.role !== "customer") return;
    prefilled.current = true;
    const address = defaultAddress(profile);
    setValues((v) => ({
      ...v,
      name: profile.name,
      phone: profile.phone.replace(/\D/g, ""),
      email: profile.email,
      ...(address
        ? {
            address: [address.line, address.area].filter(Boolean).join(", "),
            city: address.city,
            pincode: address.pincode,
          }
        : {}),
    }));
  }, [session, profile]);

  const setField = (id: CheckoutField, value: string) => {
    const next = { ...values, [id]: value };
    setValues(next);
    if (submitted) setErrors(validateCheckout(next));
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    const found = validateCheckout(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    setNotice("");
    setBusy(true);
    // Only the cart's products, choices and quantities are sent: the amount is priced again
    // from the catalogue, and linked to the account when a customer is signed in.
    void paymentApi
      .createOrder(cartLines, values, session?.role === "customer" ? session.email : null)
      .then((result) => {
        setBusy(false);
        if (!result.ok) {
          setNotice(result.error);
          return;
        }
        keepScroll.current = true;
        setPaying({ orderId: result.orderNumber, gatewayOrderId: result.gatewayOrderId, amount: result.amount });
      });
  };

  const closePayment = () => {
    if (paying) paymentApi.cancel(paying.orderId);
    setPaying(null);
    setNotice("Payment cancelled. Your cart is saved.");
  };

  return (
    <div className="container-page mt-12 max-md:mt-6">
      <h1 className="text-h1">Checkout</h1>
      {!hydrated ? (
        <div className="min-h-64" />
      ) : lines.length === 0 ? (
        <EmptyCart />
      ) : (
        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-10 grid grid-cols-1 items-start gap-16 max-md:mt-6 max-md:gap-8 lg:grid-cols-[minmax(0,1fr)_440px]"
        >
          <div className="max-md:order-2">
            <h2 className="text-h3">Delivery details</h2>
            <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 md:grid-cols-2">
              {FIELDS.map((f) => {
                const error = errors[f.id];
                return (
                  <div key={f.id} className={f.wide ? "md:col-span-2" : ""}>
                    <label htmlFor={f.id} className="text-label mb-2 block">
                      {f.label}
                    </label>
                    <input
                      id={f.id}
                      name={f.id}
                      type={f.type}
                      autoComplete={f.autoComplete}
                      inputMode={f.inputMode}
                      value={values[f.id]}
                      onChange={(e) => setField(f.id, e.target.value)}
                      aria-invalid={error ? true : undefined}
                      aria-describedby={error ? `${f.id}-error` : undefined}
                      className={`h-12 w-full rounded-btn border bg-white px-3 transition-colors duration-150 focus:border-pine focus:outline-hidden ${error ? "border-error" : "border-line"}`}
                    />
                    {error ? (
                      <p id={`${f.id}-error`} className="mt-1 text-small text-error">
                        {error}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Phone: the summary box moves above the form and the Pay button below it. */}
          <aside className="rounded-box bg-tile p-6 max-md:contents" aria-label="Order summary">
            <div className="max-md:order-1 max-md:rounded-box max-md:bg-tile max-md:px-4">
            <button
              type="button"
              aria-expanded={summaryOpen}
              aria-controls="checkout-summary"
              onClick={() => setSummaryOpen((o) => !o)}
              data-testid="summary-toggle"
              className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-4 text-left text-small font-medium md:hidden"
            >
              <span>
                {summaryOpen ? "Hide" : "Show"} order summary · {formatINR(total)}
              </span>
              <ChevronDown size={18} strokeWidth={1.5} className={summaryOpen ? "rotate-180" : ""} />
            </button>
            <div id="checkout-summary" className={summaryOpen ? "max-md:pb-4" : "max-md:hidden"}>
            <h2 className="text-h3 max-md:hidden">Order summary</h2>
            <div className="mt-4 max-md:mt-0">
              <OrderLines lines={lines} />
            </div>
            <dl className="mt-4 space-y-3">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatINR(subtotal)}</dd>
              </div>
              <OfferRows offers={offers} />
              <div className="flex justify-between">
                <dt>Shipping</dt>
                <dd>{shipping === 0 ? "Free" : formatINR(shipping)}</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 font-medium">
                <dt>Total</dt>
                <dd>{formatINR(total)}</dd>
              </div>
            </dl>
            </div>
            </div>
            <div className="max-md:order-3">
            <button
              type="submit"
              disabled={busy}
              className="mt-6 max-md:mt-0 inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-btn border border-gw-charcoal bg-gw-charcoal px-6 font-medium text-paper transition-colors duration-150 hover:border-ink hover:bg-ink disabled:cursor-not-allowed"
            >
              Pay {formatINR(total)}
            </button>
            {notice ? (
              <p role="status" className="mt-4 text-small" data-testid="checkout-notice">
                {notice}
              </p>
            ) : null}
            </div>
          </aside>
        </form>
      )}
      {paying ? (
        <PaymentModal
          orderId={paying.orderId}
          gatewayOrderId={paying.gatewayOrderId}
          amount={paying.amount}
          onClose={closePayment}
          onDone={(orderId) => {
            keepScroll.current = false;
            setPaying(null);
            void navigate({ to: "/order/$orderId", params: { orderId } });
          }}
        />
      ) : null}
    </div>
  );
}
