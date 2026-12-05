// Demo sign-in: two fixed accounts, checked in the browser. This is a prototype with no
// backend, so it only decides which pages the browser shows.
import { createLocalStore } from "@/lib/localStore";

export type Role = "customer" | "admin";

export interface Session {
  role: Role;
  email: string;
}

export const DEMO_ACCOUNTS: { role: Role; label: string; email: string; password: string }[] = [
  { role: "customer", label: "Customer", email: "customer@pillowandpine.demo", password: "Customer123" },
  { role: "admin", label: "Admin", email: "admin@pillowandpine.demo", password: "Admin123" },
];

/** The session for these credentials, or null when the email or password is wrong. */
export function checkCredentials(email: string, password: string): Session | null {
  const account = DEMO_ACCOUNTS.find(
    (a) => a.email === email.trim().toLowerCase() && a.password === password,
  );
  return account ? { role: account.role, email: account.email } : null;
}

/** Where each role lands after signing in. */
export function homeFor(role: Role): "/account" | "/admin" {
  return role === "admin" ? "/admin" : "/account";
}

export const sessionStore = createLocalStore<Session | null>("pp-session-v1", null);

export function signIn(email: string, password: string): Session | null {
  const session = checkCredentials(email, password);
  if (session) sessionStore.set(session);
  return session;
}

export function signOut() {
  sessionStore.reset();
}

export function useSession(): Session | null {
  return sessionStore.use();
}
