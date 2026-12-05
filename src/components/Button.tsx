import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "outline";

/** Shared button look, also used on links styled as buttons. */
export function buttonClass(variant: Variant = "primary", className?: string) {
  return cn(
    "inline-flex h-12 items-center justify-center gap-2 rounded-btn border px-6 text-[16px] font-medium transition-colors duration-150 cursor-pointer disabled:cursor-not-allowed",
    variant === "primary"
      ? "border-pine bg-pine text-paper hover:border-ink hover:bg-ink"
      : "border-line bg-transparent text-ink hover:border-pine hover:text-pine",
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
}

export function Button({ variant = "primary", className, type = "button", ...props }: ButtonProps) {
  return <button type={type} className={buttonClass(variant, className)} {...props} />;
}
