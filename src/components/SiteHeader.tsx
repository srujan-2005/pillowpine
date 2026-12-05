import { Link, useNavigate } from "@tanstack/react-router";
import { ChevronDown, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { useScrollLock } from "@/hooks/useScrollLock";
import { signOut, useSession } from "@/lib/auth";
import { useCartLines } from "@/lib/cart";
import { useCatalogue } from "@/lib/catalogue";
import { cn } from "@/lib/utils";

const NAV_LINK =
  "flex h-full items-center border-b border-transparent text-small transition-colors duration-150 hover:border-pine";

const STRIP_MESSAGES = ["Factory-direct prices", "Free delivery & assembly in Bengaluru", "30-day returns"];

/** All three messages in a row from tablet up; on a phone one at a time, changing every 4 seconds. */
export function OfferStrip() {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setShown((n) => (n + 1) % STRIP_MESSAGES.length), 4000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div className="bg-pine text-[13px] text-paper">
      <div className="hidden h-9 items-center justify-center px-4 text-center md:flex">
        <span>Factory-direct prices</span>
        <span className="mx-3">·</span>
        <span>Free delivery &amp; assembly in Bengaluru</span>
        <span className="mx-3">·</span>
        <span>30-day returns</span>
      </div>
      <div className="relative h-9 overflow-hidden md:hidden">
        {STRIP_MESSAGES.map((message, i) => (
          <span
            key={message}
            aria-hidden={i === shown ? undefined : true}
            className={cn(
              "absolute inset-0 flex items-center justify-center px-4 text-center whitespace-nowrap transition-opacity duration-500 motion-reduce:transition-none",
              i === shown ? "opacity-100" : "opacity-0",
            )}
          >
            {message}
          </span>
        ))}
      </div>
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

const ICON_BUTTON =
  "flex size-11 cursor-pointer items-center justify-center transition-colors duration-150 hover:text-pine";
const PANEL_ROW =
  "flex min-h-12 w-full cursor-pointer items-center justify-between border-b border-line py-3 text-left text-[16px]";

/**
 * Phone menu: a full-height panel from the left with the categories as accordion rows,
 * then Journal and the account link. The page behind it does not scroll while it is open.
 */
function MobileMenu({ open, onClose }: { open: boolean; onClose: (navigating?: boolean) => void }) {
  const { categories } = useCatalogue();
  const session = useSession();
  const [expanded, setExpanded] = useState<string | null>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  const latestClose = useRef(onClose);
  latestClose.current = onClose;
  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") latestClose.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const go = () => onClose(true);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      inert={!open}
      data-testid="mobile-menu"
      data-open={open ? "yes" : "no"}
      className={cn(
        "fixed left-0 top-0 z-50 flex h-(--vh-full) w-full flex-col bg-paper transition-[translate,visibility] duration-300 motion-reduce:transition-none md:hidden",
        "pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]",
        open ? "visible translate-x-0" : "invisible -translate-x-full",
      )}
    >
      <div className="flex h-14 shrink-0 items-center justify-between border-b border-line pl-4 pr-1">
        <span className="text-label">Menu</span>
        <button
          ref={closeButton}
          type="button"
          aria-label="Close menu"
          onClick={() => onClose()}
          className={ICON_BUTTON}
        >
          <X size={22} strokeWidth={1.5} />
        </button>
      </div>
      <nav aria-label="Menu" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4">
        {categories.map((c) => {
          const isOpen = expanded === c.id;
          return (
            <div key={c.id}>
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setExpanded(isOpen ? null : c.id)}
                className={PANEL_ROW}
              >
                {c.name}
                <ChevronDown size={18} strokeWidth={1.5} className={cn(isOpen && "rotate-180")} />
              </button>
              {isOpen ? (
                <div className="border-b border-line py-2">
                  <Link
                    to="/category/$category"
                    params={{ category: c.id }}
                    onClick={go}
                    className="flex min-h-11 items-center pl-4 text-small"
                  >
                    All
                  </Link>
                  {c.types.map((t) => (
                    <Link
                      key={t.id}
                      to="/category/$category"
                      params={{ category: c.id }}
                      search={{ type: [t.id] }}
                      onClick={go}
                      className="flex min-h-11 items-center pl-4 text-small"
                    >
                      {t.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          );
        })}
        <Link to="/journal" onClick={go} className={PANEL_ROW}>
          Journal
        </Link>
        {session ? (
          <Link to={session.role === "admin" ? "/admin" : "/account"} onClick={go} className={PANEL_ROW}>
            {session.role === "admin" ? "Admin portal" : "My account"}
          </Link>
        ) : (
          <Link to="/login" onClick={go} className={PANEL_ROW}>
            Sign in
          </Link>
        )}
      </nav>
    </div>
  );
}

export function SiteHeader() {
  const { categories: CATEGORIES } = useCatalogue();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const count = useCartLines().reduce((n, l) => n + l.qty, 0);
  const header = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  // Leaving for another page: the new page starts at its top, not where this one was.
  const keepScroll = useRef(true);
  useScrollLock(menuOpen, keepScroll);

  const closeMenu = (navigating = false) => {
    keepScroll.current = !navigating;
    setMenuOpen(false);
  };

  // Sticky parts further down the page (filter bar, filter column) sit right under the header.
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--header-h", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--header-h");
    };
  }, []);

  // The phone menu does not exist on wider screens: never leave the page locked behind it.
  useEffect(() => {
    const wide = window.matchMedia("(min-width: 768px)");
    const onChange = () => {
      if (wide.matches) {
        setMenuOpen(false);
        setSearchOpen(false);
      }
    };
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, []);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    void navigate({
      to: "/category/$category",
      params: { category: "all" },
      search: { q: query.trim() },
    });
  };

  const cartLabel = `Cart, ${count} ${count === 1 ? "item" : "items"}`;

  return (
    <header ref={header} className="sticky top-0 z-30 border-b border-line bg-paper">
      <div className="container-page grid h-14 grid-cols-[1fr_auto_1fr] items-center md:hidden">
        <button
          type="button"
          aria-label="Open menu"
          aria-expanded={menuOpen}
          onClick={() => {
            keepScroll.current = true;
            setSearchOpen(false);
            setMenuOpen(true);
          }}
          className={cn(ICON_BUTTON, "-ml-3")}
        >
          <Menu size={22} strokeWidth={1.5} />
        </button>
        <Link to="/" className="font-serif text-[20px] tracking-[0.12em] whitespace-nowrap">
          PILLOW &amp; PINE
        </Link>
        <div className="-mr-3 flex items-center justify-end">
          <button
            type="button"
            aria-label="Search"
            aria-expanded={searchOpen}
            onClick={() => setSearchOpen((o) => !o)}
            className={ICON_BUTTON}
          >
            <Search size={20} strokeWidth={1.5} />
          </button>
          <Link to="/cart" aria-label={cartLabel} className={cn(ICON_BUTTON, "gap-1 text-small")}>
            <ShoppingCart size={20} strokeWidth={1.5} />
            <span>{count}</span>
          </Link>
        </div>
      </div>
      {searchOpen ? (
        <form onSubmit={onSearch} role="search" className="container-page relative border-t border-line py-2 md:hidden">
          <input
            type="search"
            enterKeyHint="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search sofas, beds, tables…"
            aria-label="Search products"
            className="h-11 w-full rounded-btn border border-line bg-white px-3 transition-colors duration-150 focus:border-pine focus:outline-hidden"
          />
        </form>
      ) : null}
      <MobileMenu open={menuOpen} onClose={closeMenu} />

      <div className="container-page hidden h-[72px] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-8 md:grid">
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
            aria-label={cartLabel}
            className="flex items-center gap-2 text-small transition-colors duration-150 hover:text-pine"
          >
            <ShoppingCart size={20} strokeWidth={1.5} />
            <span data-testid="cart-count">{count}</span>
          </Link>
        </div>
      </div>
      <nav className="hidden border-t border-line md:block" aria-label="Categories">
        <ul className="container-page flex h-12 items-center justify-center gap-4 lg:gap-8">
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
