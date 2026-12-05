import { Link } from "@tanstack/react-router";
import { ChevronDown } from "lucide-react";
import { useId, useState, type ReactNode } from "react";

import { useCatalogue } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

/** A footer column. On a phone its heading is a row that opens and closes the list. */
function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="max-md:border-t max-md:border-paper">
      <div className="text-label max-md:hidden">{title}</div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="text-label flex min-h-12 w-full cursor-pointer items-center justify-between md:hidden"
      >
        {title}
        <ChevronDown size={18} strokeWidth={1.5} className={cn(open && "rotate-180")} />
      </button>
      <ul id={id} className={cn("mt-4 space-y-2 text-small max-md:mt-0 max-md:space-y-0 max-md:pb-3 max-md:[&>li]:py-2.5", !open && "max-md:hidden")}>
        {children}
      </ul>
    </div>
  );
}

export function SiteFooter() {
  const { categories: CATEGORIES } = useCatalogue();
  return (
    <footer className="mt-24 bg-pine text-paper max-md:mt-14">
      <div className="container-page grid grid-cols-2 gap-8 py-16 max-md:grid-cols-1 max-md:gap-0 max-md:py-10 lg:grid-cols-4">
        <div className="max-md:pb-8">
          <div className="font-serif text-[24px] tracking-[0.12em]">PILLOW &amp; PINE</div>
          <p className="mt-2 text-small">No middle man.</p>
        </div>
        <FooterGroup title="Shop">
            {CATEGORIES.map((c) => (
              <li key={c.id}>
                <Link
                  to="/category/$category"
                  params={{ category: c.id }}
                  className="border-b border-transparent transition-colors duration-150 hover:border-paper"
                >
                  {c.name}
                </Link>
              </li>
            ))}
        </FooterGroup>
        <FooterGroup title="Help">
            <li>Delivery</li>
            <li>Returns</li>
            <li>
              <Link
                to="/journal"
                className="border-b border-transparent transition-colors duration-150 hover:border-paper"
              >
                Journal
              </Link>
            </li>
            <li>
              Contact:{" "}
              <a
                href="mailto:hello@pillowandpine.demo"
                className="border-b border-transparent transition-colors duration-150 hover:border-paper"
              >
                hello@pillowandpine.demo
              </a>
            </li>
        </FooterGroup>
        <div className="max-md:border-t max-md:border-paper max-md:pt-4">
          <div className="text-label">Workshop</div>
          <p className="mt-4 text-small">Peenya Industrial Area, Bengaluru</p>
        </div>
      </div>
      <div className="container-page border-t border-paper py-6 pb-[max(24px,env(safe-area-inset-bottom))] text-[12px]">
        © 2026 Pillow &amp; Pine. Prototype for demonstration.
      </div>
    </footer>
  );
}
