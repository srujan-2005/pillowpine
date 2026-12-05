import type { DerivedConfig } from "@/lib/config";

/** Every selected option of a configuration, in small muted text. */
export function ConfigSummary({ config }: { config: DerivedConfig }) {
  return (
    <ul className="text-[13px] leading-relaxed text-muted">
      {config.options.map((o, i) => (
        <li key={i}>
          {o.label}: {o.value}
        </li>
      ))}
    </ul>
  );
}
