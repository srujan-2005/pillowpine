import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { Button } from "@/components/Button";
import { OfferRows, OrderLines } from "@/components/OrderLines";
import { useSession } from "@/lib/auth";
import { cart, useCartLines } from "@/lib/cart";
import { useCatalogue } from "@/lib/catalogue";
import {
  newOrderId,
  validateCheckout,
  type CheckoutField,
  type CheckoutValues,
} from "@/lib/checkout";
import { customerStore, defaultAddress } from "@/lib/customer";
import { formatINR } from "@/lib/format";
import { buildOrder, ordersStore, orderTotals, resolveLines } from "@/lib/orders";
import { EmptyCart } from "@/routes/cart";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Pillow & Pine" },
      { name: "description", content: "Guest checkout for your Pillow & Pine order." },
      { property: "og:title", content: "Checkout — Pillow & Pine" },
      { property: "og:description", content: "Guest checkout for your Pillow & Pine order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckoutPage,
});

const FIELDS: { id: CheckoutField; label: string; type: string; autoComplete: string; wide?: boolean }[] = [
  { id: "name", label: "Name", type: "text", autoComplete: "name", wide: true },
  { id: "phone", label: "Phone", type: "tel", autoComplete: "tel" },
  { id: "email", label: "Email", type: "email", autoComplete: "email" },
  { id: "address", label: "Address", type: "text", autoComplete: "street-address", wide: true },
  { id: "city", label: "City", type: "text", autoComplete: "address-level2" },
  { id: "pincode", label: "Pincode", type: "text", autoComplete: "postal-code" },
];

const PAYMENTS = ["UPI", "Card", "Pay on delivery"];

function CheckoutPage() {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const lines = resolveLines(useCartLines(), useCatalogue());
  const session = useSession();
  const profile = customerStore.use();
  const { subtotal, offers, total } = orderTotals(lines);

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
  const [payment, setPayment] = useState("UPI");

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
    const existing = ordersStore.get();
    let id = newOrderId();
    while (existing.some((o) => o.id === id)) id = newOrderId();
    const order = buildOrder({
      id,
      date: new Date().toISOString(),
      lines,
      customer: {
        name: values.name.trim(),
        phone: values.phone.trim(),
        email: values.email.trim(),
      },
      address: {
        line: values.address.trim(),
        city: values.city.trim(),
        pincode: values.pincode.trim(),
      },
      payment,
      // Linked to the account when a customer is signed in; guests stay unlinked.
      customerEmail: session?.role === "customer" ? session.email : null,
    });
    ordersStore.set([order, ...existing]);
    void navigate({ to: "/order/$orderId", params: { orderId: id } }).then(() => cart.clear());
  };

  return (
    <div className="container-page mt-12">
      <h1 className="text-h1">Checkout</h1>
      {!hydrated ? (
        <div className="min-h-64" />
      ) : lines.length === 0 ? (
        <EmptyCart />
      ) : (
        <form
          onSubmit={onSubmit}
          noValidate
          className="mt-10 grid grid-cols-1 items-start gap-16 lg:grid-cols-[minmax(0,1fr)_440px]"
        >
          <div>
            <h2 className="text-h3">Delivery details</h2>
            <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
              {FIELDS.map((f) => {
                const error = errors[f.id];
                return (
                  <div key={f.id} className={f.wide ? "sm:col-span-2" : ""}>
                    <label htmlFor={f.id} className="text-label mb-2 block">
                      {f.label}
                    </label>
                    <input
                      id={f.id}
                      name={f.id}
                      type={f.type}
                      autoComplete={f.autoComplete}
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

            <h2 className="text-h3 mt-12">Payment</h2>
            <div className="mt-6 space-y-2" role="radiogroup" aria-label="Payment">
              {PAYMENTS.map((p) => (
                <label
                  key={p}
                  className={`flex cursor-pointer items-center gap-3 rounded-btn border px-4 py-3 transition-colors duration-150 ${payment === p ? "border-pine bg-tile text-pine" : "border-line hover:border-pine"}`}
                >
                  <input
                    type="radio"
                    name="payment"
                    value={p}
                    checked={payment === p}
                    onChange={() => setPayment(p)}
                    className="size-4 accent-pine"
                  />
                  {p}
                </label>
              ))}
            </div>
          </div>

          <aside className="rounded-box bg-tile p-6" aria-label="Order summary">
            <h2 className="text-h3">Order summary</h2>
            <div className="mt-4">
              <OrderLines lines={lines} />
            </div>
            <dl className="mt-4 space-y-3">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatINR(subtotal)}</dd>
              </div>
              <OfferRows offers={offers} />
              <div className="flex justify-between">
                <dt>Delivery</dt>
                <dd>Free</dd>
              </div>
              <div className="flex justify-between border-t border-line pt-3 font-medium">
                <dt>Total</dt>
                <dd>{formatINR(total)}</dd>
              </div>
            </dl>
            <Button type="submit" className="mt-6 w-full">
              Place order
            </Button>
          </aside>
        </form>
      )}
    </div>
  );
}
