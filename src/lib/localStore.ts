// A value kept in localStorage and read through useSyncExternalStore. The server and the
// first browser render both see `fallback`, so there is no hydration mismatch.
import { useSyncExternalStore } from "react";

export interface LocalStore<T> {
  /** Current value. Browser only (event handlers, effects, client-only route guards). */
  get(): T;
  set(next: T): void;
  update(fn: (current: T) => T): void;
  /** Back to the fallback value. */
  reset(): void;
  /** Subscribe a component to the value. */
  use(): T;
}

export function createLocalStore<T>(key: string, fallback: T): LocalStore<T> {
  let state: T = fallback;
  let loaded = false;
  let listening = false;
  const listeners = new Set<() => void>();

  const emit = () => listeners.forEach((l) => l());

  function get(): T {
    if (loaded) return state;
    loaded = true;
    try {
      const raw = window.localStorage.getItem(key);
      state = raw === null ? fallback : (JSON.parse(raw) as T);
    } catch {
      state = fallback;
    }
    return state;
  }

  function set(next: T) {
    state = next;
    loaded = true;
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Storage unavailable: the value still holds for this visit.
    }
    emit();
  }

  function reset() {
    state = fallback;
    loaded = true;
    try {
      window.localStorage.removeItem(key);
    } catch {
      // ignore
    }
    emit();
  }

  function subscribe(listener: () => void) {
    listeners.add(listener);
    if (!listening) {
      listening = true;
      // Another tab changed the value: read it again.
      window.addEventListener("storage", (e) => {
        if (e.key === key || e.key === null) {
          loaded = false;
          emit();
        }
      });
    }
    return () => {
      listeners.delete(listener);
    };
  }

  return {
    get,
    set,
    update: (fn) => set(fn(get())),
    reset,
    use: () => useSyncExternalStore(subscribe, get, () => fallback),
  };
}
