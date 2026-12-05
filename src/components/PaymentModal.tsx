import { X } from "lucide-react";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";

import { formatPaise } from "@/lib/format";
import { COD_LIMIT, METHOD_LABEL, paymentApi } from "@/lib/payments";
import type { PayMethod, PayOutcome } from "@/lib/paymentProvider";
import { cn } from "@/lib/utils";

const TABS: PayMethod[] = ["upi", "card", "netbanking", "cod"];
// Invented names: no real bank or payment company is shown.
const BANKS = ["Cauvery Bank", "Deccan National Bank", "Nilgiri Co-operative Bank", "Coromandel Bank"];

const UPI_OUTCOMES: Record<string, PayOutcome> = {
  "success@demo": "success",
  "failure@demo": "failure",
  "pending@demo": "pending",
};
const CARD_OUTCOMES: Record<string, PayOutcome> = {
  "4111111111111111": "success",
  "4000000000000002": "failure",
};
const TEST_OTP = "123456";
const PROCESSING_MS = 1200;

type View =
  | { kind: "form" }
  | { kind: "otp"; outcome: PayOutcome }
  | { kind: "bank"; bank: string }
  | { kind: "processing" }
  | { kind: "failed"; reason: string };

const FIELD =
  "h-11 w-full rounded-btn border border-gw-charcoal/30 bg-white px-3 text-gw-charcoal transition-colors duration-150 focus:border-gw-charcoal focus:outline-hidden";
const PRIMARY =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-btn border border-gw-charcoal bg-gw-charcoal px-6 font-medium text-gw-ivory transition-colors duration-150 hover:border-gw-orange hover:bg-gw-orange disabled:cursor-not-allowed disabled:opacity-50";
const SECONDARY =
  "inline-flex h-12 w-full cursor-pointer items-center justify-center rounded-btn border border-gw-charcoal px-6 font-medium text-gw-charcoal transition-colors duration-150 hover:border-gw-orange hover:text-gw-orange";

function Labelled({ label, error, children }: { label: string; error?: string | undefined; children: ReactNode }) {
  return (
    <label className="block">
      <span className="text-label mb-2 block">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="mt-1 block text-small text-error">
          {error}
        </span>
      ) : null}
    </label>
  );
}

/** A made-up square pattern in the shape of a QR code. It encodes nothing. */
function FakeQr({ seed }: { seed: string }) {
  const size = 21;
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  const cells: ReactNode[] = [];
  const inFinder = (x: number, y: number) =>
    (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      h = Math.imul(h ^ (h >>> 13), 1274126177) + x + y;
      if (!inFinder(x, y) && (h >>> 7) % 2 === 0) cells.push(<rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" />);
    }
  }
  const finder = (x: number, y: number) => (
    <g key={`f-${x}-${y}`}>
      <path d={`M${x} ${y}h7v7h-7z M${x + 1} ${y + 1}v5h5v-5z`} fillRule="evenodd" />
      <rect x={x + 2} y={y + 2} width="3" height="3" />
    </g>
  );
  return (
    <svg
      viewBox={`-1 -1 ${size + 2} ${size + 2}`}
      className="size-[132px] max-md:size-[104px] shrink-0 rounded-btn border border-gw-charcoal/30 bg-white fill-gw-charcoal"
      role="img"
      aria-label="Demo QR code, not scannable"
    >
      {finder(0, 0)}
      {finder(size - 7, 0)}
      {finder(0, size - 7)}
      {cells}
    </svg>
  );
}

export interface PaymentModalProps {
  orderId: string;
  gatewayOrderId: string;
  /** Integer paise, as returned by create-order. */
  amount: number;
  /** The payment went through, is pending, or the order was placed as Cash on Delivery. */
  onDone: (orderId: string) => void;
  onClose: () => void;
}

