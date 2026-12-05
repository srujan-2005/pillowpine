import { createFileRoute, Link, Outlet, redirect, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { ConfirmLink } from "@/components/Form";
import { sessionStore, signOut, useSession } from "@/lib/auth";
import { catalogueStore } from "@/lib/catalogue";
import { privateHead } from "@/lib/head";
import { ordersStore } from "@/lib/orders";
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

  useEffect(() => {
    if (hydrated && !allowed) void navigate({ to: "/login", replace: true });
  }, [hydrated, allowed, navigate]);

  if (!hydrated || !allowed) return <div className="min-h-screen bg-paper" />;

  const resetDemo = () => {
    catalogueStore.reset();
    ordersStore.reset();
    void photos.clear();
  };

  return (
    <div className="flex min-h-screen bg-paper">
      <aside className="sticky top-0 flex h-screen w-60 shrink-0 flex-col bg-ink p-6 text-paper">
        <div className="font-serif text-[20px] tracking-[0.12em] whitespace-nowrap">PILLOW &amp; PINE</div>
        <div className="text-label mt-1">Admin</div>
        <nav aria-label="Admin" className="mt-10">
          <Link to="/admin" activeOptions={{ exact: true }} activeProps={NAV_ACTIVE} className={NAV}>
            Overview
          </Link>
          <Link to="/admin/orders" activeProps={NAV_ACTIVE} className={NAV}>
            Orders
          </Link>
          <Link to="/admin/products" activeProps={NAV_ACTIVE} className={NAV}>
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
        </nav>
        <div className="mt-auto">
          <ConfirmLink
            label="Reset demo data"
            question="Restore the original products and clear all orders?"
            onConfirm={resetDemo}
            tone="paper"
          />
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-10 py-10">
        <Outlet />
      </main>
    </div>
  );
}
