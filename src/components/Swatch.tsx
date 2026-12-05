import type { CSSProperties } from "react";

interface SwatchProps {
  /** One colour, or two for a split swatch. */
  colours: string[];
  size?: number;
  /** Size below 768px, when it differs. */
  mobileSize?: number;
  selected?: boolean;
}

export function Swatch({ colours, size = 40, mobileSize, selected = false }: SwatchProps) {
  return (
    <span
      className="relative inline-block size-(--swatch) shrink-0 rounded-full max-md:size-(--swatch-sm)"
      style={
        {
          "--swatch": `${size}px`,
          "--swatch-sm": `${mobileSize ?? size}px`,
          outline: selected ? "2px solid var(--color-pine)" : "none",
          outlineOffset: 2,
        } as CSSProperties
      }
    >
      <span className="absolute inset-0 flex overflow-hidden rounded-full border border-line">
        {colours.map((c, i) => (
          <span key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
        ))}
      </span>
    </span>
  );
}
