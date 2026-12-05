import { useEffect, type RefObject } from "react";

/**
 * Stops the page behind a full-screen panel from scrolling, iOS Safari included: the page
 * is pinned where it was, and put back there when the panel closes.
 * `restore.current === false` at close time leaves the page at its top (a new page follows).
 */
export function useScrollLock(locked: boolean, restore?: RefObject<boolean>) {
  useEffect(() => {
    if (!locked) return;
    const root = document.documentElement;
    const y = window.scrollY;
    root.style.setProperty("--scroll-lock-top", `-${y}px`);
    root.classList.add("scroll-locked");
    return () => {
      root.classList.remove("scroll-locked");
      root.style.removeProperty("--scroll-lock-top");
      if (restore?.current !== false) window.scrollTo(0, y);
    };
  }, [locked, restore]);
}
