import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Accordion({ children }: { children: ReactNode }) {
  return <div className="border-t border-line">{children}</div>;
}

export function AccordionItem({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="border-b border-line">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full cursor-pointer items-center justify-between gap-4 py-4 text-left text-[16px] font-medium transition-colors duration-150 hover:text-pine"
      >
        {title}
        <ChevronDown size={18} strokeWidth={1.5} className={cn(open && "rotate-180")} />
      </button>
      <div id={id} hidden={!open} className="pb-5 text-small text-muted">
        {children}
      </div>
    </div>
  );
}
