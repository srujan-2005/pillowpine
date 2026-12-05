# src rules: mobile and iOS Safari

- **Breakpoints.** Phone is below 768px and is written with `max-md:` so the `md:`+ classes stay as they were; tablet is 768–1279, desktop starts at `xl`. Why: desktop layout must not change.
- **Touch.** Hover/focus behaviour in JS checks `pointerType === "mouse"` / `:focus-visible`; full-screen panels use `useScrollLock`; heights use `--vh-full`, never `h-screen`/`100vh`; tables sit in `TableScroll`. Why: iOS Safari.
- **Blend.** `mix-blend-multiply` stays on the `<img>`; opacity/transform go on a wrapper that repeats the box colour, inside an `isolate` box. Why: Safari drops a blend that shares an element with a transform.
- **Dates.** Stored as ISO strings, shown only through `Intl.DateTimeFormat("en-IN")`. Why: Safari rejects non-ISO date text.
