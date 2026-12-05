import { Link, useNavigate } from "@tanstack/react-router";
import { Search, ShoppingCart, User } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { signOut, useSession } from "@/lib/auth";
import { useCartLines } from "@/lib/cart";
import { useCatalogue } from "@/lib/catalogue";

const NAV_LINK =
  "flex h-full items-center border-b border-transparent text-small transition-colors duration-150 hover:border-pine";

export function OfferStrip() {
  return (
    <div className="flex h-9 items-center justify-center bg-pine px-4 text-center text-[13px] text-paper">
      <span>Factory-direct prices</span>
      <span className="mx-3">·</span>
      <span>Free delivery &amp; assembly in Bengaluru</span>
      <span className="mx-3">·</span>
      <span>30-day returns</span>
    </div>
  );
}

const MENU_ITEM =
  "block w-full cursor-pointer px-4 py-2 text-left text-small whitespace-nowrap transition-colors duration-150 hover:text-pine";

/** Signed out: a link to /login. Signed in: a small menu for the role, with sign out. */
function UserMenu() {
  const session = useSession();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (e.target instanceof Node && !box.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!session) {
    return (
      <Link
        to="/login"
        aria-label="Sign in"
        className="flex items-center transition-colors duration-150 hover:text-pine"
      >
        <User size={20} strokeWidth={1.5} />
      </Link>
    );
  }

  const close = () => setOpen(false);
  return (
    <div ref={box} className="relative flex items-center">
      <button
        type="button"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex cursor-pointer items-center transition-colors duration-150 hover:text-pine"
      >
        <User size={20} strokeWidth={1.5} />
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute right-0 top-full z-40 mt-3 min-w-44 rounded-btn border border-line bg-paper py-2"
        >
          {session.role === "customer" ? (
            <>
              <Link to="/account" role="menuitem" className={MENU_ITEM} onClick={close}>
                My account
              </Link>
              <Link to="/account/orders" role="menuitem" className={MENU_ITEM} onClick={close}>
                Orders
              </Link>
            </>
          ) : (
            <Link to="/admin" role="menuitem" className={MENU_ITEM} onClick={close}>
              Admin portal
            </Link>
          )}
          <button
            type="button"
            role="menuitem"
            className={MENU_ITEM}
            onClick={() => {
              close();
              // Leave first, then sign out, so a protected page never redirects on its way out.
              void navigate({ to: "/" }).then(signOut);
            }}
          >
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function SiteHeader() {
  const { categories: CATEGORIES } = useCatalogue();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const count = useCartLines().reduce((n, l) => n + l.qty, 0);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    void navigate({
      to: "/category/$category",
      params: { category: "all" },
      search: { q: query.trim() },
    });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="container-page grid h-[72px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-8">
        <Link to="/" className="font-serif text-[24px] tracking-[0.12em] whitespace-nowrap">
          PILLOW &amp; PINE
        </Link>
        <form onSubmit={onSearch} role="search" className="relative mx-auto w-full max-w-[520px]">
          <Search
            size={18}
            strokeWidth={1.5}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sofas, beds, tables…"
            aria-label="Search products"
            className="h-10 w-full rounded-btn border border-line bg-white pl-10 pr-3 text-small transition-colors duration-150 focus:border-pine focus:outline-hidden"
          />
        </form>
        <div className="flex items-center gap-6">
          <UserMenu />
          <Link
            to="/cart"
            aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}`}
            className="flex items-center gap-2 text-small transition-colors duration-150 hover:text-pine"
          >
            <ShoppingCart size={20} strokeWidth={1.5} />
            <span data-testid="cart-count">{count}</span>
          </Link>
        </div>
      </div>
      <nav className="border-t border-line" aria-label="Categories">
        <ul className="container-page flex h-12 items-center justify-center gap-8">
          {CATEGORIES.map((c) => (
            <li key={c.id} className="group relative h-full">
              <Link
                to="/category/$category"
                params={{ category: c.id }}
                className={NAV_LINK}
                activeProps={{ className: "border-pine!" }}
              >
                {c.name}
              </Link>
              <div className="invisible absolute left-1/2 top-full z-40 min-w-44 -translate-x-1/2 rounded-btn border border-line bg-paper py-2 group-focus-within:visible group-hover:visible">
                {c.types.map((t) => (
                  <Link
                    key={t.id}
                    to="/category/$category"
                    params={{ category: c.id }}
                    search={{ type: [t.id] }}
                    className="block px-4 py-2 text-small whitespace-nowrap transition-colors duration-150 hover:text-pine"
                  >
                    {t.name}
                  </Link>
                ))}
              </div>
            </li>
          ))}
          <li className="h-full">
            <Link to="/journal" className={NAV_LINK} activeProps={{ className: "border-pine!" }}>
              Journal
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