/** The demo gateway's payment window. Everything in it is simulated; no money moves. */
export function PaymentModal({ orderId, gatewayOrderId, amount, onDone, onClose }: PaymentModalProps) {
  const titleId = useId();
  const dialog = useRef<HTMLDivElement>(null);
  const tabList = useRef<HTMLDivElement>(null);
  const alive = useRef(true);

  const [tab, setTab] = useState<PayMethod>("upi");
  const [view, setView] = useState<View>({ kind: "form" });
  const [error, setError] = useState("");
  const [upi, setUpi] = useState("");
  const [card, setCard] = useState({ number: "", expiry: "", cvv: "" });
  const [otp, setOtp] = useState("");
  const [bank, setBank] = useState(BANKS[0] ?? "");

  const amountLabel = formatPaise(amount);
  const codAllowed = amount < COD_LIMIT * 100;
  const busy = view.kind === "processing";

  useEffect(() => {
    alive.current = true;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current?.focus();
    return () => {
      alive.current = false;
      document.body.style.overflow = previous;
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape" && !busy) {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab" || !dialog.current) return;
    // Keep keyboard focus inside the window.
    const items = Array.from(
      dialog.current.querySelectorAll<HTMLElement>("button:not([disabled]), input, select, [href]"),
    );
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const selectTab = (next: PayMethod) => {
    setTab(next);
    setView({ kind: "form" });
    setError("");
    setOtp("");
  };

  const run = async (method: PayMethod, outcome: PayOutcome) => {
    setError("");
    setView({ kind: "processing" });
    await new Promise((resolve) => window.setTimeout(resolve, PROCESSING_MS));
    if (!alive.current) return;
    if (method === "cod") {
      const placed = paymentApi.placeCod(gatewayOrderId);
      if (placed.ok) onDone(orderId);
      else setView({ kind: "failed", reason: placed.error });
      return;
    }
    const result = await paymentApi.pay({ gatewayOrderId, method, outcome });
    if (!alive.current) return;
    if (result.kind === "failure") {
      setView({ kind: "failed", reason: result.reason });
      return;
    }
    if (result.kind === "success") {
      const verified = await paymentApi.verify(result);
      if (!alive.current) return;
      if (!verified.ok) {
        setView({ kind: "failed", reason: verified.error });
        return;
      }
    }
    onDone(orderId);
  };

  const submitUpi = (e: FormEvent) => {
    e.preventDefault();
    const outcome = UPI_OUTCOMES[upi.trim().toLowerCase()];
    if (!outcome) {
      setError("Enter one of the test UPI IDs.");
      return;
    }
    void run("upi", outcome);
  };

  const submitCard = (e: FormEvent) => {
    e.preventDefault();
    const outcome = CARD_OUTCOMES[card.number.replace(/\D/g, "")];
    if (!outcome) {
      setError("Enter one of the test card numbers.");
      return;
    }
    if (!/^(0[1-9]|1[0-2])\s*\/\s*\d{2}$/.test(card.expiry.trim())) {
      setError("Enter the expiry as MM/YY.");
      return;
    }
    if (!/^\d{3}$/.test(card.cvv.trim())) {
      setError("Enter the 3-digit CVV.");
      return;
    }
    setError("");
    setOtp("");
    setView({ kind: "otp", outcome });
  };

  const submitOtp = (e: FormEvent, outcome: PayOutcome) => {
    e.preventDefault();
    if (otp.trim() !== TEST_OTP) {
      setError("Incorrect OTP.");
      return;
    }
    void run("card", outcome);
  };

  let body: ReactNode;
  if (view.kind === "processing") {
    body = (
      <div className="py-16 text-center" role="status">
        <div className="font-medium">Processing payment…</div>
        <div className="mt-2 text-small text-gw-charcoal/70">Do not close this window.</div>
      </div>
    );
  } else if (view.kind === "failed") {
    body = (
      <div className="py-6">
        <div role="alert">
          <div className="text-h3">Payment failed</div>
          <p className="mt-2" data-testid="failure-reason">
            {view.reason}
          </p>
        </div>
        <p className="mt-2 text-small text-gw-charcoal/70">Your cart is saved.</p>
        <div className="mt-8 grid grid-cols-2 gap-3">
          <button type="button" className={PRIMARY} onClick={() => selectTab(tab)}>
            Try again
          </button>
          <button
            type="button"
            className={SECONDARY}
            onClick={() => {
              selectTab(tab);
              window.setTimeout(() => tabList.current?.querySelector<HTMLElement>("[aria-selected=false]")?.focus());
            }}
          >
            Choose another method
          </button>
        </div>
      </div>
    );
  } else if (view.kind === "otp") {
    const outcome = view.outcome;
    body = (
      <form onSubmit={(e) => submitOtp(e, outcome)} noValidate className="space-y-5">
        <p className="text-small">
          Enter the one-time password sent by your bank. In test mode it is <strong>{TEST_OTP}</strong>.
        </p>
        <Labelled label="OTP" error={error}>
          <input
            className={FIELD}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={otp}
            autoFocus
            onChange={(e) => setOtp(e.target.value)}
          />
        </Labelled>
        <button type="submit" className={PRIMARY}>
          Confirm OTP
        </button>
      </form>
    );
  } else if (view.kind === "bank") {
    body = (
      <div>
        <div className="rounded-btn border border-gw-charcoal/30 bg-white p-5">
          <div className="text-label">Bank page</div>
          <div className="text-h3 mt-1">{view.bank}</div>
          <p className="mt-2 text-small">
            Pay {amountLabel} to Pillow &amp; Pine. Choose how this test payment ends.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" className={PRIMARY} onClick={() => void run("netbanking", "success")}>
              Success
            </button>
            <button type="button" className={SECONDARY} onClick={() => void run("netbanking", "failure")}>
              Failure
            </button>
          </div>
        </div>
      </div>
    );
  } else if (tab === "upi") {
    body = (
      <form onSubmit={submitUpi} noValidate className="space-y-5">
        <div className="flex gap-5">
          <FakeQr seed={gatewayOrderId} />
          <div className="min-w-0 text-small">
            <div className="font-medium">Demo QR code</div>
            <p className="mt-1 text-gw-charcoal/70">
              For show only: it cannot be scanned. Pay with a test UPI ID instead.
            </p>
            <ul className="mt-3 space-y-1">
              <li>success@demo: payment succeeds</li>
              <li>failure@demo: payment fails</li>
              <li>pending@demo: payment stays pending</li>
            </ul>
          </div>
        </div>
        <Labelled label="UPI ID" error={error}>
          <input
            className={FIELD}
            value={upi}
            placeholder="success@demo"
            inputMode="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            onChange={(e) => setUpi(e.target.value)}
          />
        </Labelled>
        <button type="submit" className={PRIMARY}>
          Pay {amountLabel}
        </button>
      </form>
    );
  } else if (tab === "card") {
    body = (
      <form onSubmit={submitCard} noValidate className="space-y-5">
        <p className="text-small text-gw-charcoal/70">
          Test cards: 4111 1111 1111 1111 succeeds, 4000 0000 0000 0002 fails. Any future expiry and CVV.
        </p>
        <Labelled label="Card number">
          <input
            className={FIELD}
            inputMode="numeric"
            autoComplete="off"
            placeholder="4111 1111 1111 1111"
            value={card.number}
            onChange={(e) => setCard({ ...card, number: e.target.value })}
          />
        </Labelled>
        <div className="grid grid-cols-2 gap-4">
          <Labelled label="Expiry">
            <input
              className={FIELD}
              autoComplete="off"
              placeholder="MM/YY"
              value={card.expiry}
              onChange={(e) => setCard({ ...card, expiry: e.target.value })}
            />
          </Labelled>
          <Labelled label="CVV">
            <input
              className={FIELD}
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={3}
              value={card.cvv}
              onChange={(e) => setCard({ ...card, cvv: e.target.value })}
            />
          </Labelled>
        </div>
        {error ? (
          <p role="alert" className="text-small text-error">
            {error}
          </p>
        ) : null}
        <button type="submit" className={PRIMARY}>
          Pay {amountLabel}
        </button>
      </form>
    );
  } else if (tab === "netbanking") {
    body = (
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          setView({ kind: "bank", bank });
        }}
      >
        <fieldset>
          <legend className="text-label mb-2">Choose your bank</legend>
          <div className="space-y-2">
            {BANKS.map((b) => (
              <label
                key={b}
                className={cn(
                  "flex cursor-pointer items-center gap-3 rounded-btn border bg-white px-4 py-3 transition-colors duration-150",
                  bank === b ? "border-gw-charcoal" : "border-gw-charcoal/30 hover:border-gw-charcoal",
                )}
              >
                <input
                  type="radio"
                  name="bank"
                  value={b}
                  checked={bank === b}
                  onChange={() => setBank(b)}
                  className="size-4 accent-gw-charcoal"
                />
                {b}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className={PRIMARY}>
          Continue to bank
        </button>
      </form>
    );
  } else {
    body = (
      <div className="space-y-5">
        {codAllowed ? (
          <p className="text-small">Pay {amountLabel} in cash when your order is delivered. Nothing is charged now.</p>
        ) : (
          <p className="text-small" role="note" data-testid="cod-blocked">
            Cash on Delivery is only available for orders under ₹50,000. Choose another method.
          </p>
        )}
        <button type="button" className={PRIMARY} disabled={!codAllowed} onClick={() => void run("cod", "success")}>
          Place order, pay on delivery
        </button>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto overscroll-contain bg-gw-charcoal/70 px-4 py-12 max-md:px-3 max-md:pb-[max(16px,env(safe-area-inset-bottom))] max-md:pt-4">
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="w-full max-w-[520px] overflow-hidden rounded-box bg-gw-ivory text-gw-charcoal focus:outline-hidden"
      >
        <header className="bg-gw-charcoal px-6 py-5 text-gw-ivory max-md:px-4 max-md:py-4">
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="font-serif text-[20px] leading-tight">
              <span className="tracking-[0.12em]">PILLOW &amp; PINE</span> Secure Checkout
            </h2>
            <button
              type="button"
              aria-label="Close payment window"
              disabled={busy}
              onClick={onClose}
              className="-mr-1 cursor-pointer p-1 max-md:-mr-3 max-md:-mt-2 max-md:flex max-md:size-11 max-md:shrink-0 max-md:items-center max-md:justify-center transition-colors duration-150 hover:text-gw-orange disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={20} strokeWidth={1.5} />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="rounded-btn bg-gw-orange px-2 py-1 text-[12px] font-medium tracking-[0.08em] text-white uppercase">
              Test mode — no real money
            </span>
            <span className="text-small">
              Order {orderId} · <span className="font-medium" data-testid="gateway-amount">{amountLabel}</span>
            </span>
          </div>
        </header>

        <div ref={tabList} role="tablist" aria-label="Payment method" className="grid grid-cols-4 border-b border-gw-charcoal/20">
          {TABS.map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              disabled={busy}
              onClick={() => selectTab(t)}
              className={cn(
                "cursor-pointer border-b-2 px-2 py-3 text-small transition-colors duration-150 disabled:cursor-not-allowed max-md:min-h-12 max-md:px-1 max-md:text-[13px] max-md:leading-tight",
                tab === t
                  ? "border-gw-orange font-medium"
                  : "border-transparent text-gw-charcoal/70 hover:text-gw-charcoal",
              )}
            >
              {METHOD_LABEL[t]}
            </button>
          ))}
        </div>

        <div role="tabpanel" aria-label={METHOD_LABEL[tab]} className="p-6 max-md:p-4">
          {body}
        </div>
      </div>
    </div>
  );
}
