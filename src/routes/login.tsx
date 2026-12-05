import { createFileRoute, useHydrated, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/Button";
import { Field, INPUT } from "@/components/Form";
import { DEMO_ACCOUNTS, homeFor, signIn, useSession } from "@/lib/auth";

const TITLE = "Sign in — Pillow & Pine";
const DESCRIPTION = "Sign in to your Pillow & Pine account.";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const session = useSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [failed, setFailed] = useState(false);

  // Signed in (just now, or already): go to the role's home.
  useEffect(() => {
    if (session) void navigate({ to: homeFor(session.role), replace: true });
  }, [session, navigate]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFailed(signIn(email, password) === null);
  };

  return (
    <div className="container-page mt-16 max-md:mt-8">
      <div className="mx-auto max-w-[400px] rounded-box border border-line p-8 max-md:p-5">
        <h1 className="text-h2">Sign in</h1>
        <form onSubmit={onSubmit} method="post" noValidate className="mt-6 space-y-5">
          <Field label="Email">
            <input
              type="email"
              name="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setFailed(false);
              }}
              className={INPUT + " h-12!"}
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setFailed(false);
              }}
              className={INPUT + " h-12!"}
            />
          </Field>
          {failed ? (
            <p className="text-small text-error" role="alert">
              Email or password is incorrect.
            </p>
          ) : null}
          {/* Enabled once the page is interactive, so the form is never sent by the browser itself. */}
          <Button type="submit" className="w-full" disabled={!hydrated}>
            Sign in
          </Button>
        </form>
        <div className="mt-6 rounded-btn border border-line p-3 text-[12px] leading-relaxed text-muted">
          <div>Demo logins</div>
          {DEMO_ACCOUNTS.map((a) => (
            <div key={a.role}>
              {a.label}: {a.email} / {a.password}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
