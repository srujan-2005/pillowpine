import { Minus, Plus } from "lucide-react";

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  size?: "md" | "sm";
}

export function QuantityStepper({ value, onChange, size = "md" }: QuantityStepperProps) {
  // Phone: every button is at least 44 × 44.
  const h = size === "md" ? "h-12" : "h-9 max-md:h-11";
  const w = size === "md" ? "w-11" : "w-9 max-md:w-11";
  const btn = `flex ${h} ${w} cursor-pointer items-center justify-center transition-colors duration-150 hover:text-pine disabled:cursor-not-allowed disabled:text-muted`;
  return (
    <div className={`inline-flex ${h} shrink-0 items-center rounded-btn border border-line`}>
      <button
        type="button"
        aria-label="Decrease quantity"
        disabled={value <= 1}
        onClick={() => onChange(Math.max(1, value - 1))}
        className={btn}
      >
        <Minus size={16} strokeWidth={1.5} />
      </button>
      <span className="w-8 text-center text-small" aria-live="polite" aria-label="Quantity">
        {value}
      </span>
      <button
        type="button"
        aria-label="Increase quantity"
        onClick={() => onChange(value + 1)}
        className={btn}
      >
        <Plus size={16} strokeWidth={1.5} />
      </button>
    </div>
  );
}
