import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

import { buttonClass } from "@/components/Button";

const INTERVAL_MS = 6000;
/** After a swipe or tap on a touch screen the banner waits this long before moving again. */
const TOUCH_PAUSE_MS = 8000;
const SWIPE_PX = 40;

// Phone: the text block sits above the photo, never on top of the product.
const TEXT_COLUMN =
  "flex h-full max-w-[560px] flex-col justify-center px-8 max-md:h-auto max-md:shrink-0 max-md:px-5 max-md:pb-5 max-md:pt-6 lg:pl-16";

function SlideImage({ src, first = false }: { src: string; first?: boolean }) {
  return (
    <img
      src={src}
      alt=""
      // Only the first slide is on screen at load; the others are fetched behind it.
      loading={first ? "eager" : "lazy"}
      fetchPriority={first ? "high" : "low"}
      width={first ? 1904 : 1792}
      height={first ? 816 : 1008}
      draggable={false}
      className="object-cover object-right max-md:order-2 max-md:min-h-0 max-md:w-full max-md:flex-1 md:absolute md:inset-0 md:-z-10 md:size-full"
    />
  );
}

function OfferSlide({
  image,
  label,
  headline,
  line,
  till,
  children,
}: {
  image: string;
  label: string;
  headline: string;
  line: string;
  till: string;
  children: ReactNode;
}) {
  return (
    <>
      <SlideImage src={image} />
      <div className={TEXT_COLUMN}>
        <div className="text-label text-festive">{label}</div>
        <h2 className="text-h1 mt-4 max-w-[460px] max-md:mt-3">{headline}</h2>
        <p className="mt-6 max-w-[380px] text-muted max-md:mt-3">{line}</p>
        <div className="mt-8 max-md:mt-5">{children}</div>
        <div className="mt-4 text-[12px]">{till}</div>
      </div>
    </>
  );
}

const SLIDES: ReactNode[] = [
  <>
    <SlideImage src="/products/hero.jpg" first />
    <div className={TEXT_COLUMN}>
      <div className="text-label">Direct from our workshop</div>
      <h1 className="text-h1 mt-4 max-md:mt-3">Furniture, without the markup.</h1>
      <p className="mt-6 max-w-[380px] max-md:mt-3">
        Made in our workshop, delivered to your home. No showrooms, no distributors, no middle man.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 max-md:mt-5">
        <Link to="/category/$category" params={{ category: "sofas" }} className={buttonClass()}>
          Shop sofas
        </Link>
        <Link
          to="/journal/$slug"
          params={{ slug: "where-your-money-goes" }}
          className="border-b border-ink text-[16px] font-medium transition-colors duration-150 hover:border-pine hover:text-pine"
        >
          Where your money goes →
        </Link>
      </div>
    </div>
  </>,
  <OfferSlide
    image="/products/xmas-sofa.jpg"
    label="Christmas at home"
    headline="₹5,000 off every sofa."
    line="Ridge and Ridge L-Shape, in any finish. Delivered before Christmas in Bengaluru."
    till="Till 25 December"
  >
    <Link to="/category/$category" params={{ category: "sofas" }} className={buttonClass()}>
      Shop sofas
    </Link>
  </OfferSlide>,
  <OfferSlide
    image="/products/xmas-bed.jpg"
    label="New year, new bedroom"
    headline="Free storage with every King bed."
    line="Hydraulic lift storage on the Cedar King, worth ₹7,500."
    till="Till 31 December"
  >
    <Link
      to="/product/$slug"
      params={{ slug: "bed" }}
      search={{ type: "king", storage: "storage-open" }}
      className={buttonClass()}
    >
      Configure your bed
    </Link>
  </OfferSlide>,
];

const ARROW =
  "flex size-10 max-xl:size-11 cursor-pointer items-center justify-center rounded-btn border border-line bg-paper text-ink transition-colors duration-150 hover:border-pine hover:text-pine";

