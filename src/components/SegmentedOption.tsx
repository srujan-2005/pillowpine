import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface SegmentedOptionProps {
  title: string;
  detail?: string | undefined;
  delta?: string | undefined;
  /** An offer makes this choice free: the delta is struck through. */
  free?: boolean;
  selected: boolean;
  onSelect: () => void;
}

export function SegmentedOption({ title, detail, delta, free, selected, onSelect }: SegmentedOptionProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={cn(
        // Phone: two per row, the text wraps instead of being cut off.
        "min-w-0 flex-1 basis-32 cursor-pointer rounded-btn border px-4 py-3 text-left break-words transition-colors duration-150 max-md:min-h-11 max-md:basis-[calc(50%-4px)] max-md:px-3",
        selected ? "border-pine bg-tile text-pine" : "border-line text-ink hover:border-pine",
      )}
    >
      <span className="block text-small font-medium">{title}</span>
      {detail ? <span className="block text-[12px] leading-snug text-muted">{detail}</span> : null}
      {delta && free ? (
        <span className="block text-[12px] leading-snug">
          <s className="text-muted">{delta}</s> <span className="text-festive">Free</span>
        </span>
      ) : delta ? (
        <span className="block text-[12px] leading-snug text-muted">{delta}</span>
      ) : null}
    </button>
  );
}

export function SegmentedGroup({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}
