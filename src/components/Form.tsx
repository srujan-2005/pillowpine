import { useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

export const INPUT =
  "h-10 max-md:h-11 w-full min-w-0 rounded-btn border border-line bg-white px-3 text-small transition-colors duration-150 focus:border-pine focus:outline-hidden disabled:bg-tile disabled:text-muted read-only:bg-tile read-only:text-muted";

export const TEXT_LINK =
  "cursor-pointer border-b border-ink text-small transition-colors duration-150 hover:border-pine hover:text-pine";

/** A labelled control; the label wraps it, so clicking the label focuses the control. */
export function Field({
  label,
  error,
  className,
  children,
}: {
  label: string;
  error?: string | undefined;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="text-label mb-2 block">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-small text-error">{error}</span> : null}
    </label>
  );
}

/**
 * A text link that asks before acting: clicking it shows the question with Yes / No in
 * its place. No modal.
 */
export function ConfirmLink({
  label,
  question,
  onConfirm,
  tone = "ink",
}: {
  label: string;
  question: string;
  onConfirm: () => void;
  /** "error" for destructive links on paper, "paper" for links on the dark admin sidebar. */
  tone?: "ink" | "error" | "paper";
}) {
  const [asking, setAsking] = useState(false);
  const link = cn(
    "cursor-pointer border-b text-small transition-colors duration-150",
    tone === "error" && "border-error text-error hover:border-ink hover:text-ink",
    tone === "paper" && "border-paper text-paper hover:border-line hover:text-line",
    tone === "ink" && "border-ink hover:border-pine hover:text-pine",
  );
  if (!asking) {
    return (
      <button type="button" className={link} onClick={() => setAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-1 text-small" role="group">
      <span className={tone === "paper" ? "text-paper" : tone === "error" ? "text-error" : ""}>
        {question}
      </span>
      <button
        type="button"
        className={link}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        Yes
      </button>
      <button type="button" className={link} onClick={() => setAsking(false)}>
        No
      </button>
    </span>
  );
}
