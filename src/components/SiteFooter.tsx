import { Link } from "@tanstack/react-router";
import { useCatalogue } from "@/lib/catalogue";

export function SiteFooter() {
  const { categories: CATEGORIES } = useCatalogue();
  return (
    <footer className="mt-24 bg-pine text-paper">
      <div className="container-page grid grid-cols-2 gap-8 py-16 lg:grid-cols-4">
        <div>
          <div className="font-serif text-[24px] tracking-[0.12em]">PILLOW &amp; PINE</div>
          <p className="mt-2 text-small">No middle man.</p>
        </div>
        <div>
          <div className="text-label">Shop</div>
          <ul className="mt-4 space-y-2 text-small">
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
          </ul>
        </div>
        <div>
          <div className="text-label">Help</div>
          <ul className="mt-4 space-y-2 text-small">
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
          </ul>
        </div>
        <div>
          <div className="text-label">Workshop</div>
          <p className="mt-4 text-small">Peenya Industrial Area, Bengaluru</p>
        </div>
      </div>
      <div className="container-page border-t border-paper py-6 text-[12px]">
        © 2026 Pillow &amp; Pine. Prototype for demonstration.
      </div>
    </footer>
  );
}
