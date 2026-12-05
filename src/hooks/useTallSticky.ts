import { useEffect, useRef, useState } from "react";

const HEADER = 122;
const GAP = 24;

/**
 * Sticky column that may be taller than the window: it sticks under the header when it
 * fits, and otherwise sticks by its bottom edge so its lower part stays reachable.
 */
export function useTallSticky<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [top, setTop] = useState<number | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      setTop(Math.min(HEADER + GAP, window.innerHeight - el.offsetHeight - GAP));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return { ref, top: top ?? HEADER + GAP };
}
