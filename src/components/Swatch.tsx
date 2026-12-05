interface SwatchProps {
  /** One colour, or two for a split swatch. */
  colours: string[];
  size?: number;
  selected?: boolean;
}

export function Swatch({ colours, size = 40, selected = false }: SwatchProps) {
  return (
    <span
      className="relative inline-block shrink-0 rounded-full"
      style={{
        width: size,
        height: size,
        outline: selected ? "2px solid var(--color-pine)" : "none",
        outlineOffset: 2,
      }}
    >
      <span className="absolute inset-0 flex overflow-hidden rounded-full border border-line">
        {colours.map((c, i) => (
          <span key={i} className="h-full flex-1" style={{ backgroundColor: c }} />
        ))}
      </span>
    </span>
  );
}