/**
 * Home banner. Slides advance on their own every 6 seconds, wait while a mouse pointer or
 * keyboard focus is on the banner, and stop for good once the visitor uses a control with a
 * mouse or keyboard. Touch has no hover: a swipe or tap makes the banner wait 8 seconds.
 */
export function HeroCarousel() {
  const count = SLIDES.length;
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touchPaused, setTouchPaused] = useState(false);
  const touchTimer = useRef<number | null>(null);
  const viaTouch = useRef(false);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const swipedAt = useRef(0);

  useEffect(
    () => () => {
      if (touchTimer.current !== null) window.clearTimeout(touchTimer.current);
    },
    [],
  );

  const pauseForTouch = () => {
    setTouchPaused(true);
    if (touchTimer.current !== null) window.clearTimeout(touchTimer.current);
    touchTimer.current = window.setTimeout(() => setTouchPaused(false), TOUCH_PAUSE_MS);
  };

  // Decided after load: the server cannot read the visitor's motion setting.
  useEffect(() => {
    setAuto(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!auto || hovered || focused || touchPaused) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [auto, hovered, focused, touchPaused, index, count]);

  const go = (next: number) => {
    if (viaTouch.current) pauseForTouch();
    else setAuto(false);
    setIndex(((next % count) + count) % count);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    viaTouch.current = e.pointerType !== "mouse";
    if (!viaTouch.current) return;
    pauseForTouch();
    swipe.current = { x: e.clientX, y: e.clientY };
  };

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    // Sideways and far enough: a swipe. Anything else is a tap or a vertical scroll.
    if (Math.abs(dx) < SWIPE_PX || Math.abs(dx) <= Math.abs(dy)) return;
    swipedAt.current = Date.now();
    go(dx < 0 ? index + 1 : index - 1);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    viaTouch.current = false;
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(index - 1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(index + 1);
    }
  };

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label="Offers"
      tabIndex={0}
      data-testid="hero-carousel"
      data-auto={auto ? "on" : "off"}
      onKeyDown={onKeyDown}
      onPointerEnter={(e) => {
        if (e.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onPointerDownCapture={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        swipe.current = null;
      }}
      onClickCapture={(e) => {
        // The end of a swipe is not a tap on the link under the finger.
        if (Date.now() - swipedAt.current < 400) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onFocus={(e) => {
        // Keyboard focus only: a tap also focuses, and must not hold the banner still.
        if (e.target.matches(":focus-visible")) setFocused(true);
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      // pan-y: the page still scrolls up and down from the banner; sideways moves reach us.
      className="relative h-[560px] touch-pan-y overflow-hidden rounded-box max-md:h-[520px]"
    >
      <div
        className="flex h-full transition-transform duration-500 ease-in-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${index * 100}%)` }}
      >
        {SLIDES.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            inert={i !== index}
            className="relative isolate h-full w-full shrink-0 max-md:flex max-md:flex-col"
          >
            {slide}
          </div>
        ))}
      </div>

      <div className="absolute bottom-8 left-8 flex gap-2 max-md:bottom-1 max-md:left-2 max-md:gap-0 lg:left-16">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
            onClick={() => go(i)}
            className="flex h-6 w-6 cursor-pointer items-center max-md:h-11 max-md:w-9 max-md:justify-center"
          >
            <span
              className={`block h-[2px] w-6 transition-colors duration-150 ${i === index ? "bg-ink" : "bg-line"}`}
            />
          </button>
        ))}
      </div>

      <div className="absolute bottom-8 right-8 flex gap-2 max-md:hidden">
        <button type="button" aria-label="Previous slide" onClick={() => go(index - 1)} className={ARROW}>
          <ChevronLeft size={20} strokeWidth={1.5} />
        </button>
        <button type="button" aria-label="Next slide" onClick={() => go(index + 1)} className={ARROW}>
          <ChevronRight size={20} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  );
}
