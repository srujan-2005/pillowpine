// Cart kept in localStorage. Rendered through useSyncExternalStore so the server
// and the first browser render both see an empty cart (no hydration mismatch).
import { useSyncExternalStore } from "react";
import type { Selection } from "@/lib/config";

export interface CartLine {
  key: string;
  slug: string;
  selection: Selection;
  qty: number;
}

// v2: selections hold one choice per option group; older carts are not read.
const CART_KEY = "pp-cart-v2";
const EMPTY: CartLine[] = [];

export function lineKey(slug: string, sel: Selection): string {
  const choices = Object.keys(sel.choices)
    .sort()
    .map((k) => `${k}=${sel.choices[k] ?? ""}`);
  return [slug, sel.finish, ...choices].join("|");
}

/** Same product + same configuration merges; a different configuration is a new line. */
export function addLine(lines: CartLine[], slug: string, sel: Selection, qty: number): CartLine[] {
  const key = lineKey(slug, sel);
  if (lines.some((l) => l.key === key)) {
    return lines.map((l) => (l.key === key ? { ...l, qty: l.qty + qty } : l));
  }
  return [...lines, { key, slug, selection: sel, qty }];
}

let state: CartLine[] | null = null;
const listeners = new Set<() => void>();

function read(): CartLine[] {
  if (state) return state;
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    state = Array.isArray(parsed) ? (parsed as CartLine[]) : [];
  } catch {
    state = [];
  }
  return state;
}

function write(next: CartLine[]) {
  state = next;
  try {
    window.localStorage.setItem(CART_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable: the cart still works for this visit.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const cart = {
  add(slug: string, sel: Selection, qty: number) {
    write(addLine(read(), slug, sel, qty));
  },
  setQty(key: string, qty: number) {
    write(read().map((l) => (l.key === key ? { ...l, qty: Math.max(1, qty) } : l)));
  },
  remove(key: string) {
    write(read().filter((l) => l.key !== key));
  },
  clear() {
    write([]);
  },
};

export function useCartLines(): CartLine[] {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}
