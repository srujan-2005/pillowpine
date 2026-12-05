import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState, type KeyboardEvent, type ReactNode } from "react";

import { buttonClass } from "@/components/Button";

const INTERVAL_MS = 6000;

const TEXT_COLUMN = "flex h-full max-w-[560px] flex-col justify-center px-8 lg:pl-16";

function SlideImage({ src, first = false }: { src: string; first?: boolean }) {
  return (
    <img
      src={src}
      alt=""
      // Only the first slide is on screen at load; the others are fetched behind it.
      fetchPriority={first ? "high" : "low"}
      width={first ? 1904 : 1792}
      height={first ? 816 : 1008}
      className="absolute inset-0 -z-10 size-full object-cover object-right"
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
        <h2 className="text-h1 mt-4 max-w-[460px]">{headline}</h2>
        <p className="mt-6 max-w-[380px] text-muted">{line}</p>
        <div className="mt-8">{children}</div>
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
      <h1 className="text-h1 mt-4">Furniture, without the markup.</h1>
      <p className="mt-6 max-w-[380px]">
        Made in our workshop, delivered to your home. No showrooms, no distributors, no middle man.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-6">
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
  "flex size-10 cursor-pointer items-center justify-center rounded-btn border border-line bg-paper text-ink transition-colors duration-150 hover:border-pine hover:text-pine";

/**
 * Home banner. Slides advance on their own every 6 seconds, wait while the pointer or
 * keyboard focus is on the banner, and stop for good once the visitor uses a control.
 */
export function HeroCarousel() {
  const count = SLIDES.length;
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);

  // Decided after load: the server cannot read the visitor's motion setting.
  useEffect(() => {
    setAuto(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!auto || hovered || focused) return;
    const id = window.setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => window.clearTimeout(id);
  }, [auto, hovered, focused, index, count]);

  const go = (next: number) => {
    setAuto(false);
    setIndex(((next % count) + count) % count);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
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
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
      className="relative h-[560px] overflow-hidden rounded-box"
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
            className="relative isolate h-full w-full shrink-0"
          >
            {slide}
          </div>
        ))}
      </div>

      <div className="absolute bottom-8 left-8 flex gap-2 lg:left-16">
        {SLIDES.map((_, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Go to slide ${i + 1}`}
            aria-current={i === index ? "true" : undefined}
            onClick={() => go(i)}
            className="flex h-6 w-6 cursor-pointer items-center"
          >
            <span
              className={`block h-[2px] w-6 transition-colors duration-150 ${i === index ? "bg-ink" : "bg-line"}`}
            />
          </button>
        ))}
      </div>

      <div className="absolute bottom-8 right-8 flex gap-2">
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
