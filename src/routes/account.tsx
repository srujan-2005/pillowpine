import { createFileRoute, Link, Outlet, redirect, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";

import { sessionStore, signOut, useSession } from "@/lib/auth";
import { privateHead } from "@/lib/head";

export const Route = createFileRoute("/account")({
  // The session lives in this browser, so the check can only run there.
  ssr: false,
  beforeLoad: () => {
    if (sessionStore.get()?.role !== "customer") throw redirect({ to: "/login" });
  },
  head: () => privateHead("My account", "Your Pillow & Pine profile, addresses and orders."),
  component: AccountLayout,
});

const NAV = "block border-l border-transparent py-2 pl-4 text-small transition-colors duration-150 hover:text-pine";
const NAV_ACTIVE = { className: "border-pine! font-medium text-pine" };

function AccountLayout() {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const allowed = useSession()?.role === "customer";

  // Signed out here or in another tab: leave the account pages.
  useEffect(() => {
    if (hydrated && !allowed) void navigate({ to: "/login", replace: true });
  }, [hydrated, allowed, navigate]);

  if (!hydrated || !allowed) return <div className="min-h-[60vh]" />;

  return (
    <div className="container-page mt-12 grid grid-cols-1 items-start gap-12 md:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Account" className="border-l border-line">
        <Link to="/account" activeOptions={{ exact: true }} activeProps={NAV_ACTIVE} className={NAV}>
          Profile
        </Link>
        <Link to="/account/addresses" activeProps={NAV_ACTIVE} className={NAV}>
          Addresses
        </Link>
        <Link to="/account/orders" activeProps={NAV_ACTIVE} className={NAV}>
          Orders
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
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}
