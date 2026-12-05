import { createFileRoute, Link, Outlet, redirect, useHydrated, useNavigate } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

import { ConfirmLink } from "@/components/Form";
import { sessionStore, signOut, useSession } from "@/lib/auth";
import { catalogueStore } from "@/lib/catalogue";
import { privateHead } from "@/lib/head";
import { ordersStore } from "@/lib/orders";
import { paymentsStore, stockStore } from "@/lib/payments";
import { photos } from "@/lib/photos";

export const Route = createFileRoute("/admin")({
  // The session lives in this browser, so the check can only run there.
  ssr: false,
  beforeLoad: () => {
    if (sessionStore.get()?.role !== "admin") throw redirect({ to: "/login" });
  },
  head: () => privateHead("Admin", "Pillow & Pine admin portal."),
  component: AdminLayout,
});

const NAV =
  "block border-l border-transparent py-2 pl-4 text-small text-paper transition-colors duration-150 hover:border-paper";
const NAV_ACTIVE = { className: "border-paper! font-medium" };

function AdminLayout() {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const allowed = useSession()?.role === "admin";
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (hydrated && !allowed) void navigate({ to: "/login", replace: true });
  }, [hydrated, allowed, navigate]);

  if (!hydrated || !allowed) return <div className="min-h-(--vh-full) bg-paper" />;

  const resetDemo = () => {
    catalogueStore.reset();
    ordersStore.reset();
    paymentsStore.reset();
    stockStore.reset();
    void photos.clear();
  };

  const close = () => setMenuOpen(false);
  const links = (
    <>
      <Link to="/admin" activeOptions={{ exact: true }} activeProps={NAV_ACTIVE} className={NAV} onClick={close}>
        Overview
      </Link>
      <Link to="/admin/orders" activeProps={NAV_ACTIVE} className={NAV} onClick={close}>
        Orders
      </Link>
      <Link to="/admin/products" activeProps={NAV_ACTIVE} className={NAV} onClick={close}>
        Products
      </Link>
      <Link to="/" className={NAV}>
        View store
      </Link>
      <button
        type="button"
        className={`${NAV} w-full cursor-pointer text-left`}
        onClick={() => {
          // Leave first, then sign out, so a protected page never redirects on its way out.
          void navigate({ to: "/" }).then(signOut);
        }}
      >
        Sign out
      </button>
    </>
  );
  const reset = (
    <ConfirmLink
      label="Reset demo data"
      question="Restore the original products and clear all orders?"
      onConfirm={resetDemo}
      tone="paper"
    />
  );

  return (
    <div className="flex min-h-(--vh-full) bg-paper max-md:flex-col">
      {/* Phone: the sidebar is a top bar; its menu button opens the same links below it. */}
      <header className="sticky top-0 z-30 bg-ink text-paper md:hidden">
        <div className="flex h-14 items-center justify-between pl-[max(16px,env(safe-area-inset-left))] pr-[max(4px,env(safe-area-inset-right))]">
          <div className="flex items-baseline gap-3">
            <span className="font-serif text-[18px] tracking-[0.12em] whitespace-nowrap">PILLOW &amp; PINE</span>
            <span className="text-label">Admin</span>
          </div>
          <button
            type="button"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            aria-expanded={menuOpen}
            aria-controls="admin-menu"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex size-11 cursor-pointer items-center justify-center"
          >
            {menuOpen ? <X size={22} strokeWidth={1.5} /> : <Menu size={22} strokeWidth={1.5} />}
          </button>
        </div>
        {menuOpen ? (
          <div id="admin-menu" className="border-t border-paper px-4 pb-5 pt-2 [&_a]:py-3 [&_button]:py-3">
            <nav aria-label="Admin">{links}</nav>
            <div className="mt-4">{reset}</div>
          </div>
        ) : null}
      </header>

      <aside className="sticky top-0 flex h-(--vh-full) w-60 shrink-0 flex-col bg-ink p-6 text-paper max-md:hidden">
        <div className="font-serif text-[20px] tracking-[0.12em] whitespace-nowrap">PILLOW &amp; PINE</div>
        <div className="text-label mt-1">Admin</div>
        <nav aria-label="Admin" className="mt-10">
          {links}
        </nav>
        <div className="mt-auto">{reset}</div>
      </aside>
      <main className="min-w-0 flex-1 px-10 py-10 max-md:px-4 max-md:py-6">
        <Outlet />
      </main>
    </div>
  );
}
